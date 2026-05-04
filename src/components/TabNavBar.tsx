// @ts-nocheck
import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { LayoutGrid, SlidersHorizontal, Wand2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { Badge } from './ui';

const tabs = [
    { id: 'staging', label: 'Dàn dựng', icon: LayoutGrid },
    { id: 'controls', label: 'Điều Khiển', icon: SlidersHorizontal },
    { id: 'library', label: 'Thư viện', icon: Wand2 },
];

const TabNavBarInternal = ({ activeTab, onTabChange, imageCount = 0, videoCount = 0, isGenerating = false }) => {
    return (
        <nav className="tab-nav-bar">
            <div className="tab-nav-inner">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const showBadge = tab.id === 'library' && (imageCount > 0 || videoCount > 0);

                    return (
                        <button
                            key={tab.id}
                            onClick={() => onTabChange(tab.id)}
                            className={cn(
                                "tab-nav-item",
                                isActive && "tab-nav-item-active"
                            )}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="tab-active-bg"
                                    className="tab-nav-active-bg"
                                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                />
                            )}
                            <div className="relative z-10 flex flex-col items-center gap-1">
                                <div className="relative">
                                    <Icon className={cn(
                                        "h-5 w-5 transition-colors",
                                        isActive ? "text-cyan-400" : "text-slate-500"
                                    )} />
                                    {showBadge && (
                                        <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cyan-500 text-[10px] font-bold text-white px-1">
                                            {imageCount + videoCount}
                                        </span>
                                    )}
                                    {isGenerating && tab.id === 'controls' && (
                                        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
                                        </span>
                                    )}
                                </div>
                                <span className={cn(
                                    "text-xs font-semibold transition-colors",
                                    isActive ? "text-cyan-300" : "text-slate-500"
                                )}>
                                    {tab.label}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};

export const TabNavBar = memo(TabNavBarInternal);
