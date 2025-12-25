import React, { useState, useEffect, useRef } from "react"
import { useQuery } from "@tanstack/react-query"
import ScreenshotQueue from "../components/Queue/ScreenshotQueue"
import QueueCommands from "../components/Queue/QueueCommands"

import { useToast } from "../contexts/toast"
import { Screenshot } from "../types/screenshots"

async function fetchScreenshots(): Promise<Screenshot[]> {
  try {
    const existing = await window.electronAPI.getScreenshots()
    return existing
  } catch (error) {
    console.error("Error loading screenshots:", error)
    throw error
  }
}

interface QueueProps {
  setView: (view: "queue" | "solutions" | "debug") => void
  credits: number
  currentLanguage: string
  setLanguage: (language: string) => void
}

const Queue: React.FC<QueueProps> = ({
  setView,
  credits,
  currentLanguage,
  setLanguage
}) => {
  const { showToast } = useToast()
  const [isTooltipVisible, setIsTooltipVisible] = useState(false)
  const [tooltipHeight, setTooltipHeight] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)

  const {
    data: screenshots = [],
    refetch
  } = useQuery<Screenshot[]>({
    queryKey: ["screenshots"],
    queryFn: fetchScreenshots,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false
  })

  const handleDeleteScreenshot = async (index: number) => {
    const screenshotToDelete = screenshots[index]
    try {
      const response = await window.electronAPI.deleteScreenshot(screenshotToDelete.path)
      if (response.success) refetch()
    } catch (error) { console.error("Error deleting screenshot:", error) }
  }

  useEffect(() => {
    const cleanupFunctions = [
      window.electronAPI.onScreenshotTaken(() => refetch()),
      window.electronAPI.onResetView(() => refetch()),
      window.electronAPI.onDeleteLastScreenshot(async () => {
        if (screenshots.length > 0) await handleDeleteScreenshot(screenshots.length - 1)
        else showToast("No Screenshots", "Nothing to delete", "neutral")
      }),
      window.electronAPI.onSolutionError((error: string) => {
        showToast("Processing Failed", error, "error")
        setView("queue")
      }),
      window.electronAPI.onProcessingNoScreenshots(() => {
        showToast("No Screenshots", "Capture a problem first", "neutral")
      }),
    ]
    return () => { cleanupFunctions.forEach(fn => fn()) }
  }, [refetch, screenshots, showToast, setView])

  const handleTooltipVisibilityChange = (visible: boolean, height: number) => {
    setIsTooltipVisible(visible)
    setTooltipHeight(height)
  }

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white antialiased font-sans selection:bg-apex-cyan/30">
      {/* Cinematic Background Accents */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-30">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-apex-cyan/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-apex-violet/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div ref={contentRef} className="relative z-10 px-6 py-6 max-w-2xl mx-auto flex flex-col items-center min-h-screen">
        <div className="w-full space-y-6 flex flex-col items-center">
          {/* Screenshot List */}
          {screenshots.length > 0 && (
            <div className="glass-card p-4 w-full animate-in shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Capture Queue</span>
                <span className="text-[10px] text-apex-cyan font-bold tabular-nums bg-apex-cyan/10 px-2 py-0.5 rounded-full border border-apex-cyan/20">
                  {screenshots.length} {screenshots.length === 1 ? 'Capture' : 'Captures'}
                </span>
              </div>
              <ScreenshotQueue
                isLoading={false}
                screenshots={screenshots}
                onDeleteScreenshot={handleDeleteScreenshot}
              />
            </div>
          )}

          {/* Empty State */}
          {screenshots.length === 0 && (
            <div className="py-20 flex flex-col items-center text-center space-y-4 animate-in">
              <div className="w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center shadow-2xl relative group">
                <div className="absolute inset-0 bg-apex-cyan/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-white/20 group-hover:text-apex-cyan transition-colors relative z-10">
                  <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" />
                </svg>
              </div>
              <div className="space-y-1">
                <h3 className="text-white font-medium">No Captures Yet</h3>
                <p className="text-white/40 text-xs max-w-[200px]">Capture any problem on your screen to get started</p>
              </div>
            </div>
          )}

          {/* Command Bar */}
          <div className="w-full max-w-xs transition-all">
            <QueueCommands
              onTooltipVisibilityChange={handleTooltipVisibilityChange}
              screenshotCount={screenshots.length}
              credits={credits}
              currentLanguage={currentLanguage}
              setLanguage={setLanguage}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default Queue
