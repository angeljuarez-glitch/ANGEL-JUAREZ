
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export const TooltipManager: React.FC = () => {
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  useEffect(() => {
    let activeEl: HTMLElement | null = null;

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const el = target.closest('[title], [data-tooltip]') as HTMLElement;
      
      if (el) {
        // Swap title for data-tooltip to suppress native tooltip
        const title = el.getAttribute('title');
        if (title) {
            el.setAttribute('data-tooltip', title);
            el.removeAttribute('title');
        }
        
        const text = el.getAttribute('data-tooltip');
        if (text) {
            activeEl = el;
            const rect = el.getBoundingClientRect();
            // Position: Center Top
            setTooltip({
                text,
                x: rect.left + rect.width / 2,
                y: rect.top - 8 
            });
        }
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        const related = e.relatedTarget as Node;
        
        // Hide if leaving the active element to something outside it
        if (activeEl && (target === activeEl || activeEl.contains(target))) {
            if (!activeEl.contains(related)) {
                setTooltip(null);
                activeEl = null;
            }
        }
    };
    
    const handleClick = () => {
        setTooltip(null);
    };

    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('click', handleClick);

    return () => {
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('click', handleClick);
    };
  }, []);

  if (!tooltip) return null;

  return createPortal(
    <div 
      className="fixed z-[9999] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-600 bg-white/90 backdrop-blur-xl border border-white/60 shadow-dreamy-card rounded-lg pointer-events-none transform -translate-x-1/2 -translate-y-100 transition-all duration-200 animate-in fade-in zoom-in-95 slide-in-from-bottom-1"
      style={{ left: tooltip.x, top: tooltip.y }}
    >
      {tooltip.text}
      {/* Tiny Arrow */}
      <div className="absolute left-1/2 bottom-0 transform -translate-x-1/2 translate-y-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-white/80"></div>
    </div>,
    document.body
  );
};
