// @ts-nocheck
import React, { useState, forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';

// --- UI Components inspired by shadcn/ui ---

export const Card = forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("rounded-2xl text-slate-200 card-glow", className)}
    {...props}
  />
));
Card.displayName = "Card";

export const CardHeader = forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col space-y-1.5 p-4 border-b", className)} 
    style={{ borderColor: 'var(--color-border)' }}
    {...props} />
));
CardHeader.displayName = "CardHeader";

export const CardTitle = forwardRef(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn("font-display font-bold text-lg leading-none tracking-tight text-slate-50", className)}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

export const CardContent = forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-4", className)} {...props} />
));
CardContent.displayName = "CardContent";

export const Button = forwardRef(({ className, variant = 'default', size = 'default', ...props }, ref) => {
  const baseClasses = "inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:pointer-events-none disabled:opacity-50";
  const variants = {
    default: "bg-cyan-600 text-white shadow-lg shadow-cyan-600/30 hover:bg-cyan-500",
    generate: "bg-gradient-to-r from-cyan-500 to-violet-600 text-white font-bold shadow-lg shadow-cyan-500/40 hover:from-cyan-400 hover:to-violet-500",
    ai: "text-white btn-ai font-bold tracking-wider",
    destructive: "bg-red-600 text-slate-50 shadow-lg shadow-red-600/30 hover:bg-red-500",
    outline: "border border-slate-700 bg-transparent hover:bg-slate-800 hover:text-slate-50",
    secondary: "bg-slate-800 text-slate-300 hover:bg-slate-700",
    ghost: "hover:bg-slate-800/50 hover:text-slate-300",
    link: "text-cyan-400 underline-offset-4 hover:underline hover:text-cyan-300",
  };
  const sizes = {
    default: "h-9 px-4",
    sm: "h-8 rounded-md px-3 text-xs",
    lg: "h-10 rounded-md px-6",
    icon: "h-9 w-9",
  };
  const motionProps = variant !== 'link' ? {
      whileHover: { scale: 1.02, y: -1 },
      whileTap: { scale: 0.97 },
      transition: { type: "spring", stiffness: 400, damping: 15 }
  } : {};
  return <motion.button
    className={cn(baseClasses, variants[variant], sizes[size], className)}
    ref={ref}
    {...motionProps}
    {...props} />;
});
Button.displayName = "Button";

export const Input = forwardRef(({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn("flex h-9 w-full rounded-md border border-slate-700/80 bg-slate-900/50 px-3 py-2 text-sm text-slate-200 ring-offset-2 ring-offset-slate-900 transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:border-cyan-600", className)}
      ref={ref}
      {...props}
    />
));
Input.displayName = "Input";

export const Textarea = forwardRef(({ className, ...props }, ref) => (
    <textarea
      className={cn("flex min-h-[64px] w-full rounded-md border border-slate-700/80 bg-slate-900/50 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-500 ring-offset-2 ring-offset-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:border-cyan-600", className)}
      ref={ref}
      {...props}
    />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef(({ className, children, ...props }, ref) => (
    <select
      className={cn("custom-select flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-slate-700/80 bg-slate-900/50 px-3 py-2 text-sm text-slate-200 ring-offset-2 ring-offset-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-600 disabled:cursor-not-allowed disabled:opacity-50", className)}
      ref={ref}
      {...props}
    >
      {children}
    </select>
  ));
Select.displayName = "Select";

export const Label = forwardRef(({ className, ...props }, ref) => (
    <label
        ref={ref}
        className={cn("text-sm font-semibold leading-none text-slate-200 peer-disabled:cursor-not-allowed peer-disabled:opacity-70", className)}
        {...props}
    />
));
Label.displayName = "Label";

export const Toggle = forwardRef(({ className, pressed, ...props }, ref) => (
  <motion.button
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors hover:bg-muted hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
      "border border-slate-700 bg-transparent hover:bg-slate-800 text-slate-300",
      pressed && "bg-cyan-600 text-slate-50 border-cyan-500",
      "px-3 py-1 h-8",
      className
    )}
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
    transition={{ type: "spring", stiffness: 400, damping: 17 }}
    {...props}
  />
));
Toggle.displayName = "Toggle";

export const Badge = forwardRef(({ className, variant = "default", ...props }, ref) => {
    const variants = {
        default: "border-transparent bg-cyan-500 text-white",
        secondary: "border-transparent bg-slate-700 text-slate-300",
        destructive: "border-transparent bg-red-600 text-slate-50",
        outline: "text-slate-300 border border-slate-700/80 bg-slate-800/50",
        ai: "text-cyan-900 bg-cyan-300 border border-cyan-400/50 font-bold",
    };
    return (
        <div
            ref={ref}
            className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", variants[variant], className)}
            {...props}
        />
    );
});
Badge.displayName = "Badge";

