
// @ts-nocheck
import React, { memo } from 'react';
import { Button, Tooltip, Badge } from './ui';
import { Globe, Users, Settings, Phone, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HeaderInternal = ({ onOpenSettings }) => {
    const { user, logout, isGuest } = useAuth();
    
    // Determine display name and status based on auth state
    const displayName = user ? (user.displayName || 'Nhà thiết kế') : 'Khách tham quan';
    const displayStatus = user ? 'Pro Member' : 'Guest Mode';

    return (
        <div className="sticky top-0 z-20 bg-slate-950/90 backdrop-blur-xl header-gradient-border shadow-lg shadow-black/25 px-4 lg:px-6 py-4 flex-shrink-0">
            <div className="flex items-center justify-between gap-4">
                {/* Left Side Content */}
                <div className="text-left flex-shrink-0">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl tracking-tighter main-header">
                        AI Fashion Studio 
                    </h1>
                    <p className="hidden md:block mt-1 text-sm font-medium text-gradient-ai">
                        Trợ lý Thiết kế Thời trang Cá nhân, được vận hành bởi AI.
                    </p>
                    <div className="hidden md:flex mt-1 items-center gap-2 text-base sm:text-lg">
                        <Phone className="h-4 w-4" style={{ color: 'var(--color-accent-primary)' }} />
                        <span className="main-header text-base">Hotline/Zalo : 0566 260 837</span>
                    </div>
                </div>

                {/* Right Side Buttons */}
                <div className="flex items-center gap-3 flex-shrink-0">
                    <a href="https://winagency.vn/" target="_blank" rel="noopener noreferrer" className="hidden xl:inline-flex">
                        <Button variant="outline" className="gap-2">
                            <Globe className="h-4 w-4" />
                            Website
                        </Button>
                    </a>
                    <a href="https://zalo.me/g/pbuqzl809" target="_blank" rel="noopener noreferrer" className="hidden xl:inline-flex">
                        <Button variant="secondary" className="gap-2">
                            <Users className="h-4 w-4" />
                            Cộng Đồng
                        </Button>
                    </a>
                    
                    {/* User Profile Section (Visible for both User and Guest) */}
                    {(user || isGuest) && (
                        <div className="flex items-center gap-2 pl-2 border-l border-slate-700/50">
                            <div className="hidden sm:flex flex-col items-end mr-1">
                                <span className="text-sm font-bold text-slate-200 leading-none">{displayName}</span>
                                <span className={user ? "text-xs text-cyan-400 font-medium" : "text-xs text-slate-500 font-medium"}>{displayStatus}</span>
                            </div>
                            <Tooltip text={displayName}>
                                <div className="h-9 w-9 rounded-full ring-2 ring-cyan-500/50 overflow-hidden bg-slate-800">
                                    {user?.photoURL ? (
                                        <img src={user.photoURL} alt="User" className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="h-full w-full flex items-center justify-center">
                                            <User className="h-5 w-5 text-slate-400" />
                                        </div>
                                    )}
                                </div>
                            </Tooltip>
                        </div>
                    )}

                    <Tooltip text="Cài đặt & Quản lý API">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onOpenSettings}
                            className="text-slate-400 hover:text-white"
                        >
                            <Settings className="h-5 w-5" />
                        </Button>
                    </Tooltip>

                    {(user || isGuest) && (
                        <Tooltip text={user ? "Đăng xuất" : "Thoát chế độ khách"}>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={logout}
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            >
                                <LogOut className="h-5 w-5" />
                            </Button>
                        </Tooltip>
                    )}
                </div>
            </div>
        </div>
    );
};

export const Header = memo(HeaderInternal);
