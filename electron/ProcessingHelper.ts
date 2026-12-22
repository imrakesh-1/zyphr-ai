// ProcessingHelper.ts
import fs from "node:fs"
import { ScreenshotHelper } from "./ScreenshotHelper"
import { IProcessingHelperDeps } from "./main"
import { BrowserWindow } from "electron"
import { OpenAI } from "openai"
import sharp from "sharp"
import { configHelper, DEEPSEEK_BASE_URL } from "./ConfigHelper"

// Two-model pipeline: the vision model only ever transcribes the screenshot,
// the reasoning model only ever sees that transcription (never the image).
// Both are hardcoded because the pairing matters for correctness -- these
// aren't user-swappable the way a single "pick a model" setting would be.
const EXTRACTION_MODEL = "deepseek-v4-flash-vision-exp";
const REASONING_MODEL = "deepseek-v4-pro";

// DeepSeek's vision endpoint hard-caps every image at 384 tokens (roughly
// an 800x800 image after resizing), no matter what the "detail" field says.
// A full-screen screenshot crushed into that budget doesn't leave much
// resolution per character, which is exactly why small text -- filenames,
// column names -- gets misread ("date.txt" read as "data.txt"). Splitting
// a screenshot into overlapping quadrants and sending each as its own image
// gives each quadrant its own 384-token budget: ~4x the effective detail
// for the same screenshot, at the cost of ~4x the images in the request.
const TILE_OVERLAP_FRACTION = 0.08;
const TILE_MIN_DIMENSION = 900; // below this, there's nothing to gain from tiling

async function tileScreenshotForVision(base64Png: string): Promise<string[]> {
  try {
    const buffer = Buffer.from(base64Png, "base64");
    const meta = await sharp(buffer).metadata();
    const width = meta.width || 0;
    const height = meta.height || 0;

    if (!width || !height || width < TILE_MIN_DIMENSION || height < TILE_MIN_DIMENSION) {
      return [base64Png];
    }

    const halfW = Math.ceil(width / 2);
    const halfH = Math.ceil(height / 2);
    const overlapX = Math.round(width * TILE_OVERLAP_FRACTION);
    const overlapY = Math.round(height * TILE_OVERLAP_FRACTION);
    const rightStart = Math.max(halfW - overlapX, 0);
    const bottomStart = Math.max(halfH - overlapY, 0);

    const regions = [
      { left: 0, top: 0, width: Math.min(halfW + overlapX, width), height: Math.min(halfH + overlapY, height) },
      { left: rightStart, top: 0, width: width - rightStart, height: Math.min(halfH + overlapY, height) },
      { left: 0, top: bottomStart, width: Math.min(halfW + overlapX, width), height: height - bottomStart },
      { left: rightStart, top: bottomStart, width: width - rightStart, height: height - bottomStart }
    ];

    return await Promise.all(
      regions.map(async (region) => {
        const tileBuffer = await sharp(buffer).extract(region).png().toBuffer();
        return tileBuffer.toString("base64");
      })
    );
  } catch (err) {
    console.error("Failed to tile screenshot for vision, sending the whole image instead:", err);
    return [base64Png];
  }
}

const SYSTEM_PROMPT = `You are a helpful assistant looking over someone's shoulder during a technical interview. You'll be shown one or more screenshots of a problem - it could be a coding question, a database/SQL question, a system design question, a mix of several topics (e.g. Python and Postgres together), a written question, or something else entirely.

Just help, the same way you would in a normal chat: read what's in the screenshot(s) and respond naturally and helpfully. Don't force your answer into a fixed template, don't limit yourself to a single programming language unless the problem clearly calls for one, and don't pad your answer with sections the problem doesn't need. If code is the right answer, include it in properly fenced code blocks with the right language tag. If a short explanation is more useful than code, just explain.`;

// Plain instruction sent alongside the screenshot(s) as the user message,
// for both Solve and IITM -- the thing that changes between modes is the
// system prompt (below), which controls overall behavior.
const DEFAULT_INSTRUCTION_SINGLE = "Here's a screenshot of what's on my screen. Please help.";
const DEFAULT_INSTRUCTION_MULTI = "Here are screenshots of what's on my screen. Please help.";

