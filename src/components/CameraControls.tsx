// @ts-nocheck
import React from 'react';
import { motion } from 'framer-motion';
import {
    MoveVertical, RectangleHorizontal, Minus, UserCircle, ArrowUpFromLine, ArrowDownFromLine,
    CircleDot, Users, Rotate3d
} from 'lucide-react';
import { Label, Tooltip, Badge } from './ui';
import { CAMERA_ANGLES } from '../lib/constants';
import { cn } from '../lib/utils';

const iconMap = {
    "Toàn cảnh": MoveVertical,
    "Trung cảnh": RectangleHorizontal,
    "Góc ngang tầm mắt": Minus,
    "Cận cảnh": UserCircle,
    "Góc thấp": ArrowUpFromLine,
    "Góc trên cao": ArrowDownFromLine,
    "Nhìn từ trên xuống": CircleDot,
    "Nhìn qua vai": Users,
    "Góc nghiêng": Rotate3d
};

export const CameraControls = ({ value, onChange, suggestedAngles = [], angleReasons = {} }) => {
    return (
        <div className="mt-2 grid grid-cols-3 gap-2 border border-slate-700/60 bg-slate-900/40 p-2 rounded-lg">
            {CAMERA_ANGLES.map(opt => {
                const Icon = iconMap[opt.label] || Minus;
                const isActive = value === opt.value;
                const isSuggested = suggestedAngles.includes(opt.value);

                let tooltipText = opt.label;
                if (isSuggested && angleReasons[opt.value]) {
                    tooltipText = `${opt.label}: ${angleReasons[opt.value]}`;
                }

                return (
                    <Tooltip key={opt.value} text={tooltipText}>
                        <button
                            onClick={() => onChange(opt.value)}
                            className={cn(
                                "camera-control-btn",
                                // Only apply suggested styles if the item is not active
                                isSuggested && !isActive && "suggested"
                            )}
                            aria-pressed={isActive}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="camera-angle-active"
                                    className="absolute inset-0 bg-violet-500/20 border-2 border-violet-500/80 rounded-lg"
                                    style={{ borderRadius: 8 }}
                                    // A snappier spring for a more responsive feel
                                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                                />
                            )}
                             {isSuggested && (
                                <motion.div 
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="absolute top-1 right-1 z-20"
                                >
                                    <Badge variant="ai" className="h-4 px-1.5 py-0 text-[10px] tracking-tighter">AI</Badge>
                                </motion.div>
                            )}
                            <Icon className={cn(
                                "h-5 w-5 mb-1 relative z-10 transition-colors",
                                isActive ? "text-violet-300" : "text-slate-400"
                            )} />
                            <span className={cn(
                                "text-sm text-center leading-tight relative z-10 transition-colors",
                                isActive ? "text-violet-300 font-semibold" : "text-slate-400"
                            )}>
                                {opt.label}
                            </span>
                        </button>
                    </Tooltip>
                );
            })}
        </div>
    );
};