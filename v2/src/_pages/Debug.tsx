// Debug.tsx
import { useQuery, useQueryClient } from "@tanstack/react-query"
import React, { useEffect, useRef, useState } from "react"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism"
import ScreenshotQueue from "../components/Queue/ScreenshotQueue"
import SolutionCommands from "../components/Solutions/SolutionCommands"
import { Screenshot } from "../types/screenshots"
import { ComplexitySection, ContentSection } from "./Solutions"
import { useToast } from "../contexts/toast"

const CodeSection = ({
  title,
  code,
  isLoading,
  currentLanguage
}: {
  title: string
  code: React.ReactNode
  isLoading: boolean
  currentLanguage: string
}) => (
  <div className="glass-card overflow-hidden animate-in">
    <div className="flex items-center justify-between p-4 border-b border-white/5">
      <h2 className="text-[11px] font-bold text-white/40 uppercase tracking-widest">{title}</h2>
      {!isLoading && <div className="w-1.5 h-1.5 rounded-full bg-apex-cyan shadow-[0_0_8px_rgba(0,242,255,0.5)]" />}
    </div>
    {isLoading ? (
      <div className="p-8 flex justify-center">
        <p className="text-xs bg-gradient-to-r from-apex-cyan via-white to-apex-violet bg-clip-text text-transparent animate-pulse font-medium">
          Loading diagnostic data...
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
          {code as string}
        </SyntaxHighlighter>
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-transparent to-black/20" />
      </div>
    )}
  </div>
)

async function fetchScreenshots(): Promise<Screenshot[]> {
  try {
    const existing = await window.electronAPI.getScreenshots()
    return (Array.isArray(existing) ? existing : []).map((p) => ({
      id: p.path, path: p.path, preview: p.preview, timestamp: Date.now()
    }))
  } catch (error) { throw error }
}

interface DebugProps {
  isProcessing: boolean
  setIsProcessing: (isProcessing: boolean) => void
  currentLanguage: string
  setLanguage: (language: string) => void
}

const Debug: React.FC<DebugProps> = ({
  isProcessing,
  setIsProcessing,
  currentLanguage,
  setLanguage
}) => {
  const [tooltipVisible, setTooltipVisible] = useState(false)
  const [tooltipHeight, setTooltipHeight] = useState(0)
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const contentRef = useRef<HTMLDivElement>(null)

  const { data: screenshots = [], refetch } = useQuery<Screenshot[]>({
    queryKey: ["screenshots"], queryFn: fetchScreenshots, staleTime: Infinity, gcTime: Infinity, refetchOnWindowFocus: false
  })

  const [newCode, setNewCode] = useState<string | null>(null)
  const [thoughtsData, setThoughtsData] = useState<string[] | null>(null)
  const [timeComplexityData, setTimeComplexityData] = useState<string | null>(null)
  const [spaceComplexityData, setSpaceComplexityData] = useState<string | null>(null)
  const [debugAnalysis, setDebugAnalysis] = useState<string | null>(null)

  useEffect(() => {
    const cached = queryClient.getQueryData(["new_solution"]) as any
    if (cached) {
      if (cached.debug_analysis) {
        setDebugAnalysis(cached.debug_analysis)
        setNewCode(cached.code || "// Analysis below")
        setThoughtsData(cached.debug_analysis.split('\n\n').filter(Boolean).slice(0, 3))
      } else {
        setNewCode(cached.code || "// No analysis")
        setThoughtsData(cached.thoughts || ["System analysis complete"])
      }
      setTimeComplexityData(cached.time_complexity || "O(N)")
      setSpaceComplexityData(cached.space_complexity || "O(1)")
      setIsProcessing(false)
    }

    const cleanup = [
      window.electronAPI.onScreenshotTaken(() => refetch()),
      window.electronAPI.onResetView(() => refetch()),
      window.electronAPI.onDebugSuccess((data: any) => {
        queryClient.setQueryData(["new_solution"], data)
        setDebugAnalysis(data.debug_analysis || null)
        setNewCode(data.code || "// Analysis Ready")
        setThoughtsData(data.debug_analysis ? data.debug_analysis.split('\n\n').slice(0, 3) : data.thoughts || ["Diagnostics finished"])
        setTimeComplexityData(data.time_complexity || "O(N)")
        setSpaceComplexityData(data.space_complexity || "O(1)")
        setIsProcessing(false)
      }),
      window.electronAPI.onDebugStart(() => setIsProcessing(true)),
      window.electronAPI.onDebugError(() => { showToast("Error", "Debugging failed", "error"); setIsProcessing(false) })
    ]

    const updateDim = () => {
      if (contentRef.current) {
        let h = contentRef.current.scrollHeight
        if (tooltipVisible) h += tooltipHeight
        window.electronAPI.updateContentDimensions({ width: contentRef.current.scrollWidth, height: h })
      }
    }
    const obs = new ResizeObserver(updateDim)
    if (contentRef.current) obs.observe(contentRef.current)
    updateDim()

    return () => { obs.disconnect(); cleanup.forEach(f => f()) }
  }, [tooltipVisible, tooltipHeight])

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white antialiased font-sans">
      {/* Background Accents */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-30">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-apex-cyan/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-apex-violet/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div ref={contentRef} className="relative z-10 px-6 py-6 max-w-4xl mx-auto space-y-6">
        <SolutionCommands
          onTooltipVisibilityChange={(v, h) => { setTooltipVisible(v); setTooltipHeight(h) }}
          isProcessing={isProcessing}
          extraScreenshots={screenshots}
          credits={999}
          currentLanguage={currentLanguage}
          setLanguage={setLanguage}
        />

        <div className="space-y-6">
          {screenshots.length > 0 && (
            <div className="glass-card p-4 animate-in">
              <ScreenshotQueue screenshots={screenshots} onDeleteScreenshot={async (i) => {
                await window.electronAPI.deleteScreenshot(screenshots[i].path); refetch()
              }} isLoading={isProcessing} />
            </div>
          )}

          <ContentSection
            title="Diagnostics & Changes"
            content={thoughtsData && (
              <div className="space-y-3">
                {thoughtsData.map((t, i) => (
                  <div key={i} className="flex items-start gap-3 group">
                    <div className="w-1.5 h-1.5 rounded-full bg-apex-cyan/50 mt-2 shrink-0 group-hover:bg-apex-cyan transition-colors" />
                    <div className="text-white/70 group-hover:text-white transition-colors">{t}</div>
                  </div>
                ))}
              </div>
            )}
            isLoading={!thoughtsData}
          />

          <CodeSection title="Refined Solution" code={newCode} isLoading={!newCode} currentLanguage={currentLanguage} />

          {debugAnalysis && (
            <div className="glass-card p-4 space-y-3 animate-in" style={{ animationDelay: '0.2s' }}>
              <div className="flex items-center justify-between border-b border-white/5 pb-2">
                <span className="text-[11px] font-bold text-white/40 uppercase tracking-widest">In-depth Analysis</span>
                <div className="w-1.5 h-1.5 rounded-full bg-apex-violet shadow-[0_0_8px_rgba(188,0,255,0.5)]" />
              </div>
              <div className="text-[13px] leading-[1.6] text-white/70 whitespace-pre-wrap font-medium">
                {debugAnalysis}
              </div>
            </div>
          )}

          <ComplexitySection timeComplexity={timeComplexityData} spaceComplexity={spaceComplexityData} isLoading={!timeComplexityData} />
        </div>
      </div>
    </div>
  )
}

export default Debug
