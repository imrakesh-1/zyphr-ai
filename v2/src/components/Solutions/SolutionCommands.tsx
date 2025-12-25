import React, { useState, useEffect, useRef } from "react"
import { useToast } from "../../contexts/toast"
import { Screenshot } from "../../types/screenshots"
import { supabase } from "../../lib/supabase"
import { LanguageSelector } from "../shared/LanguageSelector"
import { COMMAND_KEY } from "../../utils/platform"

export interface SolutionCommandsProps {
  onTooltipVisibilityChange: (visible: boolean, height: number) => void
  isProcessing: boolean
  screenshots?: Screenshot[]
  extraScreenshots?: Screenshot[]
  credits: number
  currentLanguage: string
  setLanguage: (language: string) => void
}

const SolutionCommands: React.FC<SolutionCommandsProps> = ({
  onTooltipVisibilityChange,
  isProcessing,
  extraScreenshots = [],
  credits,
  currentLanguage,
  setLanguage
}) => {
  const [isTooltipVisible, setIsTooltipVisible] = useState(false)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const { showToast } = useToast()

  useEffect(() => {
    if (onTooltipVisibilityChange) {
      let tooltipHeight = 0
      if (tooltipRef.current && isTooltipVisible) {
        tooltipHeight = tooltipRef.current.offsetHeight + 10
      }
      onTooltipVisibilityChange(isTooltipVisible, tooltipHeight)
    }
  }, [isTooltipVisible, onTooltipVisibilityChange])

  const handleMouseEnter = () => setIsTooltipVisible(true)
  const handleMouseLeave = () => setIsTooltipVisible(false)

  const handleSignOut = async () => {
    try {
      localStorage.clear()
      sessionStorage.clear()
      await supabase.auth.signOut()
    } catch (err) { console.error("Error signing out:", err) }
  }

  return (
    <div className="pt-2 flex justify-center w-full">
      <div className="glass-pill flex items-center gap-1.5 shadow-2xl glow-violet animate-in">
        {/* Toggle Window */}
        <button
          className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all group overflow-hidden"
          onClick={async () => {
            try {
              const result = await window.electronAPI.toggleMainWindow()
              if (!result.success) showToast("Error", "Toggle failed", "error")
            } catch (error) { showToast("Error", "Internal error", "error") }
          }}
        >
          <div className="w-5 h-5 flex items-center justify-center bg-apex-violet/10 rounded-lg group-hover:scale-110 transition-transform">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-apex-violet">
              <rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" />
            </svg>
          </div>
          <span className="text-[11px] font-medium text-white/80">Visibility</span>
          <div className="flex gap-0.5 opacity-30">
            <span className="text-[9px] bg-white/10 px-1 rounded">{COMMAND_KEY}</span>
            <span className="text-[9px] bg-white/10 px-1 rounded">B</span>
          </div>
        </button>

        {!isProcessing && (
          <>
            <div className="w-px h-4 bg-white/10 mx-1" />

            {/* Capture More */}
            <button
              className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all group"
              onClick={async () => {
                try {
                  const result = await window.electronAPI.triggerScreenshot()
                  if (!result.success) showToast("Error", "Capture failed", "error")
                } catch (error) { showToast("Error", "System error", "error") }
              }}
            >
              <div className="w-5 h-5 flex items-center justify-center bg-apex-cyan/10 rounded-lg group-hover:scale-110 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-apex-cyan">
                  <circle cx="12" cy="12" r="10" /><path d="M12 8v8" /><path d="M8 12h8" />
                </svg>
              </div>
              <span className="text-[11px] font-medium text-white/80">
                {extraScreenshots.length === 0 ? "Add Debug" : `Debug (${extraScreenshots.length})`}
              </span>
              <span className="text-[9px] bg-white/10 px-1 rounded opacity-30">{COMMAND_KEY} H</span>
            </button>

            {extraScreenshots.length > 0 && (
              <button
                className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all group bg-apex-violet/10 border border-apex-violet/30"
                onClick={async () => {
                  try {
                    const result = await window.electronAPI.triggerProcessScreenshots()
                    if (!result.success) showToast("Error", "Debug failed", "error")
                  } catch (error) { showToast("Error", "Internal error", "error") }
                }}
              >
                <span className="text-[11px] font-bold text-white uppercase tracking-tighter">Debug Now</span>
              </button>
            )}
          </>
        )}

        <div className="w-px h-4 bg-white/10 mx-1" />

        {/* Start Over */}
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-red-500/10 transition-all group"
          onClick={async () => {
            try {
              const result = await window.electronAPI.triggerReset()
              if (!result.success) showToast("Error", "Reset failed", "error")
            } catch (error) { showToast("Error", "Reset error", "error") }
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white/40 group-hover:text-red-400">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
          </svg>
          <span className="text-[11px] font-medium text-white/40 group-hover:text-red-400">Reset</span>
        </button>

        {/* Unified Settings */}
        <div
          className="relative inline-block"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <button
            className="w-8 h-8 flex items-center justify-center text-white/40 hover:text-white/90 hover:bg-white/10 rounded-full transition-all focus:outline-none"
            onClick={() => window.electronAPI.openSettingsPortal()}
            title="Open Settings"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l-.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /></svg>
          </button>

          {isTooltipVisible && (
            <div
              ref={tooltipRef}
              className="absolute top-full right-0 pt-2 w-64 z-[100] animate-in"
            >
              <div className="glass-surface rounded-2xl p-4 shadow-2xl space-y-4">
                <div className="text-[10px] font-bold text-white/40 uppercase tracking-widest border-b border-white/5 pb-2">Active Controls</div>
                <div className="space-y-1">
                  {[
                    { label: "Configure API", action: () => window.electronAPI.openSettingsPortal(), icon: "⚙️" },
                    { label: "Sign Out", action: handleSignOut, icon: "🚪", color: "text-red-400" },
                  ].map((item, i) => (
                    <button
                      key={i}
                      onClick={item.action}
                      className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-all text-left"
                    >
                      <span className="text-sm">{item.icon}</span>
                      <span className={`text-[11px] font-medium ${item.color || 'text-white/80'}`}>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SolutionCommands
