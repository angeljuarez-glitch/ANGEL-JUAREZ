
import React from 'react';
import { twMerge } from 'tailwind-merge';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
}

const Button: React.FC<ButtonProps> = ({ className, variant = 'primary', ...props }) => {
  const baseStyles = "px-6 py-3 transition-all duration-300 font-sans tracking-wide text-sm rounded-2xl flex items-center justify-center gap-2 font-bold active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest";
  
  const variants = {
    // Primary: Pastel Aqua 3D Button
    primary: "bg-gradient-to-br from-vision-soft to-vision-primary text-slate-800 shadow-[6px_6px_12px_#cbd5e1,-6px_-6px_12px_#ffffff] hover:shadow-[8px_8px_16px_#cbd5e1,-8px_-8px_16px_#ffffff] active:shadow-[inset_4px_4px_8px_#93c5fd,inset_-4px_-4px_8px_#ffffff] border border-white/50",
    
    // Secondary: White 3D Button
    secondary: "bg-white text-slate-600 shadow-[5px_5px_10px_#d1d5db,-5px_-5px_10px_#ffffff] hover:shadow-[7px_7px_14px_#cbd5e1,-7px_-7px_14px_#ffffff] hover:text-vision-primary active:shadow-[inset_3px_3px_6px_#d1d5db,inset_-3px_-3px_6px_#ffffff] border border-white",
    
    // Outline: Flat with border
    outline: "bg-transparent text-slate-500 border-2 border-slate-300 hover:border-vision-primary hover:text-vision-primary",
    
    // Ghost: Text only
    ghost: "bg-transparent text-slate-400 hover:text-vision-primary hover:bg-white/50 shadow-none hover:shadow-sm"
  };

  return (
    <button 
      className={twMerge(baseStyles, variants[variant], className)}
      {...props}
    />
  );
};

export default Button;
