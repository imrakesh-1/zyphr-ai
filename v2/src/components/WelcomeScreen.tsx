import React from 'react';
import { Button } from './ui/button';

interface WelcomeScreenProps {
  onOpenSettings: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onOpenSettings }) => {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-6 overflow-hidden bg-[#0A0A0B]">
      {/* Cinematic Background Glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-apex-cyan/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-apex-violet/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />

      <div className="max-w-md w-full glass-surface rounded-[2rem] p-8 relative z-10 animate-in">
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-gradient-to-tr from-apex-cyan to-apex-violet rounded-2xl mb-4 flex items-center justify-center glow-cyan">
            <img src="./logo512.png" alt="Zyphr AI Logo" className="w-8 h-8 animate-float" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex flex-col items-center gap-1">
            <span>Zyphr AI</span>
            <span className="text-xs font-medium px-3 py-1 bg-apex-cyan/10 text-apex-cyan rounded-full border border-apex-cyan/20">Unlocked Edition</span>
          </h1>
        </div>

        <div className="space-y-6 mb-10">
          <div className="text-center">
            <h2 className="text-xl font-medium text-white/90 mb-2">Technical Interview Assistant</h2>
            <p className="text-white/50 text-sm leading-relaxed">
              Ace your interviews with real-time AI solutions, hidden from everyone but you.
            </p>
          </div>

          <div className="glass-card !p-4">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-3">Global Shortcuts</h3>
            <div className="space-y-3">
              {[
                { label: "Toggle App", key: "Cmd+B" },
                { label: "Capture Problem", key: "Cmd+H" },
                { label: "Solve Instant", key: "Cmd+↵" },
                { label: "Reset Session", key: "Cmd+R" },
              ].map((item, i) => (
                <div key={i} className="flex justify-between items-center group">
                  <span className="text-sm text-white/60 group-hover:text-white/90 transition-colors">{item.label}</span>
                  <span className="text-[10px] font-medium px-2 py-1 bg-white/5 rounded-md border border-white/5 text-white/40 group-hover:text-apex-cyan group-hover:border-apex-cyan/30 transition-all">{item.key}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Button
            className="w-full h-12 bg-white text-black hover:bg-white/90 rounded-2xl font-semibold transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] active:scale-95"
            onClick={onOpenSettings}
          >
            Configure API Keys
          </Button>
          <div className="text-white/30 text-[10px] text-center">
            Supports OpenAI, Gemini, and Anthropic
          </div>
        </div>
      </div>

      <div className="mt-8 text-white/20 text-xs flex items-center gap-2">
        <div className="w-1.5 h-1.5 bg-apex-cyan rounded-full animate-pulse" />
        Ready to capture your first problem
      </div>
    </div>
  );
};