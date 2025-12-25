import React, { useState, useEffect, useRef } from "react"
import { createRoot } from "react-dom/client"

import { useToast } from "../../contexts/toast"
import { LanguageSelector } from "../shared/LanguageSelector"
import { COMMAND_KEY } from "../../utils/platform"

interface QueueCommandsProps {
  onTooltipVisibilityChange: (visible: boolean, height: number) => void
  screenshotCount?: number
  credits: number
  currentLanguage: string
  setLanguage: (language: string) => void
}

const QueueCommands: React.FC<QueueCommandsProps> = ({
  onTooltipVisibilityChange,
  screenshotCount = 0,
  credits,
  currentLanguage,
  setLanguage
}) => {
  const [isTooltipVisible, setIsTooltipVisible] = useState(false)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const { showToast } = useToast()

  // Extract the repeated language selection logic into a separate function
  const extractLanguagesAndUpdate = (direction?: 'next' | 'prev') => {
    const hiddenRenderContainer = document.createElement('div');
    hiddenRenderContainer.style.position = 'absolute';
    hiddenRenderContainer.style.left = '-9999px';
    document.body.appendChild(hiddenRenderContainer);

    const root = createRoot(hiddenRenderContainer);
    root.render(
      <LanguageSelector
        currentLanguage={currentLanguage}
        setLanguage={() => { }}
      />
    );

    setTimeout(() => {
      const selectElement = hiddenRenderContainer.querySelector('select');
      if (selectElement) {
        const options = Array.from(selectElement.options);
        const values = options.map(opt => opt.value);
        const currentIndex = values.indexOf(currentLanguage);
        let newIndex = currentIndex;

        if (direction === 'prev') {
          newIndex = (currentIndex - 1 + values.length) % values.length;
        } else {
          newIndex = (currentIndex + 1) % values.length;
        }

        if (newIndex !== currentIndex) {
          setLanguage(values[newIndex]);
          window.electronAPI.updateConfig({ language: values[newIndex] });
        }
      }

      root.unmount();
      document.body.removeChild(hiddenRenderContainer);
    }, 50);
  };

  useEffect(() => {
    let tooltipHeight = 0
    if (tooltipRef.current && isTooltipVisible) {
      tooltipHeight = tooltipRef.current.offsetHeight + 10
    }
    onTooltipVisibilityChange(isTooltipVisible, tooltipHeight)
  }, [isTooltipVisible])

  const handleSignOut = async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      await window.electronAPI.updateConfig({ apiKey: '' });
      showToast('Success', 'Logged out successfully', 'success');
      setTimeout(() => { window.location.reload(); }, 1500);
    } catch (err) {
      console.error("Error logging out:", err);
      showToast('Error', 'Failed to log out', 'error');
    }
  }

  const handleMouseEnter = () => setIsTooltipVisible(true)
  const handleMouseLeave = () => setIsTooltipVisible(false)

  return (
    <div className="pt-2 flex justify-center w-full">
      <div className="glass-pill flex items-center gap-1.5 shadow-2xl glow-cyan animate-in">
        {/* Screenshot Button */}
        <button
          className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all group overflow-hidden"
          onClick={async () => {
            try {
              const result = await window.electronAPI.triggerScreenshot()
              if (!result.success) showToast("Error", "Failed to capture", "error")
            } catch (error) { showToast("Error", "Capture failed", "error") }
          }}
        >
          <div className="w-5 h-5 flex items-center justify-center bg-apex-cyan/10 rounded-lg group-hover:scale-110 transition-transform">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-apex-cyan">
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
              <circle cx="12" cy="13" r="3" />
            </svg>
          </div>
          <span className="text-[11px] font-medium text-white/80">
            {screenshotCount === 0 ? "Capture" : `Captures (${screenshotCount})`}
          </span>
          <div className="flex gap-0.5 opacity-30 group-hover:opacity-100 transition-opacity">
            <span className="text-[9px] bg-white/10 px-1 rounded">{COMMAND_KEY}</span>
            <span className="text-[9px] bg-white/10 px-1 rounded">H</span>
          </div>
        </button>

        <div className="w-px h-4 bg-white/10 mx-1" />

        {/* Solve Button */}
        {screenshotCount > 0 && (
          <button
            className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-white/10 transition-all group overflow-hidden bg-apex-cyan/5 border border-apex-cyan/20"
            onClick={async () => {
              try {
                const result = await window.electronAPI.triggerProcessScreenshots()
                if (!result.success) showToast("Error", "Solve failed", "error")
              } catch (error) { showToast("Error", "Processing error", "error") }
            }}
          >
            <div className="w-5 h-5 flex items-center justify-center bg-apex-cyan/20 rounded-lg group-hover:scale-110 transition-transform shadow-[0_0_10px_rgba(0,242,255,0.2)]">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="m5 22 7-15 7 15" />
                <path d="m2 10 20-5" />
                <path d="m12 7V2" />
              </svg>
            </div>
            <span className="text-[11px] font-bold text-white tracking-wide">SOLVE</span>
            <div className="flex gap-0.5 opacity-50">
              <span className="text-[9px] bg-white/10 px-1 rounded">{COMMAND_KEY}</span>
              <span className="text-[9px] bg-white/10 px-1 rounded">↵</span>
            </div>
          </button>
        )}

        {/* Settings Toggle */}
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
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" /><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 1 1.73V4a2 2 0 0 0-2-2z" />
            </svg>
          </button>

          {isTooltipVisible && (
            <div
              ref={tooltipRef}
              className="absolute top-full left-1/2 -translate-x-1/2 pt-2 w-72 z-[100] animate-in"
            >
              <div className="glass-surface rounded-2xl p-4 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Global Options</span>
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-apex-cyan animate-pulse" />
                    <div className="w-1.5 h-1.5 rounded-full bg-apex-violet animate-pulse" style={{ animationDelay: '0.5s' }} />
                  </div>
                </div>

                <div className="space-y-2">
                  {[
                    { label: "Settings Portal", sub: "Configure AI & API keys", action: () => window.electronAPI.openSettingsPortal(), icon: "⚙️" },
                    { label: "Switch Language", sub: `Current: ${currentLanguage}`, action: () => extractLanguagesAndUpdate('next'), icon: "🌐" },
                    { label: "Log Out", sub: "Clear session & keys", action: handleSignOut, icon: "🚪", color: "text-red-400" },
                  ].map((item, i) => (
                    <button
                      key={i}
                      onClick={item.action}
                      className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-all group text-left"
                    >
                      <span className="text-sm grayscale group-hover:grayscale-0 transition-all">{item.icon}</span>
                      <div className="flex flex-col">
                        <span className={`text-[11px] font-medium ${item.color || 'text-white/80'}`}>{item.label}</span>
                        <span className="text-[9px] text-white/30">{item.sub}</span>
                      </div>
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

export default QueueCommands
