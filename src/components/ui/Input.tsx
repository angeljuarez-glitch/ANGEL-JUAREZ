
import React from 'react';
import { twMerge } from 'tailwind-merge';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

const Input: React.FC<InputProps> = ({ className, label, ...props }) => {
  return (
    <div className="flex flex-col gap-2 w-full">
      {label && <label className="text-xs uppercase tracking-widest text-slate-400 font-bold ml-1 drop-shadow-sm">{label}</label>}
      <input 
        className={twMerge(
          "glass-input",
          className
        )}
        {...props}
      />
    </div>
  );
};

export default Input;