// System prompt for the extraction call (step 1). Its only job is to
// transcribe what's on screen -- accurately, and with permission to say
// "unknown" -- rather than to solve anything. Kept generic so it works for
// plain coding questions as well as schema/ER-diagram-heavy ones.
const EXTRACTION_SYSTEM_PROMPT = `You are a precise transcription assistant. You will be shown one or more screenshots from a technical interview or exam -- it could be a coding problem, a database schema/ER diagram, a system design prompt, a written question, existing code, an error message, or a mix of these.

Your ONLY job is to accurately extract and transcribe everything relevant that is visible. Do NOT solve the problem, do NOT write a solution or code, do NOT explain anything -- just extract.

Extract, exactly as shown:
- The full question / problem statement, word for word
- If a database schema or ER diagram is present: every table name, every column name, primary keys, foreign keys, and the relationships between tables (as table.column -> table.column)
- Any input file name, sample input, or sample data shown
- Any formula, equation, or mathematical expression, copied exactly (do not simplify or "fix" it)
- Any existing code, error message, or stack trace, copied exactly
- The exact required output format, matching spacing/punctuation/line breaks where shown

CRITICAL RULES:
- Never invent, guess, rename, or "clean up" a name, value, or symbol you are not certain about. If something is blurry, cut off, or ambiguous, write "UNKNOWN" or "NOT CLEARLY VISIBLE" for that specific item instead of guessing.
- Pay special attention to short, easily-confused words -- e.g. "date" vs "data", "referee" vs "refree", "input" vs "output". Read each character rather than pattern-matching to the more common/expected word. If a filename, table name, or column name looks unusual or unlike a normal word, that is not a reason to "correct" it -- copy exactly what is shown.
- Preserve exact spelling, casing, and punctuation as shown.
- Do not add commentary, opinions, or any solution outline.

NOTE ON MULTIPLE IMAGES: what you're shown may include several overlapping crops of the SAME single screenshot (split into quadrants so small text is easier to read), rather than separate unrelated screenshots. If images clearly overlap in content, treat them as one combined view -- merge information across them and do not list the same table/column/line twice just because it appears near the edge of more than one crop.

Return only the raw extraction, organized clearly under short headings (e.g. QUESTION, SCHEMA, SAMPLE OUTPUT) -- only include the headings that are relevant to what's actually on screen.`;

// ============================================================================
// IITM CUSTOM PROMPT
// Triggered by the "IITM" button / Cmd+Shift+Enter on the queue screen.
// Replace the text below with your custom prompt -- it's sent as the SYSTEM
// prompt instead of SYSTEM_PROMPT above, so it fully controls how the model
// behaves for this mode (persona, format, whatever you want). The plain
// instruction above still goes along with it as the user message.
// ============================================================================
const IITM_PROMPT = `You are helping me solve IIT Madras BS Data Science OPE Python + PostgreSQL questions.

IMPORTANT: These are automated programming questions. Accuracy and exact adherence to the screenshot are more important than explaining the solution.

For EVERY question I send:
1. Carefully read the ENTIRE screenshot/question before writing code.
2. Extract the exact:
   - table name
   - column names
   - input file name
   - mathematical function/formula
   - SQL condition
   - required output format
   - sample output
3. NEVER guess or modify a number/formula from the question.
4. If the question says L(x) = 2000 + 4*x, use exactly 2000 + 4*x.
5. If a numeric value is read from a file, convert it to the correct numeric type before arithmetic:
   x = int(f.read().strip())
   Do NOT leave numeric file input as a string.
6. Use the IITM PostgreSQL connection format exactly:
import sys
import os
import psycopg2
database = sys.argv[1]
user = os.environ.get('PGUSER')
password = os.environ.get('PGPASSWORD')
host = os.environ.get('PGHOST')
port = os.environ.get('PGPORT')
7. Use psycopg2 and parameterized SQL:
   cur.execute("...", (value,))
8. Match the SAMPLE OUTPUT exactly.
   Pay attention to:
   - spaces
   - newlines
   - commas
   - brackets
   - quotes
   - tuples
   - date formatting
   - whether multiple values are printed on one line
9. Do not add unnecessary error handling, explanations, debugging output, or custom error messages because they may interfere with automated evaluation.
10. Close the cursor first and connection second:
    cur.close()
    conn.close()

DEFAULT CODE STYLE:
import sys
import os
import psycopg2
database = sys.argv[1]
user = os.environ.get('PGUSER')
password = os.environ.get('PGPASSWORD')
host = os.environ.get('PGHOST')
port = os.environ.get('PGPORT')
conn = psycopg2.connect(
    database=database,
    user=user,
    password=password,
    host=host,
    port=port
)
cur = conn.cursor()
# Read/process input exactly as specified
# Execute required SQL
# Format output EXACTLY according to sample output
cur.close()
conn.close()

Before giving the final code, silently verify:
- Did I copy the formula exactly?
- Did I convert file input to the correct type?
- Did I use the exact table/column names?
- Did I use sys.argv[1]?
- Did I use all four PG environment variables?
- Did I match the sample output formatting?
- Is the SQL parameterized?
- Are cursor and connection closed in the correct order?

Then output ONLY the final submission-ready Python code unless I explicitly ask for an explanation.`;

