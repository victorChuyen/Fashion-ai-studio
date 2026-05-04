
// @ts-nocheck
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Settings, Save, AlertTriangle, User } from 'lucide-react';
import { Button, Textarea, Card, CardContent, Label } from './ui';
import { useAuth } from '../context/AuthContext';
import { saveFirebaseConfig } from '../firebaseConfig';

const FirebaseConfigForm = ({ onCancel }) => {
    const [configJson, setConfigJson] = useState('');
    const [error, setError] = useState('');

    const handleSave = () => {
        try {
            // Basic cleanup to handle if user pastes "const firebaseConfig = { ... }"
            let jsonString = configJson.trim();
            if (jsonString.includes('=')) {
                jsonString = jsonString.split('=')[1].trim();
            }
            if (jsonString.endsWith(';')) {
                jsonString = jsonString.slice(0, -1);
            }
            
            const config = JSON.parse(jsonString);
            if (!config.apiKey || !config.authDomain) {
                throw new Error("Cấu hình thiếu apiKey hoặc authDomain.");
            }
            
            saveFirebaseConfig(config);
        } catch (e) {
            setError("Định dạng JSON không hợp lệ. Hãy đảm bảo bạn copy đúng object từ Firebase Console.");
        }
    };

    return (
        <div className="w-full text-left space-y-4">
            <div className="bg-slate-800/50 p-3 rounded-lg border border-slate-700 text-sm text-slate-300">
                <p className="mb-2 font-semibold text-cyan-400">Hướng dẫn:</p>
                <ol className="list-decimal list-inside space-y-1">
                    <li>Vào <a href="https://console.firebase.google.com/" target="_blank" className="underline hover:text-white">Firebase Console</a>.</li>
                    <li>Chọn Project settings &rarr; General &rarr; Your apps.</li>
                    <li>Copy đoạn <code>firebaseConfig</code> object.</li>
                </ol>
            </div>
            
            <div>
                <Label>Dán cấu hình Firebase (JSON)</Label>
                <Textarea 
                    rows={8}
                    className="font-monospace text-xs mt-2"
                    placeholder={`{
  "apiKey": "...",
  "authDomain": "...",
  "projectId": "...",
  "storageBucket": "...",
  "messagingSenderId": "...",
  "appId": "..."
}`}
                    value={configJson}
                    onChange={(e) => setConfigJson(e.target.value)}
                />
            </div>
            
            {error && (
                <div className="flex items-center gap-2 text-red-400 text-sm bg-red-400/10 p-2 rounded-md">
                    <AlertTriangle className="h-4 w-4" />
                    {error}
                </div>
            )}

            <div className="flex gap-2 justify-end">
                <Button variant="ghost" onClick={onCancel}>Hủy</Button>
                <Button onClick={handleSave} variant="ai">
                    <Save className="h-4 w-4 mr-2" /> Lưu & Khởi động lại
                </Button>
            </div>
        </div>
    );
};

export const LoginScreen = () => {
    const { loginWithGoogle, loginAsGuest, isConfigured, configError } = useAuth();
    const [showConfig, setShowConfig] = useState(!isConfigured);

    return (
        <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden">
             {/* Background Effects matching main app */}
            <div className="aurora-background"></div>
            <div className="tech-grid-background"></div>

            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative z-10 max-w-md w-full mx-4"
            >
                <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 p-8 rounded-3xl shadow-2xl shadow-cyan-500/10 text-center">
                    
                    {/* Logo / Icon */}
                    <div className="mb-6 flex justify-center">
                        <div className="relative">
                            <div className="absolute inset-0 bg-cyan-500 blur-xl opacity-40 animate-pulse"></div>
                            <div className="bg-slate-950 p-4 rounded-2xl border border-cyan-500/30 relative">
                                <Sparkles className="h-10 w-10 text-cyan-400" />
                            </div>
                        </div>
                    </div>

                    <h1 className="text-4xl font-display font-bold text-white mb-2 tracking-tight">
                        AI Fashion Studio
                    </h1>
                    
                    <AnimatePresence mode="wait">
                        {showConfig ? (
                            <motion.div
                                key="config"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                            >
                                <h2 className="text-xl font-semibold text-slate-200 mb-4">Kết nối Firebase</h2>
                                <FirebaseConfigForm onCancel={() => setShowConfig(false)} />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="login"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                            >
                                <p className="text-slate-400 mb-8 text-lg">
                                    Sáng tạo thời trang không giới hạn cùng trợ lý AI của bạn.
                                </p>

                                {configError && (
                                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-300">
                                        Lỗi cấu hình: {configError.message}
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <Button 
                                        onClick={loginWithGoogle}
                                        disabled={!isConfigured}
                                        className="w-full h-14 text-lg font-semibold bg-white text-slate-900 hover:bg-slate-200 shadow-lg shadow-white/10 transition-all duration-300 group"
                                    >
                                        <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-6 w-6 mr-3" />
                                        Tiếp tục với Google
                                        <ArrowRight className="h-5 w-5 ml-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                                    </Button>

                                    <div className="relative flex py-2 items-center">
                                        <div className="flex-grow border-t border-slate-700"></div>
                                        <span className="flex-shrink-0 mx-4 text-slate-500 text-xs">HOẶC</span>
                                        <div className="flex-grow border-t border-slate-700"></div>
                                    </div>

                                    <Button 
                                        variant="outline"
                                        onClick={loginAsGuest}
                                        className="w-full h-12 text-slate-300 border-slate-600 hover:bg-slate-800"
                                    >
                                        <User className="h-5 w-5 mr-2" />
                                        Dùng thử không cần đăng nhập
                                    </Button>
                                    
                                    {!isConfigured && (
                                        <div className="mt-4 p-2 bg-yellow-500/10 rounded border border-yellow-500/20 text-yellow-200 text-sm">
                                            Ứng dụng chưa được kết nối với Firebase.
                                        </div>
                                    )}

                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        className="mt-2 text-slate-500 hover:text-cyan-400"
                                        onClick={() => setShowConfig(true)}
                                    >
                                        <Settings className="h-4 w-4 mr-1" />
                                        {isConfigured ? "Cập nhật cấu hình Firebase" : "Thiết lập Firebase ngay"}
                                    </Button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="mt-8 text-center">
                    <p className="text-slate-500 text-sm">Powered by WinAgency AI Core</p>
                </div>
            </motion.div>
        </div>
    );
};