export const Slider = forwardRef(({ className, value, disabled, ...props }, ref) => (
  <input
    ref={ref}
    type="range"
    value={value}
    disabled={disabled}
    className={cn("w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50", className)}
    {...props}
  />
));
Slider.displayName = "Slider";

export const SegmentedControl = ({ label, options, value, onChange }) => (
    <div>
        <Label>{label}</Label>
        <div className="relative mt-2 flex w-full p-1 bg-slate-900/50 rounded-lg border border-slate-700/50">
            {options.map(option => {
                const Icon = option.icon;
                return (
                    <button
                        key={option.value}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "relative flex-1 rounded-md px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 flex items-center justify-center gap-2",
                            value !== option.value && "text-slate-400 hover:text-slate-200"
                        )}
                    >
                        {Icon && <Icon className="h-4 w-4" />}
                        <span className="relative z-10">{option.label}</span>
                        {value === option.value && (
                            <motion.div
                                layoutId={`segmented-control-${label}`}
                                className="absolute inset-0 bg-cyan-600/50 rounded-md"
                                transition={{ type: "spring", stiffness: 350, damping: 30 }}
                            />
                        )}
                    </button>
                )
            })}
        </div>
    </div>
);

export const Tooltip = ({ children, text, className }) => {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <div
      className={cn("relative inline-flex items-center", className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {children}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-max max-w-xs z-[100]"
          >
            <div className="bg-slate-950/90 backdrop-blur-sm text-slate-200 text-xs rounded-md px-3 py-1.5 shadow-lg border border-slate-700">
              {text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const ProgressBar = ({ progress, label, status, icon: Icon, value }) => {
    const isGenerating = typeof progress !== 'undefined'; // Check if it's a generation progress bar

    if (isGenerating) {
        return (
          <motion.div
            className="w-full mt-2"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium text-slate-400">{label}</span>
              <span className="text-sm font-medium text-slate-400">{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-slate-700/50 rounded-full h-2 overflow-hidden">
              <motion.div
                className="bg-cyan-500 h-2 rounded-full progress-bar-fill-shimmer"
                initial={{ width: '0%' }}
                animate={{ width: `${progress}%` }}
                transition={{ ease: "easeInOut", duration: 0.5 }}
              />
            </div>
          </motion.div>
        );
    }

    // AI Art Director Status Bar
    const isLoading = status === 'loading';
    const isCompleted = status === 'completed';

    const renderStatusContent = () => {
        if (isLoading) {
            return (
                <div className="flex items-center gap-1.5 text-xs text-slate-400 italic">
                     <div className="loader ease-linear rounded-full border-2 border-t-2 border-slate-400 h-3 w-3 animate-spin"></div>
                     AI đang phân tích...
                </div>
            );
        }
        if (isCompleted && value) {
             return (
                <Tooltip text={value}>
                    <div className="bg-slate-700 text-slate-200 text-xs font-semibold rounded-md px-2 py-1 truncate max-w-[150px] inline-block border border-slate-600">
                        {value}
                    </div>
                </Tooltip>
             );
        }
        // Idle or completed without value
        return (
            <div className="text-xs text-slate-500 italic">
                Chờ concept...
            </div>
        );
    };

    return (
        <div className="bg-slate-800/50 p-2 rounded-md flex items-center justify-between text-base border border-slate-700/50 min-h-[40px]">
            <div className="flex items-center gap-2 truncate">
                <Icon className="h-4 w-4 text-slate-400 flex-shrink-0" />
                <Label className="truncate">{label}</Label>
            </div>
            <AnimatePresence mode="wait">
                <motion.div
                    key={status + (value || '')}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.3 }}
                >
                    {renderStatusContent()}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export const NumberStepper = ({ min, max, value, onChange }) => {
    const handleDecrement = () => {
        if (value > min) {
            onChange(value - 1);
        }
    };
    const handleIncrement = () => {
        if (value < max) {
            onChange(value + 1);
        }
    };

    return (
        <div className="flex items-center justify-between mt-2 border border-slate-700/80 bg-slate-900/50 rounded-md p-0.5">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleDecrement} disabled={value <= min}>
                <Minus className="h-4 w-4" />
            </Button>
            <span className="font-monospace text-lg text-cyan-300 w-12 text-center">{value}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleIncrement} disabled={value >= max}>
                <Plus className="h-4 w-4" />
            </Button>
        </div>
    );
};