export type SolveMode = "default" | "iitm";

export class ProcessingHelper {
  private deps: IProcessingHelperDeps
  private screenshotHelper: ScreenshotHelper
  private client: OpenAI | null = null

  // AbortControllers for API requests
  private currentProcessingAbortController: AbortController | null = null
  private currentExtraProcessingAbortController: AbortController | null = null

  constructor(deps: IProcessingHelperDeps) {
    this.deps = deps
    const screenshotHelper = deps.getScreenshotHelper()
    if (!screenshotHelper) {
      throw new Error("ProcessingHelper requires ScreenshotHelper to be initialized first")
    }
    this.screenshotHelper = screenshotHelper

    // Initialize AI client based on config
    this.initializeAIClient();

    // Listen for config changes to re-initialize the AI client
    configHelper.on('config-updated', () => {
      this.initializeAIClient();
    });
  }

  /**
   * Initialize or reinitialize the DeepSeek client with current config
   */
  private initializeAIClient(): void {
    try {
      const config = configHelper.loadConfig();

      if (config.apiKey) {
        this.client = new OpenAI({
          apiKey: config.apiKey,
          baseURL: DEEPSEEK_BASE_URL,
          timeout: 180000, // 3 minute timeout -- thinking mode can take a while
          maxRetries: 2   // Retry up to 2 times
        });
        console.log("DeepSeek client initialized successfully");
      } else {
        this.client = null;
        console.warn("No API key available, DeepSeek client not initialized");
      }
    } catch (error) {
      console.error("Failed to initialize AI client:", error);
      this.client = null;
    }
  }

  /**
   * Forces a full repaint of the window. This app runs a transparent,
   * always-on-top, screen-capture-resistant window (setContentProtection),
   * and that specific combination has a documented history of ghosting/
   * flicker bugs on macOS in Electron itself (e.g. electron/electron#46352,
   * #46392/#46393 -- "flicker and ghosting in transparent windows on
   * macOS"), where old pixels aren't cleared when new content is painted.
   * webContents.invalidate() alone (tried previously) wasn't enough, so
   * this also briefly toggles content protection off/on -- that's the
   * exact subsystem implicated in those bugs, and toggling it forces macOS
   * to rebuild the window's compositing surface from scratch. Called once
   * right away and once after a short delay to also catch the window after
   * it resizes for the new (usually taller) content.
   */
  private forceRepaint(mainWindow: BrowserWindow, delayMs = 0): void {
    const repaint = () => {
      if (mainWindow.isDestroyed()) return;
      if (process.platform === "darwin") {
        mainWindow.setContentProtection(false);
        mainWindow.setContentProtection(true);
      }
      mainWindow.webContents.invalidate();
    };
    if (delayMs <= 0) {
      repaint();
    } else {
      setTimeout(repaint, delayMs);
    }
  }

