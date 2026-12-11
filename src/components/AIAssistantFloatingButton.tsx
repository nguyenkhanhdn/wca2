import React, { useState } from 'react';
import { AIAssistantIcon } from './AIAssistantIcon';
import { Sparkles, Mic, Minus, MessageSquare } from 'lucide-react';

interface AIAssistantFloatingButtonProps {
  onClick: () => void;
  isOpen?: boolean;
}

export const AIAssistantFloatingButton: React.FC<AIAssistantFloatingButtonProps> = ({
  onClick,
  isOpen = false
}) => {
  const [isCalloutMinimized, setIsCalloutMinimized] = useState(false);

  if (isOpen) return null;

  return (
    <div className="fixed bottom-12 sm:bottom-14 right-4 sm:right-6 z-40 flex items-end gap-2.5 group">
      {/* Elderly-friendly Speech Bubble Hint (Minimizable to free screen space) */}
      {!isCalloutMinimized && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          className="hidden md:flex flex-col items-start cursor-pointer bg-white/95 backdrop-blur-md pl-4 pr-3 py-2.5 rounded-2xl shadow-xl border border-sky-200 hover:border-sky-300 transition-all max-w-[270px]"
        >
          <div className="w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#163a5f]">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="whitespace-nowrap">TRỢ LÝ AI MỘT CỬA</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsCalloutMinimized(true);
              }}
              aria-label="Thu nhỏ hộp thoại gợi ý Trợ lý AI"
              title="Thu nhỏ hộp thoại để xem thoáng hơn"
              className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-xs font-medium text-slate-700 mt-1">
            Bác cần làm thủ tục gì?{' '}
            <strong className="text-[#1d4ed8] underline underline-offset-2">Chạm để nói</strong>
          </p>
        </div>
      )}

      {/* Main Circular Floating Button + optional restore toggle when callout is minimized */}
      <div className="relative flex flex-col items-end gap-1.5">
        {isCalloutMinimized && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsCalloutMinimized(false);
            }}
            aria-label="Hiện lại hộp thoại Trợ lý AI Một Cửa"
            title="Hiện lại gợi ý Trợ lý AI"
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/95 hover:bg-white text-[#163a5f] border border-sky-200 shadow-md text-[11px] font-bold cursor-pointer transition-colors"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Hiện gợi ý</span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          aria-label="Mở Trợ lý AI Một Cửa hỗ trợ thủ tục bằng giọng nói"
          className={`relative flex items-center justify-center rounded-full bg-gradient-to-tr from-[#133354] via-[#1a4673] to-[#215991] text-white shadow-xl hover:shadow-sky-600/35 hover:scale-105 active:scale-95 transition-all duration-200 ring-4 ring-white/90 focus:outline-none focus:ring-4 focus:ring-amber-400 cursor-pointer ${
            isCalloutMinimized ? 'w-14 h-14' : 'w-16 h-16 sm:w-[70px] sm:h-[70px]'
          }`}
        >
          <div className="relative z-10 flex flex-col items-center justify-center">
            <AIAssistantIcon
              className={`${isCalloutMinimized ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'} text-white`}
            />
            <span className="text-[9px] font-black tracking-widest text-amber-200 mt-0.5 leading-none">
              AI
            </span>
          </div>

          <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md font-bold text-xs border-2 border-white">
            <Mic className="w-3.5 h-3.5 text-slate-900" />
          </span>
        </button>
      </div>
    </div>
  );
};
