
/** @type {import('tailwindcss').Config} */
export default {
  // Dark mode disabled strictly
  darkMode: 'class', 
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        // CRITICAL: Export Logic relies on 'brand-cyan' being Black for high contrast printing. DO NOT CHANGE.
        brand: {
          cyan: '#000000', 
        },
        // White Silver / Pastel Glass Theme
        vision: {
          bg: '#F8FAFC', // Slate 50 - Ultra Clean
          
          // These are now ALL LIGHT colors. No dark variants.
          glass: 'rgba(255, 255, 255, 0.75)',
          glassBorder: 'rgba(255, 255, 255, 0.8)',
          
          text: '#334155', // Slate 700
          muted: '#94A3B8', // Slate 400
          
          // Re-mapped "Dark" vars to Light Silver to prevent errors but keep look light
          bgDark: '#F8FAFC', 
          glassDark: 'rgba(255, 255, 255, 0.75)',
          glassBorderDark: 'rgba(255, 255, 255, 0.8)',
          textDark: '#334155',
          mutedDark: '#94A3B8',

          // Logo Palette Integration (Cyan & Teal)
          primary: '#06b6d4', // Cyan 500 - Logo Mid Tone
          accent: '#14b8a6',  // Teal 500 - Logo Accent
          
          // Lighter variants for backgrounds/tints
          mint: '#CCFBF1',    // Teal 100
          soft: '#CFFAFE',    // Cyan 100
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'serif'],
        sans: ['"Lato"', 'sans-serif'],
      },
      boxShadow: {
        // 3D Glass Effects - Neumorphic/Glass hybrid
        'spatial': '20px 20px 60px #cbd5e1, -20px -20px 60px #ffffff',
        'spatial-card': '10px 10px 20px #cbd5e1, -10px -10px 20px #ffffff',
        'glass': '0 8px 32px 0 rgba(6, 182, 212, 0.15)', // Cyan tint
        'glass-hover': '0 15px 35px 0 rgba(6, 182, 212, 0.25)', // Cyan glow
        'inner-light': 'inset 2px 2px 5px rgba(203, 213, 225, 0.3), inset -3px -3px 7px rgba(255, 255, 255, 0.8)',
        '3d-button': '5px 5px 10px #b8b9be, -5px -5px 10px #ffffff',
        '3d-button-active': 'inset 5px 5px 10px #b8b9be, inset -5px -5px 10px #ffffff',
        // New Softer Wide Shadow
        'dreamy': '30px 30px 80px rgba(6, 182, 212, 0.15), -30px -30px 80px rgba(255, 255, 255, 1)',
        'dreamy-card': '15px 15px 40px rgba(6, 182, 212, 0.1), -15px -15px 40px rgba(255, 255, 255, 1)',
      },
      backgroundImage: {
        // Ultra light silver gradient
        'vision-gradient': 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)', 
        'vision-gradient-dark': 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)', // Force light
        'glass-gradient': 'linear-gradient(145deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.6) 100%)',
        'pastel-gradient': 'linear-gradient(to right, #A5F3FC, #5EEAD4)', // Cyan 200 to Teal 300
      }
    },
  },
  plugins: [],
}