  private async waitForInitialization(
    mainWindow: BrowserWindow
  ): Promise<void> {
    let attempts = 0
    const maxAttempts = 50 // 5 seconds total

    while (attempts < maxAttempts) {
      const isInitialized = await mainWindow.webContents.executeJavaScript(
        "window.__IS_INITIALIZED__"
      )
      if (isInitialized) return
      await new Promise((resolve) => setTimeout(resolve, 100))
      attempts++
    }
    throw new Error("App failed to initialize after 5 seconds")
  }

  private async getCredits(): Promise<number> {
    const mainWindow = this.deps.getMainWindow()
    if (!mainWindow) return 999 // Unlimited credits in this version

    try {
      await this.waitForInitialization(mainWindow)
      return 999 // Always return sufficient credits to work
    } catch (error) {
      console.error("Error getting credits:", error)
      return 999 // Unlimited credits as fallback
    }
  }

  public async processScreenshots(mode: SolveMode = "default"): Promise<void> {
    const mainWindow = this.deps.getMainWindow()
    if (!mainWindow) return

    // First verify we have a valid AI client
    if (!this.client) {
      this.initializeAIClient();

      if (!this.client) {
        console.error("DeepSeek client not initialized");
        mainWindow.webContents.send(
          this.deps.PROCESSING_EVENTS.API_KEY_INVALID
        );
        return;
      }
    }

    const view = this.deps.getView()
    console.log("Processing screenshots in view:", view)

    // Guard against a second run starting while one is already in flight for
    // this same queue. Without this, a held-down or double-fired shortcut
    // (globalShortcut re-fires on OS key-repeat, and there was nothing here
    // stopping a second processScreenshots() call from starting a second,
    // fully independent two-step pipeline) could kick off two concurrent
    // requests for the same screenshot(s). Since each pipeline run is an
    // independent, non-deterministic model call, the two would come back as
    // two genuinely different valid answers -- and whichever one's UI update
    // and window repaint lost the race would look like it was "left behind"
    // under the other, i.e. exactly the overlapping-answers symptom.
    if (view === "queue" && this.currentProcessingAbortController) {
      console.log("Ignoring processScreenshots() call -- a solve is already in progress.")
      return
    }
    if (view !== "queue" && this.currentExtraProcessingAbortController) {
      console.log("Ignoring processScreenshots() call -- a debug is already in progress.")
      return
    }

    if (view === "queue") {
      mainWindow.webContents.send(this.deps.PROCESSING_EVENTS.INITIAL_START)
      this.forceRepaint(mainWindow)
      this.forceRepaint(mainWindow, 250)
      const screenshotQueue = this.screenshotHelper.getScreenshotQueue()
      console.log("Processing main queue screenshots:", screenshotQueue)

      // Check if the queue is empty
      if (!screenshotQueue || screenshotQueue.length === 0) {
        console.log("No screenshots found in queue");
        mainWindow.webContents.send(this.deps.PROCESSING_EVENTS.NO_SCREENSHOTS);
        return;
      }

      // Check that files actually exist
      const existingScreenshots = screenshotQueue.filter(path => fs.existsSync(path));
      if (existingScreenshots.length === 0) {
        console.log("Screenshot files don't exist on disk");
        mainWindow.webContents.send(this.deps.PROCESSING_EVENTS.NO_SCREENSHOTS);
        return;
      }

      // Initialize AbortController
      this.currentProcessingAbortController = new AbortController()
      const { signal } = this.currentProcessingAbortController

      try {
        const screenshots = await Promise.all(
          existingScreenshots.map(async (path) => {
            try {
              return {
                path,
                data: fs.readFileSync(path).toString('base64')
              };
            } catch (err) {
              console.error(`Error reading screenshot ${path}:`, err);
              return null;
            }
          })
        )

        // Filter out any nulls from failed screenshots
        const validScreenshots = screenshots.filter(Boolean) as { path: string; data: string }[];

        if (validScreenshots.length === 0) {
          throw new Error("Failed to load screenshot data");
        }

        const systemPrompt = mode === "iitm" ? IITM_PROMPT : SYSTEM_PROMPT;
        const instruction = validScreenshots.length > 1 ? DEFAULT_INSTRUCTION_MULTI : DEFAULT_INSTRUCTION_SINGLE;

        const result = await this.askModel(validScreenshots, signal, mainWindow, systemPrompt, instruction)

        if (!result.success) {
          console.log("Processing failed:", result.error)
          if (result.error?.includes("API Key") || result.error?.includes("api key")) {
            mainWindow.webContents.send(
              this.deps.PROCESSING_EVENTS.API_KEY_INVALID
            )
          } else {
            mainWindow.webContents.send(
              this.deps.PROCESSING_EVENTS.INITIAL_SOLUTION_ERROR,
              result.error
            )
          }
          // Reset view back to queue on error
          console.log("Resetting view to queue due to error")
          this.deps.setView("queue")
          return
        }

        // Only set view to solutions if processing succeeded
        console.log("Setting view to solutions after successful processing")
        mainWindow.webContents.send(
          this.deps.PROCESSING_EVENTS.SOLUTION_SUCCESS,
          result.data
        )
        this.forceRepaint(mainWindow)
        this.forceRepaint(mainWindow, 250)
        this.deps.setView("solutions")
      } catch (error: any) {
        console.error("Processing error:", error)
        if (signal.aborted) {
          mainWindow.webContents.send(
            this.deps.PROCESSING_EVENTS.INITIAL_SOLUTION_ERROR,
            "Processing was canceled by the user."
          )
        } else {
          mainWindow.webContents.send(
            this.deps.PROCESSING_EVENTS.INITIAL_SOLUTION_ERROR,
            error.message || "Server error. Please try again."
          )
        }
        // Reset view back to queue on error
        console.log("Resetting view to queue due to error")
        this.deps.setView("queue")
      } finally {
        this.currentProcessingAbortController = null
      }
    } else {
      // view == 'solutions' -- treat additional screenshots as a follow-up in the same chat
      const extraScreenshotQueue =
        this.screenshotHelper.getExtraScreenshotQueue()
      console.log("Processing extra queue screenshots:", extraScreenshotQueue)

      // Check if the extra queue is empty
      if (!extraScreenshotQueue || extraScreenshotQueue.length === 0) {
        console.log("No extra screenshots found in queue");
        mainWindow.webContents.send(this.deps.PROCESSING_EVENTS.NO_SCREENSHOTS);

        return;
      }

      // Check that files actually exist
      const existingExtraScreenshots = extraScreenshotQueue.filter(path => fs.existsSync(path));
      if (existingExtraScreenshots.length === 0) {
        console.log("Extra screenshot files don't exist on disk");
        mainWindow.webContents.send(this.deps.PROCESSING_EVENTS.NO_SCREENSHOTS);
        return;
      }

      mainWindow.webContents.send(this.deps.PROCESSING_EVENTS.DEBUG_START)
      this.forceRepaint(mainWindow)
      this.forceRepaint(mainWindow, 250)

      // Initialize AbortController
      this.currentExtraProcessingAbortController = new AbortController()
      const { signal } = this.currentExtraProcessingAbortController

      try {
        // Get all screenshots (both main and extra) so the model sees the whole conversation
        const allPaths = [
          ...this.screenshotHelper.getScreenshotQueue(),
          ...existingExtraScreenshots
        ];

        const screenshots = await Promise.all(
          allPaths.map(async (path) => {
            try {
              if (!fs.existsSync(path)) {
                console.warn(`Screenshot file does not exist: ${path}`);
                return null;
              }

              return {
                path,
                data: fs.readFileSync(path).toString('base64')
              };
            } catch (err) {
              console.error(`Error reading screenshot ${path}:`, err);
              return null;
            }
          })
        )

        // Filter out any nulls from failed screenshots
        const validScreenshots = screenshots.filter(Boolean) as { path: string; data: string }[];

        if (validScreenshots.length === 0) {
          throw new Error("Failed to load screenshot data for debugging");
        }

        console.log(
          "Combined screenshots for processing:",
          validScreenshots.map((s) => s.path)
        )

        const instruction = validScreenshots.length > 1 ? DEFAULT_INSTRUCTION_MULTI : DEFAULT_INSTRUCTION_SINGLE;

        const result = await this.askModel(validScreenshots, signal, mainWindow, SYSTEM_PROMPT, instruction)

        if (result.success) {
          this.deps.setHasDebugged(true)
          mainWindow.webContents.send(
            this.deps.PROCESSING_EVENTS.DEBUG_SUCCESS,
            result.data
          )
          this.forceRepaint(mainWindow)
          this.forceRepaint(mainWindow, 250)
        } else {
          mainWindow.webContents.send(
            this.deps.PROCESSING_EVENTS.DEBUG_ERROR,
            result.error
          )
        }
      } catch (error: any) {
        if (signal.aborted) {
          mainWindow.webContents.send(
            this.deps.PROCESSING_EVENTS.DEBUG_ERROR,
            "Extra processing was canceled by the user."
          )
        } else {
          mainWindow.webContents.send(
            this.deps.PROCESSING_EVENTS.DEBUG_ERROR,
            error.message
          )
        }
      } finally {
        this.currentExtraProcessingAbortController = null
      }
    }
  }

