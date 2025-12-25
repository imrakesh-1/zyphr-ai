import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { useToast } from "../../contexts/toast";

type APIProvider = "openai" | "gemini" | "anthropic";

type AIModel = {
  id: string;
  name: string;
  description: string;
};

type ModelCategory = {
  key: 'extractionModel' | 'solutionModel' | 'debuggingModel';
  title: string;
  description: string;
  openaiModels: AIModel[];
  geminiModels: AIModel[];
  anthropicModels: AIModel[];
};

const modelCategories: ModelCategory[] = [
  {
    key: 'extractionModel',
    title: 'Problem Extraction',
    description: 'Model used to analyze screenshots and extract problem details',
    openaiModels: [
      { id: "gpt-4o", name: "gpt-4o", description: "Best overall performance" },
      { id: "gpt-4o-mini", name: "gpt-4o-mini", description: "Faster, more cost-effective" }
    ],
    geminiModels: [
      { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", description: "Best overall performance" },
      { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", description: "High intelligence, larger context" }
    ],
    anthropicModels: [
      { id: "claude-3-7-sonnet-20250219", name: "Claude 3.7 Sonnet", description: "Best overall performance" },
      { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", description: "Balanced performance and speed" }
    ]
  },
  {
    key: 'solutionModel',
    title: 'Solution Generation',
    description: 'Model used to generate coding solutions',
    openaiModels: [
      { id: "gpt-4o", name: "gpt-4o", description: "Strong coding performance" },
      { id: "gpt-4o-mini", name: "gpt-4o-mini", description: "Cost-effective coding" }
    ],
    geminiModels: [
      { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", description: "Strong coding performance" },
      { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", description: "Deeper understanding" }
    ],
    anthropicModels: [
      { id: "claude-3-7-sonnet-20250219", name: "Claude 3.7 Sonnet", description: "Advanced code generation" },
      { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", description: "Reliable and fast" }
    ]
  },
  {
    key: 'debuggingModel',
    title: 'Debugging',
    description: 'Model used to debug and improve solutions',
    openaiModels: [
      { id: "gpt-4o", name: "gpt-4o", description: "Best for complex debugging" },
      { id: "gpt-4o-mini", name: "gpt-4o-mini", description: "Fast analysis" }
    ],
    geminiModels: [
      { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", description: "Best for complex debugging" },
      { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", description: "Detailed troubleshooting" }
    ],
    anthropicModels: [
      { id: "claude-3-7-sonnet-20250219", name: "Claude 3.7 Sonnet", description: "Advanced debugging" },
      { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", description: "Efficient issue spotting" }
    ]
  }
];

interface SettingsDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function SettingsDialog({ open: externalOpen, onOpenChange }: SettingsDialogProps) {
  const [open, setOpen] = useState(externalOpen || false);
  const [apiKey, setApiKey] = useState("");
  const [apiProvider, setApiProvider] = useState<APIProvider>("openai");
  const [extractionModel, setExtractionModel] = useState("gpt-4o");
  const [solutionModel, setSolutionModel] = useState("gpt-4o");
  const [debuggingModel, setDebuggingModel] = useState("gpt-4o");
  const [isLoading, setIsLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => { if (externalOpen !== undefined) setOpen(externalOpen); }, [externalOpen]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (onOpenChange && newOpen !== externalOpen) onOpenChange(newOpen);
  };

  const handleProviderChange = (provider: APIProvider) => {
    setApiProvider(provider);
    if (provider === "openai") {
      setExtractionModel("gpt-4o");
      setSolutionModel("gpt-4o");
      setDebuggingModel("gpt-4o");
    } else if (provider === "gemini") {
      setExtractionModel("gemini-2.0-flash");
      setSolutionModel("gemini-2.0-flash");
      setDebuggingModel("gemini-2.0-flash");
    } else if (provider === "anthropic") {
      setExtractionModel("claude-3-7-sonnet-20250219");
      setSolutionModel("claude-3-7-sonnet-20250219");
      setDebuggingModel("claude-3-7-sonnet-20250219");
    }
  };

  useEffect(() => {
    if (open) {
      setIsLoading(true);
      window.electronAPI.getConfig().then((config: any) => {
        if (!config) return;
        setApiKey(config.apiKey || "");
        setApiProvider(config.apiProvider || "openai");
        setExtractionModel(config.extractionModel || "gpt-4o");
        setSolutionModel(config.solutionModel || "gpt-4o");
        setDebuggingModel(config.debuggingModel || "gpt-4o");
      }).catch((e: any) => {
        console.error("Failed to load settings:", e);
        showToast("Error", "Could not load settings", "error");
      }).finally(() => setIsLoading(false));
    }
  }, [open]);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const result = await window.electronAPI.updateConfig({ apiKey, apiProvider, extractionModel, solutionModel, debuggingModel });
      if (result) {
        showToast("Success", "Settings applied", "success");
        handleOpenChange(false);
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch (e) { showToast("Error", "Save failed", "error"); } finally { setIsLoading(false); }
  };

  const openExternalLink = (url: string) => window.electronAPI.openLink(url);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl glass-surface border-white/10 text-white p-0 overflow-hidden shadow-2xl animate-in">
        {/* Background Accents */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
          <div className="absolute top-[-20%] right-[-20%] w-64 h-64 bg-apex-cyan/30 blur-[100px] rounded-full" />
          <div className="absolute bottom-[-20%] left-[-20%] w-64 h-64 bg-apex-violet/30 blur-[100px] rounded-full" />
        </div>

        <div className="relative z-10 flex flex-col h-[80vh] sm:h-auto sm:max-h-[85vh]">
          <DialogHeader className="p-6 border-b border-white/5">
            <DialogTitle className="text-xl font-bold tracking-tight">System Configuration</DialogTitle>
            <DialogDescription className="text-white/40 text-sm">
              Manage your AI core and workspace preferences.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
            {/* API Engine */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-apex-cyan uppercase tracking-widest bg-apex-cyan/10 px-2 py-0.5 rounded">AI Engine</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "openai", name: "OpenAI", sub: "GPT-4" },
                  { id: "gemini", name: "Gemini", sub: "1.5 Pro" },
                  { id: "anthropic", name: "Claude", sub: "3.5 / 3.7" }
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => handleProviderChange(p.id as APIProvider)}
                    className={`p-3 rounded-2xl border transition-all text-left group ${apiProvider === p.id
                      ? "bg-apex-cyan/10 border-apex-cyan/50 shadow-[0_0_20px_rgba(0,242,255,0.15)]"
                      : "bg-white/5 border-white/5 hover:bg-white/10"
                      }`}
                  >
                    <div className="text-sm font-bold block mb-1">{p.name}</div>
                    <div className="text-[10px] text-white/40">{p.sub}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <Input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={`Enter ${(apiProvider || 'AI').toUpperCase()} Secret Key`}
                  className="bg-white/5 border-white/10 text-white rounded-xl py-6 px-4 focus:border-apex-cyan/50 focus:ring-1 focus:ring-apex-cyan/20 transition-all font-mono"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-white/30 italic">Keys are encrypted and stored locally.</span>
                  <button
                    onClick={() => openExternalLink(apiProvider === 'openai' ? 'https://platform.openai.com/api-keys' : apiProvider === 'gemini' ? 'https://aistudio.google.com/app/apikey' : 'https://console.anthropic.com/settings/keys')}
                    className="text-[10px] text-apex-cyan hover:underline font-medium"
                  >
                    Get {apiProvider} key →
                  </button>
                </div>
              </div>
            </section>

            {/* AI Model Selection */}
            <section className="space-y-6">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-apex-violet uppercase tracking-widest bg-apex-violet/10 px-2 py-0.5 rounded">Model Selection</span>
              </div>

              <div className="space-y-6">
                {modelCategories.map((category) => {
                  const models = apiProvider === "openai" ? category.openaiModels :
                    apiProvider === "gemini" ? category.geminiModels :
                      category.anthropicModels;

                  const currentValue = category.key === 'extractionModel' ? extractionModel :
                    category.key === 'solutionModel' ? solutionModel :
                      debuggingModel;

                  const setter = category.key === 'extractionModel' ? setExtractionModel :
                    category.key === 'solutionModel' ? setSolutionModel :
                      setDebuggingModel;

                  return (
                    <div key={category.key} className="space-y-3">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-white/90">{category.title}</span>
                        <span className="text-[10px] text-white/30">{category.description}</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {models.map((m) => (
                          <button
                            key={m.id}
                            onClick={() => setter(m.id)}
                            className={`p-3 rounded-xl border transition-all text-left flex items-center justify-between group ${currentValue === m.id
                              ? "bg-apex-violet/10 border-apex-violet/40 shadow-[0_0_15px_rgba(188,0,255,0.1)]"
                              : "bg-white/5 border-white/5 hover:bg-white/10"
                              }`}
                          >
                            <div className="flex flex-col">
                              <span className="text-xs font-bold">{m.name}</span>
                              <span className="text-[10px] text-white/40">{m.description}</span>
                            </div>
                            {currentValue === m.id && (
                              <div className="w-1.5 h-1.5 rounded-full bg-apex-violet shadow-[0_0_8px_rgba(188,0,255,0.6)]" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Shortcuts */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-apex-violet uppercase tracking-widest bg-apex-violet/10 px-2 py-0.5 rounded">Interface Control</span>
              </div>
              <div className="glass-card p-4 grid grid-cols-2 gap-x-8 gap-y-3">
                {[
                  { l: "Visibility", k: "⌘ B" },
                  { l: "Snapshot", k: "⌘ H" },
                  { l: "Solve", k: "⌘ ↵" },
                  { l: "Reset", k: "⌘ R" },
                  { l: "Opacity Up", k: "⌘ ]" },
                  { l: "Opacity Down", k: "⌘ [" },
                ].map((s, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-xs text-white/40">{s.l}</span>
                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-lg border border-white/5 text-white/80 font-mono">{s.k}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <DialogFooter className="p-6 border-t border-white/5 bg-white/[0.02]">
            <Button
              variant="ghost"
              onClick={() => handleOpenChange(false)}
              className="text-white/40 hover:text-white hover:bg-white/5"
            >
              Discard Changes
            </Button>
            <Button
              className="bg-white text-black hover:bg-white/90 rounded-xl px-8 font-bold transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] active:scale-95"
              onClick={handleSave}
              disabled={isLoading || !apiKey}
            >
              {isLoading ? "Saving..." : "Deploy Config"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
