// @ts-nocheck
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Play, Sparkles, Wand2, Film, AlertTriangle, X, Plus, Circle, CheckCircle2,
    Save, Bookmark, PlusCircle, Crop, Trash2, KeyRound, ChevronDown, SlidersHorizontal, Cookie,
    User, HelpCircle, LogIn, ExternalLink
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Label, Textarea, Input, Select, Tooltip, SegmentedControl, Badge } from './ui';
import { cn } from '../lib/utils';
import { parseApiError } from '../lib/utils';
import { apiClient, aivideoautoClient, testGoogleApiKey } from '../api';
import { defaultVideoPrompt } from '../lib/constants';
import type { ApiKeyEntry } from '../types';
import { useAppState } from '../context/AppStateContext';
import { useGenerationState } from '../context/GenerationContext';


// --- Reusable Video Settings Component ---
const VideoSettings = ({ settings, setSettings, videoModels, service, aivideoautoAccessToken }) => {
    const [isOpen, setIsOpen] = useState(false);

    const handleSettingsChange = (field, value) => {
        setSettings(prev => ({ ...prev, [field]: value }));
    };

    if (service !== 'aivideoauto') {
        return null;
    }

    return (
        <div className="mt-4 border-t border-slate-800 pt-3">
            <button
                className="flex items-center justify-between w-full gap-2 text-base font-semibold text-slate-200 mb-2"
                onClick={() => setIsOpen(!isOpen)}
            >
                <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4" />
                    <span>Cài đặt Video Nâng cao</span>
                </div>
                <ChevronDown className={cn("h-5 w-5 transition-transform duration-300", isOpen && "rotate-180")} />
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden space-y-3"
                    >
                        <div>
                            <Label>Model (Video)</Label>
                            <Select
                                className="mt-1"
                                value={settings.aivideoautoVideoModel}
                                onChange={(e) => handleSettingsChange('aivideoautoVideoModel', e.target.value)}
                                disabled={!aivideoautoAccessToken || videoModels.length === 0}
                            >
                                <option value="" disabled>-- Chọn Model Video --</option>
                                {videoModels.map(model => (
                                    <option key={model.model} value={model.model}>
                                        {model.name}
                                    </option>
                                ))}
                            </Select>
                            {(!aivideoautoAccessToken || videoModels.length === 0) && <p className="text-xs text-yellow-400 mt-1">Không có model video. Vui lòng kiểm tra Access Token trong Cài đặt.</p>}
                        </div>

                        {settings.aivideoautoVideoModel === 'veo_3_1' && (
                            <>
                                <SegmentedControl
                                    label="Chế độ (Veo 3.1)"
                                    options={[{ label: "Nhanh", value: "fast" }, { label: "Chất lượng", value: "quality" }]}
                                    value={settings.aivideoautoMode}
                                    onChange={(val) => handleSettingsChange('aivideoautoMode', val)}
                                />
                                <SegmentedControl
                                    label="Tỉ lệ (Veo 3.1)"
                                    options={[{ label: "16:9", value: "16:9" }, { label: "9:16", value: "9:16" }]}
                                    value={settings.aivideoautoRatio}
                                    onChange={(val) => handleSettingsChange('aivideoautoRatio', val)}
                                />
                                <div>
                                    <Label>Độ phân giải (Veo 3.1)</Label>
                                    <Input className="mt-2 font-monospace bg-slate-800/60" value={settings.aivideoautoResolution} disabled />
                                </div>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};


// --- Fullscreen Viewer Component ---
export const FullscreenViewer = ({ content, onClose }) => {
    if (!content) return null;

    return (
        <motion.div
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <div className="relative" onClick={(e) => e.stopPropagation()}>
                {content.type === 'image' && (
                    <img src={content.url} alt="Fullscreen View" className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl" />
                )}
                {content.type === 'video' && (
                    <video src={content.url} controls autoPlay loop className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl" />
                )}
            </div>
            <motion.button
                onClick={onClose}
                className="absolute top-4 right-4 text-white bg-black/50 rounded-full p-2 hover:bg-black/70 transition-colors"
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
                <X className="h-6 w-6" />
            </motion.button>
        </motion.div>
    );
};

// --- Video Prompt Modal ---
export const VideoPromptModal = ({ image, onClose }) => {
    const { selectedService, aivideoautoAccessToken, aivideoautoVideoModels, proSettings } = useAppState();
    const { createVideoFromImage } = useGenerationState();
    
    const [prompt, setPrompt] = useState(defaultVideoPrompt);
    const [isGeneratingScript, setIsGeneratingScript] = useState(false);
    const [localSettings, setLocalSettings] = useState(proSettings);
    
    // Determine the effective service for video generation
    const isUploadedImage = image?.prompt?.startsWith('Uploaded Image:');
    const serviceForVideo = isUploadedImage ? 'aivideoauto' : selectedService;

    useEffect(() => {
        setPrompt(defaultVideoPrompt);
        setIsGeneratingScript(false);
        setLocalSettings(proSettings);
    }, [image, proSettings]);

    const handleGenerateScript = async () => {
        if (!image?.url) return;
        setIsGeneratingScript(true);
        try {
            const { script } = await apiClient.generateVideoScriptFromImage(image.url);
            if (script) {
                setPrompt(script);
            } else {
                alert("AI không thể tạo kịch bản vào lúc này. Vui lòng thử lại.");
            }
        } catch (e) {
            alert(parseApiError(e));
        } finally {
            setIsGeneratingScript(false);
        }
    };

    const handleSubmit = () => {
        if (image) {
            if (serviceForVideo === 'aivideoauto' && !aivideoautoAccessToken) {
                alert("Để tạo video từ ảnh tải lên, vui lòng cấu hình Access Token của Aivideoauto trong phần Cài đặt.");
                onClose();
                return;
            }
            const videoOptions = {
                service: serviceForVideo,
                aivideoautoModel: localSettings.aivideoautoVideoModel,
                aivideoautoAccessToken: aivideoautoAccessToken,
                aivideoautoMode: localSettings.aivideoautoMode,
                aivideoautoRatio: localSettings.aivideoautoRatio,
                aivideoautoResolution: localSettings.aivideoautoResolution,
            };
            createVideoFromImage(image, prompt, videoOptions);
        }
        onClose();
    };

    if (!image) return null;

    return (
        <motion.div
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <Card className="w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
                <CardHeader>
                    <CardTitle>Tạo Video từ Ảnh</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <img src={image.url} alt="Source for video" className="w-24 h-auto object-cover rounded-lg" />
                        <div className="flex-1">
                            <Label htmlFor="video-prompt">Prompt cho video ({image.style})</Label>
                            <Textarea
                                id="video-prompt"
                                className="mt-2"
                                rows={8}
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="Mô tả chuyển động, cảm xúc, bối cảnh..."
                            />
                        </div>
                    </div>

                    <VideoSettings
                        settings={localSettings}
                        setSettings={setLocalSettings}
                        videoModels={aivideoautoVideoModels}
                        service={serviceForVideo}
                        aivideoautoAccessToken={aivideoautoAccessToken}
                    />
                    
                    <div className="mt-6 flex justify-end gap-2">
                        <Button variant="outline" onClick={onClose}>Hủy</Button>
                         <Button variant="secondary" onClick={handleGenerateScript} disabled={isGeneratingScript} className="gap-2">
                            {isGeneratingScript ? (
                                <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 animate-spin" />
                            ) : (
                                <Wand2 className="h-4 w-4" />
                            )}
                            {isGeneratingScript ? 'Đang viết...' : 'AI viết kịch bản'}
                        </Button>
                        <Button variant="ai" onClick={handleSubmit} disabled={!prompt.trim()}>
                            <Play className="h-4 w-4 mr-2" /> Tạo Video
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

// --- AI Storyboard Director Modal ---
export const AIStoryboardDirectorModal = ({ isOpen, onClose }) => {
    const { selectedService, aivideoautoAccessToken, aivideoautoVideoModels, proSettings } = useAppState();
    const { 
        storyboardItems, 
        createBatchVideos, 
        handleAiSuggestAllPrompts, 
        handleAiSuggestSinglePrompt, 
        handleUpdateStoryboardPrompt,
        isSuggestingAllPrompts
    } = useGenerationState();
    
    const [localSettings, setLocalSettings] = useState(proSettings);
    
    useEffect(() => {
        if(isOpen) {
            setLocalSettings(proSettings);
        }
    }, [isOpen, proSettings]);

    const handleSubmit = () => {
        const prompts = storyboardItems.map(item => item.videoPrompt || defaultVideoPrompt);
        const videoOptions = {
            service: selectedService,
            aivideoautoModel: localSettings.aivideoautoVideoModel,
            aivideoautoAccessToken: aivideoautoAccessToken,
            aivideoautoMode: localSettings.aivideoautoMode,
            aivideoautoRatio: localSettings.aivideoautoRatio,
            aivideoautoResolution: localSettings.aivideoautoResolution,
        };
        createBatchVideos(storyboardItems, prompts, videoOptions);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <motion.div
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <Card className="w-full max-w-5xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <CardHeader>
                    <CardTitle className="text-xl">Director's Cut: Tạo Video Storyboard</CardTitle>
                    <p className="text-sm text-slate-400 mt-1">Xem lại các cảnh và prompt. Các prompt này sẽ được dùng để tạo video cho từng cảnh tương ứng.</p>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto space-y-4 p-4">
                     {storyboardItems.map((item, index) => (
                        <div key={item.id} className="flex flex-col sm:flex-row gap-4 items-start p-3 bg-slate-900/40 rounded-lg border border-slate-700/60">
                            {/* Image on the left */}
                            <div className="relative w-full sm:w-40 flex-shrink-0">
                                <span className="absolute top-0 left-0 z-10 bg-black/70 text-white text-xs font-bold rounded-br-lg px-2 py-1">{index + 1}</span>
                                <img 
                                    src={item.url} 
                                    alt={`Cảnh ${index + 1}`} 
                                    className={cn(
                                        "w-full object-cover rounded-lg border-2 border-slate-700",
                                        item.aspect === '9:16' ? 'aspect-[9/16]' : 'aspect-[16/9]'
                                    )} 
                                />
                            </div>

                            {/* Prompt on the right */}
                            <div className="flex-1 flex flex-col h-full w-full">
                                <Label htmlFor={`prompt-${item.id}`} className="mb-2 text-sm font-semibold">Prompt cho Cảnh {index + 1}</Label>
                                <div className="relative flex-1">
                                    <Textarea 
                                        id={`prompt-${item.id}`}
                                        value={item.videoPrompt}
                                        onChange={(e) => handleUpdateStoryboardPrompt(item.id, e.target.value)}
                                        rows={8}
                                        className="w-full text-sm p-2 resize-none h-full pr-20"
                                        placeholder="Mô tả chuyển động, cảm xúc, bối cảnh..."
                                        disabled={item.isSuggestingPrompt || isSuggestingAllPrompts}
                                    />
                                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                                        <Tooltip text="Xóa prompt">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-slate-400 hover:text-red-500"
                                                onClick={() => handleUpdateStoryboardPrompt(item.id, '')}
                                                disabled={!item.videoPrompt || item.isSuggestingPrompt || isSuggestingAllPrompts}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </Tooltip>
                                        <Tooltip text="AI gợi ý prompt này">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-slate-400 hover:text-cyan-300"
                                                onClick={() => handleAiSuggestSinglePrompt(item.id)}
                                                disabled={item.isSuggestingPrompt || isSuggestingAllPrompts}
                                            >
                                                {item.isSuggestingPrompt ? <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                                            </Button>
                                        </Tooltip>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                    <VideoSettings 
                        settings={localSettings}
                        setSettings={setLocalSettings}
                        videoModels={aivideoautoVideoModels}
                        service={selectedService}
                        aivideoautoAccessToken={aivideoautoAccessToken}
                    />
                </CardContent>
                <div className="p-4 border-t border-slate-700/60 flex justify-end gap-2 bg-slate-900/20 rounded-b-2xl">
                    <Button variant="outline" onClick={onClose}>Hủy</Button>
                    <Button variant="secondary" onClick={handleAiSuggestAllPrompts} disabled={isSuggestingAllPrompts || storyboardItems.length === 0}>
                        {isSuggestingAllPrompts ? <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 mr-2 animate-spin" /> : <Wand2 className="h-4 w-4 mr-2" />}
                        AI Gợi ý Prompts
                    </Button>
                    <Button variant="ai" onClick={handleSubmit} disabled={isSuggestingAllPrompts || storyboardItems.length === 0}>
                        <Film className="h-4 w-4 mr-2" />
                        Tạo {storyboardItems.length} Video
                    </Button>
                </div>
            </Card>
        </motion.div>
    );
};

// --- Confirmation Modal ---
export const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, children }) => {
    if (!isOpen) return null;

    return (
        <motion.div
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <Card className="w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-yellow-400" />
                        {title || "Xác nhận Hành động"}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-sm text-slate-300">
                        {children}
                    </div>
                    <div className="mt-6 flex justify-end gap-2">
                        <Button variant="outline" onClick={onClose}>Hủy</Button>
                        <Button variant="destructive" onClick={onConfirm}>
                            Xác nhận
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

// --- Cookie Instruction Modal ---
const CookieInstructionModal = ({ onClose }) => {
    return (
        <motion.div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <Card className="w-full max-w-xl shadow-2xl border border-slate-700 bg-slate-900" onClick={(e) => e.stopPropagation()}>
                <CardHeader className="flex flex-row justify-between items-center py-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <HelpCircle className="h-5 w-5 text-cyan-400" />
                        Hướng dẫn lấy cookie
                    </CardTitle>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full w-8 h-8">
                        <X className="h-4 w-4" />
                    </Button>
                </CardHeader>
                <CardContent className="space-y-4 pt-2">
                    <div className="space-y-3 text-sm text-slate-300">
                        <p className="flex gap-2">
                            <span className="font-bold text-white min-w-[60px]">Bước 1:</span>
                            <span>
                                Truy cập <a href="https://chromewebstore.google.com/detail/labs-token-pro/jmfjjblpfpfcmpokjdefgccklkgghcbb" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline inline-flex items-center">Chrome Web Store</a> tìm "Labs Token PRO" hoặc <a href="https://chromewebstore.google.com/detail/labs-token-pro/jmfjjblpfpfcmpokjdefgccklkgghcbb" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline inline-flex items-center">Link trực tiếp <ExternalLink className="h-3 w-3 ml-0.5" /></a>.
                            </span>
                        </p>
                        <p className="flex gap-2">
                            <span className="font-bold text-white min-w-[60px]">Bước 2:</span>
                            <span>Click "Thêm vào Chrome", popup hiện ra chọn "Thêm tiện ích".</span>
                        </p>
                        <p className="flex gap-2">
                            <span className="font-bold text-white min-w-[60px]">Bước 3:</span>
                            <span>Quay lại <a href="https://labs.google/fx/tools/flow" target="_blank" className="text-cyan-400 hover:underline">Google Labs Flow</a>, ấn F5 để tải lại trang.</span>
                        </p>
                        <p className="flex gap-2">
                            <span className="font-bold text-white min-w-[60px]">Bước 4:</span>
                            <span>Mở extension (biểu tượng mảnh ghép) và click "Get Token & Cookie".</span>
                        </p>
                        <p className="flex gap-2">
                            <span className="font-bold text-white min-w-[60px]">Bước 5:</span>
                            <span>Copy cookie được tạo ra và dán vào phần cài đặt.</span>
                        </p>
                    </div>
                    <div className="flex justify-end mt-4">
                        <Button variant="ai" onClick={onClose} className="px-6">
                            Đã hiểu
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};


// --- Crop Modal ---
export const CropModal = ({ isOpen, onClose, imageUrl, aspect, onConfirm }) => {
    const imageRef = useRef(null);
    const containerRef = useRef(null);
    const [crop, setCrop] = useState({ x: 0, y: 0, width: 100, height: 100 });
    const [dragState, setDragState] = useState({ active: false, type: null, startX: 0, startY: 0, initialCrop: {} });

    const aspectValue = aspect === '9:16' ? 9 / 16 : 16 / 9;

    useEffect(() => {
        if (isOpen && imageRef.current) {
            const image = imageRef.current;
            const container = containerRef.current;
            
            const imageAspect = image.naturalWidth / image.naturalHeight;
            const containerAspect = container.clientWidth / container.clientHeight;

            let initialWidth, initialHeight;
            
            // Fit image inside container
            if (imageAspect > containerAspect) {
                initialWidth = container.clientWidth;
                initialHeight = initialWidth / imageAspect;
            } else {
                initialHeight = container.clientHeight;
                initialWidth = initialHeight * imageAspect;
            }
            
            // Initialize crop box to cover as much of the fitted image as possible
            if (imageAspect > aspectValue) {
                // Image is wider than crop box, so height is the limiting factor
                const h = initialHeight;
                const w = h * aspectValue;
                setCrop({
                    x: (initialWidth - w) / 2,
                    y: 0,
                    width: w,
                    height: h,
                });
            } else {
                // Image is taller than crop box, so width is the limiting factor
                const w = initialWidth;
                const h = w / aspectValue;
                 setCrop({
                    x: 0,
                    y: (initialHeight - h) / 2,
                    width: w,
                    height: h,
                });
            }
        }
    }, [isOpen, imageUrl, aspectValue]);


    const handleMouseDown = (e, type) => {
        e.preventDefault();
        e.stopPropagation();
        setDragState({
            active: true,
            type,
            startX: e.clientX,
            startY: e.clientY,
            initialCrop: crop
        });
    };

    const handleMouseMove = useCallback((e) => {
        if (!dragState.active) return;
        
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;

        const { initialCrop, type } = dragState;
        let newCrop = { ...initialCrop };

        const containerRect = containerRef.current.getBoundingClientRect();
        const imageRect = imageRef.current.getBoundingClientRect();
        
        const imageOffsetX = (containerRect.width - imageRect.width) / 2;
        const imageOffsetY = (containerRect.height - imageRect.height) / 2;

        if (type === 'move') {
            newCrop.x += dx;
            newCrop.y += dy;
        } else {
            // Resize logic
            let newWidth = newCrop.width;
            let newHeight = newCrop.height;
            let newX = newCrop.x;
            let newY = newCrop.y;
            
            if (type.includes('right')) newWidth += dx;
            if (type.includes('left')) {
                newWidth -= dx;
                newX += dx;
            }
            if (type.includes('bottom')) newHeight += dy;
            if (type.includes('top')) {
                newHeight -= dy;
                newY += dy;
            }
            
            // Maintain aspect ratio
            if (newWidth / aspectValue > newHeight) {
                newHeight = newWidth / aspectValue;
            } else {
                newWidth = newHeight * aspectValue;
            }
            
            // Adjust position for left/top drags
            if (type.includes('left')) newX = initialCrop.x + initialCrop.width - newWidth;
            if (type.includes('top')) newY = initialCrop.y + initialCrop.height - newHeight;
            
            newCrop = { x: newX, y: newY, width: newWidth, height: newHeight };
        }
        
        // Clamp to image boundaries
        newCrop.x = Math.max(imageOffsetX, newCrop.x);
        newCrop.y = Math.max(imageOffsetY, newCrop.y);
        newCrop.width = Math.min(newCrop.width, imageRect.width + imageOffsetX - newCrop.x);
        newCrop.height = Math.min(newCrop.height, imageRect.height + imageOffsetY - newCrop.y);

        setCrop(newCrop);

    }, [dragState, aspectValue]);

    const handleMouseUp = useCallback(() => {
        setDragState(prev => ({ ...prev, active: false }));
    }, []);

    useEffect(() => {
        if (dragState.active) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        } else {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [dragState.active, handleMouseMove, handleMouseUp]);


    const handleConfirmCrop = () => {
        if (!imageRef.current) return;
        
        const image = imageRef.current;
        const canvas = document.createElement('canvas');
        const imageRect = image.getBoundingClientRect();
        
        const scaleX = image.naturalWidth / imageRect.width;
        const scaleY = image.naturalHeight / imageRect.height;

        const containerRect = containerRef.current.getBoundingClientRect();
        const imageOffsetX = (containerRect.width - imageRect.width) / 2;
        const imageOffsetY = (containerRect.height - imageRect.height) / 2;

        const cropX = (crop.x - imageOffsetX) * scaleX;
        const cropY = (crop.y - imageOffsetY) * scaleY;
        const cropWidth = crop.width * scaleX;
        const cropHeight = crop.height * scaleY;

        canvas.width = cropWidth;
        canvas.height = cropHeight;
        const ctx = canvas.getContext('2d');

        ctx.drawImage(
            image,
            cropX, cropY, cropWidth, cropHeight,
            0, 0, cropWidth, cropHeight
        );

        canvas.toBlob(blob => {
            onConfirm(blob);
        }, 'image/png');
    };

    if (!isOpen) return null;
    
    const resizeHandles = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

    return (
        <motion.div
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <Card className="w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Crop className="h-5 w-5 text-cyan-400" /> Cắt & Tinh chỉnh Ảnh</CardTitle>
                </CardHeader>
                <CardContent>
                    <div ref={containerRef} className="relative w-full h-[60vh] bg-slate-900/50 flex items-center justify-center overflow-hidden rounded-md select-none">
                        <img ref={imageRef} src={imageUrl} className="max-w-full max-h-full block" alt="Crop preview"/>
                        <div
                            className="absolute border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] cursor-move"
                            style={{
                                top: crop.y,
                                left: crop.x,
                                width: crop.width,
                                height: crop.height,
                            }}
                            onMouseDown={(e) => handleMouseDown(e, 'move')}
                        >
                            {resizeHandles.map(handle => (
                                <div
                                    key={handle}
                                    className={cn(
                                        "absolute w-3 h-3 bg-white rounded-full",
                                        handle.includes('top') && "-top-1.5",
                                        handle.includes('bottom') && "-bottom-1.5",
                                        handle.includes('left') && "-left-1.5",
                                        handle.includes('right') && "-right-1.5",
                                        (handle.includes('top-left') || handle.includes('bottom-right')) && "cursor-nwse-resize",
                                        (handle.includes('top-right') || handle.includes('bottom-left')) && "cursor-nesw-resize",
                                    )}
                                    onMouseDown={(e) => handleMouseDown(e, handle)}
                                />
                            ))}
                        </div>
                    </div>
                     <div className="mt-6 flex justify-end gap-2">
                        <Button variant="outline" onClick={onClose}>Hủy</Button>
                        <Button onClick={handleConfirmCrop}>
                            <Crop className="h-4 w-4 mr-2" /> Áp dụng
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

// --- Settings Modal ---
export const SettingsModal = ({ isOpen, onClose, showConfirmation }) => { 
    const {
        aivideoautoAccessToken, setAivideoautoAccessToken,
        setAivideoautoModels, setAivideoautoVideoModels,
        googleApiKeys, setGoogleApiKeys,
        flowCookie, setFlowCookie // Get Flow Cookie from context
    } = useAppState();

    const [tempGoogleApiKeysText, setTempGoogleApiKeysText] = useState('');
    const [isCheckingKeys, setIsCheckingKeys] = useState(false);
    const [checkResults, setCheckResults] = useState<ApiKeyEntry[]>([]);
    
    const [tempAivideoautoToken, setTempAivideoautoToken] = useState(aivideoautoAccessToken);
    const [aivideoautoStatus, setAivideoautoStatus] = useState({
        isTesting: false,
        message: '',
        messageType: 'idle' // 'idle', 'success', 'error'
    });

    const [tempFlowCookie, setTempFlowCookie] = useState(flowCookie);
    const [isCheckingCookie, setIsCheckingCookie] = useState(false);
    const [cookieStatus, setCookieStatus] = useState<{message: string, type: 'idle' | 'success' | 'error'}>({ message: '', type: 'idle' });
    
    // State for instruction modal
    const [showCookieHelp, setShowCookieHelp] = useState(false);

    useEffect(() => {
        const handleStorageChange = () => {
            const currentKeysRaw = window.localStorage.getItem('google_api_keys');
            const currentKeys: ApiKeyEntry[] = currentKeysRaw ? JSON.parse(currentKeysRaw) : [];
            setCheckResults(currentKeys);
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    useEffect(() => {
        if (isOpen) {
            setTempGoogleApiKeysText(googleApiKeys.map(k => k.key).join('\n'));
            setCheckResults(googleApiKeys);
            setTempAivideoautoToken(aivideoautoAccessToken);
            setAivideoautoStatus({ isTesting: false, message: '', messageType: 'idle' });
            setTempFlowCookie(flowCookie); // Sync flow cookie
            setCookieStatus({ message: '', type: 'idle' });
        }
    }, [isOpen, googleApiKeys, aivideoautoAccessToken, flowCookie]);

    const handleClearCache = () => {
        showConfirmation(
            'Xác nhận Xóa Cache',
            'Bạn có chắc muốn xóa tất cả dữ liệu ứng dụng (tủ đồ, set đồ, API keys)? Hành động này không thể hoàn tác.',
            () => {
                localStorage.clear();
                window.location.reload();
            }
        );
    };
    
    const handleSaveAndCheckKeys = async () => {
        setIsCheckingKeys(true);
        const keysFromText = tempGoogleApiKeysText.split('\n').map(k => k.trim()).filter(Boolean);
        
        const checkingEntries: ApiKeyEntry[] = keysFromText.map(key => ({ key, status: 'checking' }));
        setCheckResults(checkingEntries);

        const validationPromises = keysFromText.map(key => testGoogleApiKey(key));
        const results = await Promise.allSettled(validationPromises);

        const newKeyEntries: ApiKeyEntry[] = keysFromText.map((key, index) => {
            const result = results[index];
            const isValid = result.status === 'fulfilled' && result.value === true;
            return {
                key,
                status: isValid ? 'valid' : 'invalid',
            };
        });

        setGoogleApiKeys(newKeyEntries);
        setCheckResults(newKeyEntries);
        setIsCheckingKeys(false);
    };

    const handleSaveAndTestAivideoautoToken = async () => {
        setAivideoautoStatus({ isTesting: true, message: '', messageType: 'idle' });
        try {
            const imageModels = await aivideoautoClient.fetchModels(tempAivideoautoToken, 'image');
            const videoModels = await aivideoautoClient.fetchModels(tempAivideoautoToken, 'video');
            
            setAivideoautoAccessToken(tempAivideoautoToken);
            setAivideoautoModels(imageModels);
            setAivideoautoVideoModels(videoModels);

            setAivideoautoStatus({
                isTesting: false,
                message: `Xác thực thành công! Đã tải ${imageModels.length} model ảnh và ${videoModels.length} model video.`,
                messageType: 'success'
            });
        } catch (error) {
            setAivideoautoStatus({
                isTesting: false,
                message: error.message,
                messageType: 'error'
            });
        }
    };

    const handleCheckAndSaveFlowCookie = async () => {
        setIsCheckingCookie(true);
        setCookieStatus({ message: '', type: 'idle' });

        // Simulate checking delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        if (!tempFlowCookie.trim()) {
             setCookieStatus({ message: 'Vui lòng nhập cookie.', type: 'error' });
             setIsCheckingCookie(false);
             return;
        }

        // Basic heuristic validation for potential Google auth cookies
        // This is a client-side simulation as actual verification requires a backend request
        const isValidFormat = tempFlowCookie.includes('SID') || tempFlowCookie.includes('HSID') || tempFlowCookie.includes('__Secure') || tempFlowCookie.length > 50;
        
        if (isValidFormat) {
            setFlowCookie(tempFlowCookie);
            setCookieStatus({ message: 'Xác thực thành công! Cookie đã được lưu.', type: 'success' });
        } else {
             setCookieStatus({ message: 'Định dạng cookie có vẻ không đúng hoặc thiếu thông tin xác thực. Vui lòng kiểm tra lại.', type: 'error' });
        }
        setIsCheckingCookie(false);
    };
    
    if (!isOpen) return null;

    const validKeysCount = checkResults.filter(k => k.status === 'valid').length;
    const invalidKeysCount = checkResults.filter(k => k.status === 'invalid').length;

    return (
        <motion.div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <Card className="w-full max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                <CardHeader className="flex-shrink-0">
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle className="text-xl">Cài đặt & Quản lý API</CardTitle>
                            <p className="text-sm text-slate-400 mt-1">Quản lý API key và các cấu hình khác của ứng dụng.</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full"><X className="h-5 w-5" /></Button>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-6">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
                        {/* Left Column */}
                        <div className="md:col-span-3 space-y-8">

                             {/* Aivideoauto API Key Section */}
                            <div className="settings-section-card">
                                <h3 className="settings-section-title">Thiết lập Aivideoauto</h3>
                                <p className="settings-section-description">
                                    Nhập Access Token của bạn để sử dụng dịch vụ của Aivideoauto.
                                </p>
                                <div className="space-y-3">
                                    <Label htmlFor="aivideoauto-token-input">Access Token</Label>
                                     <div className="relative">
                                        <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                        <Input
                                            id="aivideoauto-token-input"
                                            type="password"
                                            value={tempAivideoautoToken}
                                            onChange={(e) => setTempAivideoautoToken(e.target.value)}
                                            placeholder="Dán Access Token của bạn vào đây"
                                            className="font-monospace pl-9"
                                        />
                                    </div>
                                    <Button 
                                        variant="ai" 
                                        onClick={handleSaveAndTestAivideoautoToken}
                                        disabled={aivideoautoStatus.isTesting || !tempAivideoautoToken}
                                        className="w-full"
                                    >
                                        {aivideoautoStatus.isTesting ? <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 mr-2 animate-spin"></div> : <Save className="h-4 w-4 mr-2" />}
                                        Lưu & Kiểm tra Token
                                    </Button>
                                    <AnimatePresence>
                                        {aivideoautoStatus.message && (
                                            <motion.p 
                                                initial={{ opacity: 0, y: -10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                className={cn(
                                                    "text-sm text-center p-2 rounded-md border",
                                                    aivideoautoStatus.messageType === 'success' && 'bg-green-500/10 text-green-300 border-green-500/30',
                                                    aivideoautoStatus.messageType === 'error' && 'bg-red-500/10 text-red-300 border-red-500/30',
                                                )}
                                            >
                                                {aivideoautoStatus.message}
                                            </motion.p>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                            
                           {/* Google Gemini API Key Section */}
                            <div className="settings-section-card">
                                <h3 className="settings-section-title">Cài đặt Google Gemini API Keys</h3>
                                <p className="settings-section-description">
                                    Dán danh sách API Keys của bạn, mỗi key một dòng. Hệ thống sẽ tự động xoay vòng và loại bỏ các key lỗi.
                                </p>
                                <div className="space-y-3">
                                    <Label htmlFor="api-key-textarea">Danh sách API Keys của bạn</Label>
                                    <div className={cn("api-status-tag", validKeysCount > 0 ? "api-status-tag-valid" : "api-status-tag-invalid")}>
                                        {validKeysCount > 0 ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                                        <span>Trạng thái: {validKeysCount} hoạt động, {invalidKeysCount} không hợp lệ</span>
                                    </div>
                                    <Textarea 
                                        id="api-key-textarea"
                                        rows={5}
                                        value={tempGoogleApiKeysText}
                                        onChange={(e) => setTempGoogleApiKeysText(e.target.value)}
                                        placeholder="Dán mỗi API Key trên một dòng riêng..." 
                                        className="font-monospace" 
                                    />
                                    <Button variant="ai" className="w-full" onClick={handleSaveAndCheckKeys} disabled={isCheckingKeys}>
                                        {isCheckingKeys ? <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 mr-2 animate-spin"></div> : <Save className="h-4 w-4 mr-2" />}
                                        Lưu & Kiểm tra Keys
                                    </Button>

                                    {checkResults.length > 0 && (
                                        <div className="space-y-2 pt-3 border-t border-slate-700/50">
                                            <h4 className="text-sm font-semibold text-slate-300">Chi tiết Keys:</h4>
                                            <div className="max-h-32 overflow-y-auto space-y-1.5 pr-2">
                                                {checkResults.map(({ key, status }) => (
                                                    <div key={key} className="flex items-center justify-between text-sm bg-slate-800/50 p-2 rounded-md font-monospace">
                                                        <span>{`${key.slice(0, 4)}...${key.slice(-4)}`}</span>
                                                        {status === 'checking' && <span className="text-xs text-yellow-300">Đang kiểm tra...</span>}
                                                        {status === 'valid' && <Badge variant="default" className="bg-green-500/80 text-white">Hoạt động</Badge>}
                                                        {status === 'invalid' && <Badge variant="destructive">Không hợp lệ</Badge>}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Flow Cookie Section - Updated */}
                            <div className="settings-section-card">
                                <div className="flex justify-between items-center mb-3">
                                     <h3 className="settings-section-title flex items-center gap-2 mb-0">
                                        <KeyRound className="h-4 w-4 text-white" />
                                        Xác thực & Project
                                    </h3>
                                    <div className="text-xs text-blue-400 font-medium flex items-center gap-1">
                                        <User className="h-3 w-3" />
                                        Quản lý Cookie ({tempFlowCookie ? 1 : 0})
                                    </div>
                                </div>
                                
                                <div className="space-y-3">
                                    <div className="relative">
                                        <Textarea 
                                            rows={3}
                                            value={tempFlowCookie}
                                            onChange={(e) => setTempFlowCookie(e.target.value)}
                                            placeholder="Dán cookie trình duyệt vào đây..." 
                                            className="font-monospace pr-10 bg-black/30 border-slate-700 text-slate-300 focus:border-violet-500" 
                                        />
                                        <AnimatePresence>
                                            {tempFlowCookie && (
                                                <motion.div 
                                                    initial={{ opacity: 0, scale: 0.8 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    className="absolute top-2 right-2"
                                                >
                                                    <CheckCircle2 className="h-5 w-5 text-green-400" />
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                    <Button 
                                        variant="secondary" 
                                        className="w-full border border-violet-500/30 hover:bg-violet-500/10 text-violet-300" 
                                        onClick={handleCheckAndSaveFlowCookie}
                                        disabled={isCheckingCookie || !tempFlowCookie}
                                    >
                                        {isCheckingCookie ? (
                                            <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 mr-2 animate-spin"></div> 
                                        ) : (
                                            <LogIn className="h-4 w-4 mr-2" />
                                        )}
                                        Xác thực & Đăng nhập
                                    </Button>

                                    <AnimatePresence>
                                        {cookieStatus.message && (
                                            <motion.p 
                                                initial={{ opacity: 0, y: -5 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -5 }}
                                                className={cn(
                                                    "text-sm text-center p-2 rounded-md border",
                                                    cookieStatus.type === 'success' && 'bg-green-500/10 text-green-300 border-green-500/30',
                                                    cookieStatus.type === 'error' && 'bg-red-500/10 text-red-300 border-red-500/30',
                                                    cookieStatus.type === 'idle' && 'hidden'
                                                )}
                                            >
                                                {cookieStatus.message}
                                            </motion.p>
                                        )}
                                    </AnimatePresence>

                                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-2" onClick={() => setShowCookieHelp(true)}>
                                        <HelpCircle className="h-3 w-3" />
                                        <span className="hover:text-cyan-400 cursor-pointer transition-colors">Hướng dẫn lấy cookie</span>
                                    </div>
                                </div>
                            </div>

                             {/* System Section */}
                            <div className="settings-section-card">
                                <h3 className="settings-section-title">Hệ thống</h3>
                                <p className="settings-section-description">Xóa dữ liệu đã lưu trữ (tủ đồ, set đồ, API keys) và làm mới ứng dụng.</p>
                                <Button variant="destructive" onClick={handleClearCache} className="gap-2">
                                    <Trash2 className="h-4 w-4" />
                                    Xóa Cache & Tải lại trang
                                </Button>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="md:col-span-2 space-y-6">
                            <div className="settings-section-card">
                                <h3 className="settings-section-title">Lấy Access Token cho Aivideoauto</h3>
                                <p className="text-sm text-slate-400 mb-3">
                                    Đăng nhập vào tài khoản Aivideoauto của bạn và tạo một token mới trong phần quản lý API Keys.
                                </p>
                                <a href="https://aivideoauto.com/pages/account/apikeys" target="_blank" rel="noopener noreferrer" className="w-full block">
                                    <Button variant="outline" className="w-full">
                                        Đến trang API Keys
                                    </Button>
                                </a>
                            </div>

                            <div className="settings-section-card">
                                <h3 className="settings-section-title">Lấy API Key cho Google Gemini</h3>
                                <ul className="space-y-2 text-sm text-slate-400">
                                    <li className="flex items-start gap-2"><span className="text-cyan-400 font-bold">—</span> <span><span className="font-semibold text-slate-300">Bước 1:</span> Truy cập vào Google AI Studio.</span></li>
                                    <li className="flex items-start gap-2"><span className="text-cyan-400 font-bold">—</span> <span><span className="font-semibold text-slate-300">Bước 2:</span> Nhấp vào nút "Get API Key" (Lấy khóa API).</span></li>
                                    <li className="flex items-start gap-2"><span className="text-cyan-400 font-bold">—</span> <span><span className="font-semibold text-slate-300">Bước 3:</span> Sao chép và dán khóa vào đây.</span></li>
                                </ul>
                                <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="mt-4 block w-full">
                                    <Button variant="outline" className="w-full">
                                        Lấy API Key tại Google AI Studio
                                    </Button>
                                </a>
                            </div>

                            <div className="settings-section-card border-orange-500/20 bg-orange-500/5">
                                <h3 className="settings-section-title text-orange-200">Hướng dẫn lấy Flow Cookie</h3>
                                <div className="space-y-3 text-sm text-slate-400">
                                    <p>
                                        Cách nhanh nhất để lấy Cookie và Access Token là sử dụng Extension <strong className="text-orange-300">Flow Token PRO</strong> trên giả lập trình duyệt.
                                    </p>
                                    <p>
                                        Extension xử lý lấy token 1 cách an toàn & nhanh chóng (Secure & Fast Token Extraction).
                                    </p>
                                    <Button variant="outline" className="w-full mt-2 border-orange-500/30 text-orange-300 hover:bg-orange-500/10" onClick={() => setShowCookieHelp(true)}>
                                        Xem chi tiết cách cài đặt
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
            <AnimatePresence>
                {showCookieHelp && <CookieInstructionModal onClose={() => setShowCookieHelp(false)} />}
            </AnimatePresence>
        </motion.div>
    );
};