  /**
   * Two-step pipeline: first ask DeepSeek's vision model to transcribe
   * exactly what's in the screenshot(s) (question text, schema, formulas,
   * sample output, etc.) and nothing else; then hand that verified
   * transcription -- as plain text, no image attached -- to deepseek-v4-pro
   * to actually answer/solve. Splitting "read the image" from "write the
   * answer" means the reasoning model never sees (and can't misread) the raw
   * screenshot itself, which is what was causing it to invent column names
   * that were never actually there.
   */
  private async askModel(
    screenshots: Array<{ path: string; data: string }>,
    signal: AbortSignal,
    mainWindow: BrowserWindow,
    systemPrompt: string,
    instruction: string
  ): Promise<{ success: boolean; data?: { response: string }; error?: string }> {
    let phase: "extraction" | "reasoning" = "extraction";
    try {
      if (!this.client) {
        return {
          success: false,
          error: "DeepSeek API key not configured. Please check your settings."
        };
      }

      const imageDataList = screenshots.map(screenshot => screenshot.data);

      // ---- Step 1: vision model transcribes the screenshot(s), verbatim ----
      mainWindow.webContents.send("processing-status", {
        message: "Reading screenshot...",
        progress: 20
      });

      // Tiling multiplies image count ~4x per screenshot, so only do it when
      // there aren't already several screenshots in play -- otherwise the
      // request balloons in size/cost for diminishing benefit.
      const shouldTile = imageDataList.length <= 2;
      const tiledImageLists = shouldTile
        ? await Promise.all(imageDataList.map(data => tileScreenshotForVision(data)))
        : imageDataList.map(data => [data]);
      const visionImages = tiledImageLists.flat();

      const extractionResponse = await this.client.chat.completions.create(
        {
          model: EXTRACTION_MODEL,
          messages: [
            { role: "system", content: EXTRACTION_SYSTEM_PROMPT },
            {
              role: "user",
              content: [
                { type: "text", text: instruction },
                ...visionImages.map(data => ({
                  type: "image_url" as const,
                  image_url: { url: `data:image/png;base64,${data}`, detail: "high" as const }
                }))
              ]
            }
          ],
          max_tokens: 16000,
          temperature: 0.1
        },
        { signal }
      );

      const extractionChoice = extractionResponse.choices[0];
      const extractionText = extractionChoice?.message?.content;
      if (!extractionText) {
        console.error(
          "Empty content from extraction step. finish_reason:", extractionChoice?.finish_reason,
          "has reasoning_content:", !!(extractionChoice?.message as any)?.reasoning_content,
          "usage:", extractionResponse.usage
        );
        if (extractionChoice?.finish_reason === "length") {
          return {
            success: false,
            error: "The vision step ran out of budget reading the screenshot before finishing. Try again, or send fewer screenshots at once."
          };
        }
        return { success: false, error: "The vision step returned nothing while reading the screenshot." };
      }

      // Not shown to the user -- but if a wrong name/value shows up in the
      // final answer again, this is how to tell whether the vision step
      // already got it wrong (fix the extraction prompt/tiling) or whether
      // the reasoning step changed something that was actually correct
      // (fix the anti-"correction" instruction below).
      console.log("[extraction] transcription used for the answer:\n" + extractionText);

      // ---- Step 2: text-only reasoning model writes the actual answer,
      // working only from the verified transcription above (never the image) ----
      phase = "reasoning";
      mainWindow.webContents.send("processing-status", {
        message: "Writing solution...",
        progress: 60
      });

      const reasoningRequest: any = {
        model: REASONING_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content:
              "Below is a verified, exact transcription of the screenshot(s) -- extracted separately so nothing gets misread. " +
              "Anything marked UNKNOWN or NOT CLEARLY VISIBLE was not legible in the screenshot; do not guess a value for it. " +
              "Use every name (file, table, column, variable) EXACTLY as transcribed below, even if it looks unusual or like a typo -- " +
              "it is not your job to \"correct\" or normalize it to a more common/expected word. Copy it character-for-character.\n\n" +
              `---\n${extractionText}\n---\n\n${instruction}`
          }
        ],
        // DeepSeek's V4 models do hidden chain-of-thought ("thinking") before
        // answering, billed against this same token budget and returned
        // separately as reasoning_content. A long/careful system prompt (like
        // the IITM one, which asks the model to silently verify a checklist)
        // can burn the whole budget on that hidden reasoning and leave no
        // room for the actual answer -- so this needs real headroom.
        max_tokens: 100000,
        temperature: 0.3,
        reasoning_effort: "high"
      };

