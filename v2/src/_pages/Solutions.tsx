// Solutions.tsx
import React, { useState, useEffect, useRef } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism"

import ScreenshotQueue from "../components/Queue/ScreenshotQueue"
import { ProblemStatementData } from "../types/solutions"
import SolutionCommands from "../components/Solutions/SolutionCommands"
import Debug from "./Debug"
import { useToast } from "../contexts/toast"
import { COMMAND_KEY } from "../utils/platform"

export const ContentSection = ({
  title,
  content,
  isLoading
}: {
  title: string
  content: React.ReactNode
  isLoading: boolean
}) => (
  <div className="glass-card p-4 space-y-3 animate-in">
    <div className="flex items-center justify-between border-b border-white/5 pb-2">
      <h2 className="text-[11px] font-bold text-white/40 uppercase tracking-widest">
        {title}
      </h2>
      {!isLoading && <div className="w-1.5 h-1.5 rounded-full bg-apex-cyan shadow-[0_0_8px_rgba(0,242,255,0.5)]" />}
    </div>
    {isLoading ? (
      <div className="py-4">
        <p className="text-xs bg-gradient-to-r from-apex-cyan via-white to-apex-violet bg-clip-text text-transparent animate-pulse font-medium">
          Extracting problem statement...
        </p>
      </div>
    ) : (
      <div className="text-[13px] leading-[1.6] text-white/80 font-normal">
        {content}
      </div>
    )}
  </div>
)

const SolutionSection = ({
  title,
  content,
  isLoading,
  currentLanguage
}: {
  title: string
  content: React.ReactNode
  isLoading: boolean
  currentLanguage: string
}) => {
  const [copied, setCopied] = useState(false)

  const copyToClipboard = () => {
    if (typeof content === "string") {
      navigator.clipboard.writeText(content).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      })
    }
  }

  return (
    <div className="glass-card overflow-hidden animate-in" style={{ animationDelay: '0.1s' }}>
      <div className="flex items-center justify-between p-4 border-b border-white/5">
        <h2 className="text-[11px] font-bold text-white/40 uppercase tracking-widest">
          {title}
        </h2>
        <button
          onClick={copyToClipboard}
          className="text-xs text-apex-cyan hover:text-white bg-apex-cyan/10 hover:bg-apex-cyan/20 border border-apex-cyan/20 rounded-lg px-3 py-1 transition-all active:scale-95 flex items-center gap-1.5"
        >
          {copied ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
              <span>Copied</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>
      {isLoading ? (
        <div className="p-8 flex justify-center">
          <p className="text-xs bg-gradient-to-r from-apex-cyan via-white to-apex-violet bg-clip-text text-transparent animate-pulse font-medium">
            Generating optimized solution...
          </p>
        </div>
      ) : (
        <div className="w-full relative group">
          <SyntaxHighlighter
            showLineNumbers
            language={currentLanguage == "golang" ? "go" : currentLanguage}
            style={dracula}
            customStyle={{
              maxWidth: "100%",
              margin: 0,
              padding: "1.5rem",
              background: "transparent",
              fontSize: "13px",
              lineHeight: "1.6",
              fontFamily: "'JetBrains Mono', 'Fira Code', monospace"
            }}
            wrapLongLines={true}
          >
            {content as string}
          </SyntaxHighlighter>
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-transparent to-black/20" />
        </div>
      )}
    </div>
  )
}

