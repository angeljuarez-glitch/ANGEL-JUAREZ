
import React from 'react';

export const BackgroundWave: React.FC = () => {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      {/* 
         Fluid Wave Graphic 
         Designed to sit behind glass panels to create refraction/depth effects.
      */}
      
      {/* Wave Group 1: Bottom Left - Main Aqua/Mint Flow */}
      <div className="absolute -bottom-20 -left-20 w-[120vw] h-[50vh] opacity-40">
        <svg viewBox="0 0 1440 320" className="w-full h-full" preserveAspectRatio="none">
          {/* Layer 1: Soft Purple (Deepest) */}
          <path 
            fill="rgba(216, 180, 254, 0.1)" 
            className="animate-wave-slow origin-bottom"
            d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,181.3C960,181,1056,235,1152,234.7C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          ></path>
          
          {/* Layer 2: Vision Primary (Aqua) */}
          <path 
            fill="rgba(103, 232, 249, 0.15)" 
            className="animate-wave-medium origin-bottom"
            d="M0,96L48,112C96,128,192,160,288,186.7C384,213,480,235,576,213.3C672,192,768,128,864,128C960,128,1056,192,1152,208C1248,224,1344,192,1392,176L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          ></path>

          {/* Layer 3: Vision Accent (Mint) */}
          <path 
            fill="rgba(94, 234, 212, 0.1)" 
            className="animate-wave-fast origin-bottom"
            d="M0,256L48,245.3C96,235,192,213,288,192C384,171,480,149,576,165.3C672,181,768,235,864,250.7C960,267,1056,245,1152,224C1248,203,1344,181,1392,170.7L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          ></path>
        </svg>
      </div>

      {/* Wave Group 2: Top Right - Subtle Counter-Flow */}
      <div className="absolute top-0 right-0 w-[80vw] h-[40vh] opacity-30 rotate-180">
        <svg viewBox="0 0 1440 320" className="w-full h-full" preserveAspectRatio="none">
           <path 
            fill="rgba(165, 243, 252, 0.15)" 
            className="animate-wave-slow"
            d="M0,64L48,80C96,96,192,128,288,128C384,128,480,96,576,106.7C672,117,768,171,864,197.3C960,224,1056,224,1152,197.3C1248,171,1344,117,1392,90.7L1440,64L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
          ></path>
        </svg>
      </div>
    </div>
  );
};