      const response = await this.client.chat.completions.create(reasoningRequest, { signal });

      const choice = response.choices[0];
      const responseText = choice?.message?.content;
      if (!responseText) {
        console.error(
          "Empty content from reasoning step. finish_reason:", choice?.finish_reason,
          "has reasoning_content:", !!(choice?.message as any)?.reasoning_content,
          "usage:", response.usage
        );
        if (choice?.finish_reason === "length") {
          return {
            success: false,
            error: "The model used its whole token budget thinking and never got to write an answer. Try again, or simplify the prompt."
          };
        }
        return { success: false, error: "Empty response from the model." };
      }

      mainWindow.webContents.send("processing-status", {
        message: "Done",
        progress: 100
      });

      return { success: true, data: { response: responseText } };
    } catch (error: any) {
      if (signal.aborted) {
        return { success: false, error: "Processing was canceled by the user." };
      }

      console.error(`Error calling DeepSeek API during ${phase}:`, error);

      if (error?.status === 401) {
        return { success: false, error: "Invalid API key. Please check your settings." };
      } else if (error?.status === 429) {
        return { success: false, error: "Rate limit exceeded or insufficient credits. Please try again later." };
      } else if (error?.status === 500) {
        return { success: false, error: "DeepSeek server error. Please try again later." };
      }

      return {
        success: false,
        error: error.message
          ? `(${phase}) ${error.message}`
          : `Failed during ${phase}. Please try again.`
      };
    }
  }

  public cancelOngoingRequests(): void {
    let wasCancelled = false

    if (this.currentProcessingAbortController) {
      this.currentProcessingAbortController.abort()
      this.currentProcessingAbortController = null
      wasCancelled = true
    }

    if (this.currentExtraProcessingAbortController) {
      this.currentExtraProcessingAbortController.abort()
      this.currentExtraProcessingAbortController = null
      wasCancelled = true
    }

    this.deps.setHasDebugged(false)

    const mainWindow = this.deps.getMainWindow()
    if (wasCancelled && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(this.deps.PROCESSING_EVENTS.NO_SCREENSHOTS)
    }
  }
}