export const ComplexitySection = ({
  timeComplexity,
  spaceComplexity,
  isLoading
}: {
  timeComplexity: string | null
  spaceComplexity: string | null
  isLoading: boolean
}) => {
  const formatComplexity = (complexity: string | null): string => {
    if (!complexity || complexity.trim() === "") return "N/A"
    const bigORegex = /O\([^)]+\)/i
    return bigORegex.test(complexity) ? complexity : `O(${complexity})`
  }

  return (
    <div className="glass-card p-4 space-y-4 animate-in" style={{ animationDelay: '0.2s' }}>
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <h2 className="text-[11px] font-bold text-white/40 uppercase tracking-widest">Complexity Analysis</h2>
        {!isLoading && <div className="w-1.5 h-1.5 rounded-full bg-apex-violet shadow-[0_0_8px_rgba(188,0,255,0.5)]" />}
      </div>

      {isLoading ? (
        <p className="text-xs bg-gradient-to-r from-apex-cyan via-white to-apex-violet bg-clip-text text-transparent animate-pulse font-medium">
          Analyzing efficiency...
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white/5 rounded-2xl p-4 border border-white/5 group hover:border-apex-cyan/30 transition-all break-words">
            <span className="text-[10px] text-white/30 uppercase font-bold tracking-tighter">Time Complexity</span>
            <div className="text-lg font-bold text-apex-cyan mt-1 group-hover:scale-105 transition-transform origin-left break-all">
              {formatComplexity(timeComplexity)}
            </div>
          </div>
          <div className="bg-white/5 rounded-2xl p-4 border border-white/5 group hover:border-apex-violet/30 transition-all break-words">
            <span className="text-[10px] text-white/30 uppercase font-bold tracking-tighter">Space Complexity</span>
            <div className="text-lg font-bold text-apex-violet mt-1 group-hover:scale-105 transition-transform origin-left break-all">
              {formatComplexity(spaceComplexity)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export interface SolutionsProps {
  setView: (view: "queue" | "solutions" | "debug") => void
  credits: number
  currentLanguage: string
  setLanguage: (language: string) => void
}

const Solutions: React.FC<SolutionsProps> = ({
  setView,
  credits,
  currentLanguage,
  setLanguage
}) => {
  const queryClient = useQueryClient()
  const contentRef = useRef<HTMLDivElement>(null)

  const [debugProcessing, setDebugProcessing] = useState(false)
  const [problemStatementData, setProblemStatementData] =
    useState<ProblemStatementData | null>(null)
  const [solutionData, setSolutionData] = useState<string | null>(null)
  const [thoughtsData, setThoughtsData] = useState<string[] | null>(null)
  const [timeComplexityData, setTimeComplexityData] = useState<string | null>(
    null
  )
  const [spaceComplexityData, setSpaceComplexityData] = useState<string | null>(
    null
  )

  const [isTooltipVisible, setIsTooltipVisible] = useState(false)
  const [tooltipHeight, setTooltipHeight] = useState(0)
  const [isResetting, setIsResetting] = useState(false)
  const [extraScreenshots, setExtraScreenshots] = useState<any[]>([])

  const { showToast } = useToast()

  useEffect(() => {
    const fetchScreenshots = async () => {
      try {
        const existing = await window.electronAPI.getScreenshots()
        const screenshots = (Array.isArray(existing) ? existing : []).map(
          (p) => ({ id: p.path, path: p.path, preview: p.preview, timestamp: Date.now() })
        )
        setExtraScreenshots(screenshots)
      } catch (error) { console.error("Error loading screenshots:", error) }
    }
    fetchScreenshots()
  }, [solutionData])

  useEffect(() => {
    const updateDimensions = () => {
      if (contentRef.current) {
        let contentHeight = contentRef.current.scrollHeight
        const contentWidth = contentRef.current.scrollWidth
        if (isTooltipVisible) contentHeight += tooltipHeight
        window.electronAPI.updateContentDimensions({ width: contentWidth, height: contentHeight })
      }
    }

    const resizeObserver = new ResizeObserver(updateDimensions)
    if (contentRef.current) resizeObserver.observe(contentRef.current)
    updateDimensions()

    const cleanupFunctions = [
      window.electronAPI.onScreenshotTaken(async () => {
        const existing = await window.electronAPI.getScreenshots()
        setExtraScreenshots((Array.isArray(existing) ? existing : []).map(p => ({ id: p.path, path: p.path, preview: p.preview, timestamp: Date.now() })))
      }),
      window.electronAPI.onResetView(() => {
        setIsResetting(true)
        queryClient.removeQueries({ queryKey: ["solution"] })
        queryClient.removeQueries({ queryKey: ["new_solution"] })
        setExtraScreenshots([])
        setTimeout(() => setIsResetting(false), 0)
      }),
      window.electronAPI.onSolutionStart(() => {
        setSolutionData(null); setThoughtsData(null); setTimeComplexityData(null); setSpaceComplexityData(null);
      }),
      window.electronAPI.onProblemExtracted((data: any) => queryClient.setQueryData(["problem_statement"], data)),
      window.electronAPI.onSolutionError((error: string) => {
        showToast("Processing Failed", error, "error")
        const solution = queryClient.getQueryData(["solution"]) as any
        if (!solution) setView("queue")
        setSolutionData(solution?.code || null); setThoughtsData(solution?.thoughts || null); setTimeComplexityData(solution?.time_complexity || null); setSpaceComplexityData(solution?.space_complexity || null);
      }),
      window.electronAPI.onSolutionSuccess((data: any) => {
        if (!data) return
        const solutionData = { code: data.code, thoughts: data.thoughts, time_complexity: data.time_complexity, space_complexity: data.space_complexity }
        queryClient.setQueryData(["solution"], solutionData)
        setSolutionData(solutionData.code || null); setThoughtsData(solutionData.thoughts || null); setTimeComplexityData(solutionData.time_complexity || null); setSpaceComplexityData(solutionData.space_complexity || null);
      }),
      window.electronAPI.onDebugStart(() => setDebugProcessing(true)),
      window.electronAPI.onDebugSuccess((data: any) => { queryClient.setQueryData(["new_solution"], data); setDebugProcessing(false) }),
      window.electronAPI.onDebugError(() => { showToast("Processing Failed", "Error debugging code.", "error"); setDebugProcessing(false) }),
      window.electronAPI.onProcessingNoScreenshots(() => showToast("No Screenshots", "Add debug screenshots first.", "neutral")),
    ]

    return () => { resizeObserver.disconnect(); cleanupFunctions.forEach(fn => fn()) }
  }, [isTooltipVisible, tooltipHeight])

  useEffect(() => {
    setProblemStatementData(queryClient.getQueryData(["problem_statement"]) || null)
    setSolutionData(queryClient.getQueryData(["solution"]) || null)
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event?.query.queryKey[0] === "problem_statement") setProblemStatementData(queryClient.getQueryData(["problem_statement"]) || null)
      if (event?.query.queryKey[0] === "solution") {
        const solution = queryClient.getQueryData(["solution"]) as any
        setSolutionData(solution?.code ?? null); setThoughtsData(solution?.thoughts ?? null); setTimeComplexityData(solution?.time_complexity ?? null); setSpaceComplexityData(solution?.space_complexity ?? null)
      }
    })
    return () => unsubscribe()
  }, [queryClient])

  const handleTooltipVisibilityChange = (visible: boolean, height: number) => {
    setIsTooltipVisible(visible); setTooltipHeight(height)
  }

  const handleDeleteExtraScreenshot = async (index: number) => {
    const screenshot = extraScreenshots[index]
    try {
      const resp = await window.electronAPI.deleteScreenshot(screenshot.path)
      if (resp.success) {
        const existing = await window.electronAPI.getScreenshots()
        setExtraScreenshots((Array.isArray(existing) ? existing : []).map(p => ({ id: p.path, path: p.path, preview: p.preview, timestamp: Date.now() })))
      }
    } catch (e) { showToast("Error", "Failed to delete screenshot", "error") }
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white antialiased font-sans selection:bg-apex-cyan/30">
      {/* Dynamic Background Accents */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-30">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-apex-cyan/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-apex-violet/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {!isResetting && queryClient.getQueryData(["new_solution"]) ? (
        <Debug
          isProcessing={debugProcessing}
          setIsProcessing={setDebugProcessing}
          currentLanguage={currentLanguage}
          setLanguage={setLanguage}
        />
      ) : (
        <div ref={contentRef} className="relative z-10">
          <div className="space-y-4 px-6 py-6 max-w-4xl mx-auto">

            {/* Command Bar */}
            <SolutionCommands
              onTooltipVisibilityChange={handleTooltipVisibilityChange}
              isProcessing={!problemStatementData || !solutionData}
              extraScreenshots={extraScreenshots}
              credits={credits}
              currentLanguage={currentLanguage}
              setLanguage={setLanguage}
            />

            {/* Content Area */}
            <div className="space-y-6">
              {solutionData && extraScreenshots.length > 0 && (
                <div className="glass-card p-4 animate-in">
                  <ScreenshotQueue
                    isLoading={debugProcessing}
                    screenshots={extraScreenshots}
                    onDeleteScreenshot={handleDeleteExtraScreenshot}
                  />
                </div>
              )}

              {!solutionData ? (
                <ContentSection
                  title="Problem Analysis"
                  content={problemStatementData?.problem_statement}
                  isLoading={!problemStatementData}
                />
              ) : (
                <>
                  <ContentSection
                    title="Algorithmic Thoughts"
                    content={
                      thoughtsData && (
                        <div className="space-y-3">
                          {thoughtsData.map((thought, index) => (
                            <div key={index} className="flex items-start gap-3 group">
                              <div className="w-1.5 h-1.5 rounded-full bg-apex-cyan/50 mt-2 shrink-0 group-hover:bg-apex-cyan transition-colors" />
                              <div className="text-white/70 group-hover:text-white transition-colors">{thought}</div>
                            </div>
                          ))}
                        </div>
                      )
                    }
                    isLoading={!thoughtsData}
                  />

                  <SolutionSection
                    title="Optimized Solution"
                    content={solutionData}
                    isLoading={!solutionData}
                    currentLanguage={currentLanguage}
                  />

                  <ComplexitySection
                    timeComplexity={timeComplexityData}
                    spaceComplexity={spaceComplexityData}
                    isLoading={!timeComplexityData || !spaceComplexityData}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Solutions
