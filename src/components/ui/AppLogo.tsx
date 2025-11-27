
import React from 'react';

export const AppLogo: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="logo_grad_primary" x1="20" y1="20" x2="180" y2="180" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22d3ee" /> {/* Cyan 400 */}
        <stop offset="50%" stopColor="#06b6d4" /> {/* Cyan 500 */}
        <stop offset="100%" stopColor="#0891b2" /> {/* Cyan 600 */}
      </linearGradient>
       <linearGradient id="logo_grad_accent" x1="180" y1="20" x2="20" y2="180" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#5eead4" /> {/* Teal 300 */}
        <stop offset="100%" stopColor="#14b8a6" /> {/* Teal 500 */}
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>
    
    {/* Outer Ring */}
    <circle cx="100" cy="100" r="95" stroke="url(#logo_grad_primary)" strokeWidth="2" className="opacity-30" />
    <circle cx="100" cy="100" r="88" stroke="url(#logo_grad_accent)" strokeWidth="1" className="opacity-20" />
    
    {/* Main V Shape - Top Wave (Cyan) */}
    <path 
      d="M30 85 C 30 85, 70 60, 100 110 C 130 160, 170 85, 170 85" 
      stroke="url(#logo_grad_primary)" 
      strokeWidth="18" 
      strokeLinecap="round"
      strokeLinejoin="round"
      className="drop-shadow-lg"
      fill="none"
    />
    
    {/* Accent Wave - Bottom Wave (Teal) */}
    <path 
       d="M30 110 C 30 110, 70 85, 100 135 C 130 185, 170 110, 170 110" 
       stroke="url(#logo_grad_accent)" 
       strokeWidth="14" 
       strokeLinecap="round"
       strokeLinejoin="round"
       className="opacity-80 mix-blend-multiply"
       fill="none"
    />
    
    {/* Gloss Highlight */}
    <path 
       d="M40 85 C 40 85, 75 65, 100 105" 
       stroke="white" 
       strokeWidth="4" 
       strokeLinecap="round"
       className="opacity-40 blur-[1px]"
       fill="none"
    />
  </svg>
);
