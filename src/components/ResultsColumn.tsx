// @ts-nocheck
import React, { useState, useMemo, useRef, useEffect, memo } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import {
    Wand2, Play, Trash2, Download, RefreshCcw, ImageIcon, AlertTriangle, Maximize,
    Circle, CheckCircle2, Video, ImageIcon as ImageIconLucide, UserSquare, Sparkles, CheckSquare,
    ChevronDown, Film, UploadCloud, X
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Tooltip, ProgressBar } from './ui';
import { cn } from '../lib/utils';
import { defaultVideoPrompt } from '../lib/constants';
import { useGenerationState } from '../context/GenerationContext';
import { useAppState } from '../context/AppStateContext';
import { useWardrobeState } from '../context/WardrobeContext';

const TabButton = ({ value, label, active, onClick, count, icon: Icon }) => (
    <button
        onClick={() => onClick(value)}
        className="relative flex-1 flex items-center justify-center gap-2 px-4 py-2 text-base font-medium transition"
    >
        <span className={cn('z-10 flex items-center', active ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200')}>
            <Icon className="h-4 w-4 inline-block mr-2" /> {label} {typeof count !== 'undefined' && <Badge variant={active ? 'default' : 'secondary'} className="ml-2">{count}</Badge>}
        </span>
        {active && (
            <motion.div
                className="absolute inset-0 bg-cyan-500/10 rounded-md"
                layoutId="activeTabResults"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
        )}
    </button>
);

const imageGridVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.05,
        },
    },
};

const imageItemVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: { opacity: 1, y: 0, scale: 1 },
};

const DirectVideoTools = () => {
    const { 
        directVideoImages,
        selectedDirectVideoImageIds,
        handleDirectVideoImagesChange,
        handleClearDirectVideoImage,
        handleToggleDirectVideoImageSelection,
        handleDirectVideoGeneration,
        handleToggleAllDirectVideoImages,
        handleClearSelectedDirectVideoImages,
    } = useGenerationState();

    const [isOpen, setIsOpen] = useState(false);
    const inputRef = React.useRef(null);
    const allImagesSelected = directVideoImages.length > 0 && selectedDirectVideoImageIds.size === directVideoImages.length;

    return (
        <div className="border border-slate-700/60 bg-slate-900/40 p-3 rounded-lg">
            <button className="flex items-center justify-between w-full" onClick={() => setIsOpen(!isOpen)}>
                <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 text-violet-400" />
                    <h4 className="text-base font-semibold text-slate-200">Công cụ Video</h4>
                </div>
                <ChevronDown className={cn("h-5 w-5 text-slate-400 transition-transform", isOpen && "rotate-180")} />
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0, marginTop: 0 }}
                        animate={{ height: 'auto', opacity: 1, marginTop: '12px' }}
                        exit={{ height: 0, opacity: 0, marginTop: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="space-y-3">
                            <p className="text-xs text-slate-400">Tải lên các ảnh tĩnh để thêm vào Storyboard và tạo video.</p>
                             {directVideoImages.length > 0 && (
                                <div className="grid grid-cols-2 gap-2">
                                    <Button size="sm" variant="secondary" onClick={handleToggleAllDirectVideoImages}>
                                        {allImagesSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                                    </Button>
                                    <Button size="sm" variant="destructive" onClick={handleClearSelectedDirectVideoImages} disabled={selectedDirectVideoImageIds.size === 0}>
                                        Xóa ({selectedDirectVideoImageIds.size}) ảnh
                                    </Button>
                                </div>
                            )}
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                {directVideoImages.map(image => {
                                    const isSelected = selectedDirectVideoImageIds.has(image.id);
                                    return (
                                        <div key={image.id} className="relative group aspect-square cursor-pointer" onClick={() => handleToggleDirectVideoImageSelection(image.id)}>
                                            <img src={image.preview} alt="Video source" className="w-full h-full object-cover rounded-md" />
                                            <div className={cn("absolute inset-0 rounded-md transition-all", isSelected ? "ring-4 ring-cyan-400 ring-inset bg-black/30" : "bg-black/50 opacity-0 group-hover:opacity-100")}>
                                                {isSelected && <CheckCircle2 className="absolute top-1.5 right-1.5 h-5 w-5 text-white bg-cyan-400 rounded-full" />}
                                            </div>
                                            <button onClick={(e) => { e.stopPropagation(); handleClearDirectVideoImage(image.id); }} className="absolute top-1 left-1 z-10 p-1 bg-black/50 text-white rounded-full hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100">
                                                <X className="h-3 w-3" />
                                            </button>
                                        </div>
                                    );
                                })}
                                <button onClick={() => inputRef.current?.click()} className="aspect-square bg-slate-800/50 rounded-md flex items-center justify-center cursor-pointer border-2 border-dashed border-slate-700 hover:border-violet-500 transition-colors text-slate-500 hover:text-violet-300">
                                    <div className="text-center">
                                        <UploadCloud className="h-6 w-6 mx-auto mb-1" />
                                        <p className="text-xs font-semibold">Thêm ảnh</p>
                                    </div>
                                </button>
                            </div>
                            <input type="file" accept="image/*" ref={inputRef} className="hidden" multiple onChange={(e) => handleDirectVideoImagesChange(e.target.files)} />
                            <Button variant="secondary" className="w-full gap-2" onClick={handleDirectVideoGeneration} disabled={selectedDirectVideoImageIds.size === 0}>
                                <Film className="h-4 w-4" />
                                Thêm {selectedDirectVideoImageIds.size > 0 ? `(${selectedDirectVideoImageIds.size})` : ''} ảnh vào Storyboard
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};


const ResultsColumnInternal = () => {
    const { 
        genImages, genVideos, storyboardItems, isBatchGeneratingVideos, videoProgress, newlyFinishedVideoId,
        setStoryboardItems, setNewlyFinishedVideoId, deleteOne, deleteVideo, toggleSelectVideo, retryVideoGeneration, handleUpscaleImage,
        toggleSelectAllImages, deleteSelected
    } = useGenerationState();
    
    const { openModal, showConfirmation } = useAppState();
    const { setReferenceFile, setReferencePreview, clearCurrentOutfit } = useWardrobeState();

    const [resultsTab, setResultsTab] = useState('images');
    const downloadCounter = useRef(1);
    const videoContainerRefs = useRef(new Map());

    const imageDisplayItems = useMemo(() => {
        if (genImages.length === 0) {
            return Array.from({ length: 6 }, (_, i) => ({ id: `placeholder-${i}`, status: 'placeholder' }));
        }
        return genImages;
    }, [genImages]);

    const videoDisplayItems = useMemo(() => {
        const items = [...genVideos];
        const placeholdersNeeded = Math.max(0, 6 - items.length);
        for (let i = 0; i < placeholdersNeeded; i++) {
            items.push({ id: `placeholder-video-${i}`, status: 'placeholder' });
        }
        return items;
    }, [genVideos]);

    useEffect(() => {
        if (newlyFinishedVideoId) {
            setResultsTab('videos');
            const container = videoContainerRefs.current.get(newlyFinishedVideoId);
            if (container) {
                container.scrollIntoView({ behavior: 'smooth', block: 'center' });
                const videoEl = container.querySelector('video');
                if (videoEl && videoEl.paused) {
                    videoEl.play().catch(err => console.warn("Trình duyệt đã chặn tự động phát video:", err));
                }
            }
            setNewlyFinishedVideoId(null);
        }
    }, [newlyFinishedVideoId, setNewlyFinishedVideoId]);

    const selectedImageCount = storyboardItems.length;
    const selectedVideoCount = useMemo(() => genVideos.filter(v => v.status === 'done' && v.selected).length, [genVideos]);
    const totalSelected = selectedImageCount + selectedVideoCount;

    const doneImages = useMemo(() => genImages.filter(img => img.status === 'done'), [genImages]);
    const doneVideos = useMemo(() => genVideos.filter(v => v.status === 'done'), [genVideos]);

    const areAllImagesSelected = doneImages.length > 0 && selectedImageCount === doneImages.length;
    const areAllVideosSelected = doneVideos.length > 0 && selectedVideoCount === doneVideos.length;

    const handleDeleteSelected = () => {
        if (totalSelected === 0) return;
        showConfirmation(
            `Xác nhận xóa ${totalSelected} mục`,
            `Bạn có chắc muốn xóa vĩnh viễn ${selectedImageCount} ảnh và ${selectedVideoCount} video đã chọn không?`,
            () => deleteSelected()
        );
    };
    
    const onDownload = (url, filename) => {
        try {
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (e) {
            console.error("Lỗi tải xuống:", e);
            alert("Không thể tải tệp.");
        }
    };
    
    const handleDownloadSelected = async () => {
        if (totalSelected === 0) return;
        const selectedVideos = genVideos.filter(v => v.selected && v.status === 'done');
        let counter = 1;

        for (const item of storyboardItems) {
            onDownload(item.url, `ai_fashion_image_${counter++}.png`);
            await new Promise(resolve => setTimeout(resolve, 300));
        }
        for (const item of selectedVideos) {
            onDownload(item.url, `ai_fashion_video_${counter++}.mp4`);
            await new Promise(resolve => setTimeout(resolve, 300));
        }
    };
    
    const handleToggleStoryboard = (image) => {
        setStoryboardItems(prev => {
            const exists = prev.some(item => item.id === image.id);
            if (exists) {
                return prev.filter(item => item.id !== image.id);
            } else {
                return [...prev, { ...image, videoPrompt: defaultVideoPrompt }];
            }
        });
    };

    const handleDeleteImage = (id) => {
        showConfirmation("Xác nhận xóa ảnh", "Bạn có chắc muốn xóa ảnh này?", () => {
            deleteOne(id);
        });
    };
    
    const onSetReference = async (url) => {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error('Failed to fetch image');
            
            const blob = await response.blob();
            const newFile = new File([blob], "generated_reference.png", { type: blob.type });
    
            setReferencePreview(prev => {
                 if (prev && prev.startsWith('blob:')) {
                    URL.revokeObjectURL(prev);
                }
                return url;
            });
            setReferenceFile(newFile);
            clearCurrentOutfit();

        } catch (error) {
            console.error("Error setting new reference image:", error);
            alert("Không thể đặt ảnh tham chiếu mới. Vui lòng thử lại.");
        }
    };

    return (
        <Card className="flex flex-col flex-1 column-glow">
            <CardHeader>
                <CardTitle className="column-title"><Wand2 className="h-5 w-5 text-cyan-400" />Thư viện & Công cụ</CardTitle>
            </CardHeader>

            <div className="px-4 pt-2 border-b border-slate-700/50 pb-3 space-y-4">
                 <DirectVideoTools />
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="text-base font-semibold text-slate-200">Thao tác Hàng loạt</h4>
                        <AnimatePresence>
                            {totalSelected > 0 && (
                                <motion.div 
                                    className="text-sm font-bold text-cyan-400"
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                >
                                    Đã chọn: {totalSelected}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <Button size="sm" variant="secondary" onClick={toggleSelectAllImages} disabled={doneImages.length === 0}>
                            <CheckSquare className="h-4 w-4 mr-2" />
                            {areAllImagesSelected ? 'Bỏ chọn Ảnh' : 'Chọn tất cả Ảnh'}
                        </Button>
                         <Button size="sm" variant="secondary" onClick={() => toggleSelectVideo(null, true)} disabled={doneVideos.length === 0}>
                            <CheckSquare className="h-4 w-4 mr-2" />
                            {areAllVideosSelected ? 'Bỏ chọn Video' : 'Chọn tất cả Video'}
                        </Button>
                        <Button size="sm" variant="outline" onClick={handleDownloadSelected} disabled={totalSelected === 0}>
                            <Download className="h-4 w-4 mr-2" />
                            Tải về ({totalSelected})
                        </Button>
                        <Button size="sm" variant="destructive" onClick={handleDeleteSelected} disabled={totalSelected === 0}>
                             <Trash2 className="h-4 w-4 mr-2" />
                            Xóa ({totalSelected})
                        </Button>
                    </div>
                </div>
            </div>

            <CardContent className="flex-1 flex flex-col min-h-0 p-4 space-y-3 relative">
                <div className="bg-slate-900/50 p-1 rounded-lg flex border border-slate-700/50">
                    <TabButton value="images" label="Ảnh" active={resultsTab === 'images'} onClick={setResultsTab} count={genImages.length} icon={ImageIconLucide} />
                    <TabButton value="videos" label="Video" active={resultsTab === 'videos'} onClick={setResultsTab} count={genVideos.length} icon={Video} />
                </div>

                <AnimatePresence mode="wait">
                    <motion.div
                        key={resultsTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="w-full flex-1 flex flex-col min-h-0"
                    >
                        {resultsTab === 'images' && (
                            <div className="flex-1 overflow-y-auto pr-2 max-h-[57rem]">
                                <motion.div
                                    className="grid grid-cols-2 gap-3"
                                    variants={imageGridVariants}
                                    initial="hidden"
                                    animate="visible"
                                >
                                    <AnimatePresence>
                                        {imageDisplayItems.map((img) => {
                                            if (img.status === 'placeholder') {
                                                return (
                                                    <motion.div key={img.id} variants={imageItemVariants} className="relative group">
                                                        <div className="w-full aspect-[9/16] rounded-xl border-2 border-dashed border-slate-700/50 bg-transparent flex items-center justify-center">
                                                            <ImageIconLucide className="h-12 w-12 text-slate-600/50" />
                                                        </div>
                                                    </motion.div>
                                                );
                                            }
                                            
                                            const isInStoryboard = storyboardItems.some(item => item.id === img.id);
                                            const imgAspectClass = img.aspect === "9:16" ? "aspect-[9/16]" : "aspect-[16/9]";
                                            return (
                                                <motion.div layout key={img.id} variants={imageItemVariants} exit={{ opacity: 0, scale: 0.8 }} className={cn("relative group", img.aspect === '16:9' && 'col-span-2')}>
                                                    <AnimatePresence>
                                                        {isInStoryboard && (
                                                            <motion.div
                                                                layoutId={`storyboard-indicator-${img.id}`}
                                                                initial={{ opacity: 0 }}
                                                                animate={{ opacity: 1 }}
                                                                exit={{ opacity: 0 }}
                                                                className="absolute left-0 top-0 bottom-0 w-1.5 bg-cyan-400 rounded-l-xl z-20 shadow-[0_0_15px_rgba(0,245,255,0.7)]"
                                                            />
                                                        )}
                                                    </AnimatePresence>
                                                    <div
                                                        className={cn("w-full overflow-hidden rounded-xl border border-slate-800 relative", imgAspectClass, img.status === 'done' && 'cursor-pointer')}
                                                        onClick={() => img.status === 'done' && openModal('fullscreen', { content: { url: img.url, type: 'image' }})}
                                                    >
                                                        {img.status === "pending" && <div className={cn("h-full w-full digital-noise-placeholder", imgAspectClass)} />}
                                                        {img.status === "upscaling" && (
                                                            <>
                                                                <img src={img.url} alt="gen" className="h-full w-full object-cover blur-sm opacity-50" />
                                                                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center text-center p-2 rounded-xl">
                                                                    <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-8 w-8 mb-2 animate-spin"></div>
                                                                    <p className="text-sm text-white">Nâng cấp HD...</p>
                                                                </div>
                                                            </>
                                                        )}
                                                        {img.status === "done" && <img src={img.url} alt="gen" className="h-full w-full object-cover" />}
                                                        {img.status === "error" && (
                                                            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-center p-2 rounded-xl">
                                                                <AlertTriangle className="h-8 w-8 text-red-400 mb-2" />
                                                                <p className="text-sm text-white mb-3">{img.errorMessage}</p>
                                                                <div className="flex items-center gap-2">
                                                                    <Button size="sm" variant="outline" className="text-red-400 border-red-400/50 hover:bg-red-400/10 hover:text-red-300" onClick={() => deleteOne(img.id)}><Trash2 className="h-3 w-3 mr-1" /> Xóa</Button>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {img.status === 'done' && (
                                                            <>
                                                                <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <Tooltip text="Xóa Ảnh">
                                                                        <Button variant="destructive" size="icon" className="h-7 w-7 rounded-full" onClick={(e) => { e.stopPropagation(); handleDeleteImage(img.id); }}><Trash2 className="h-4 w-4" /></Button>
                                                                    </Tooltip>
                                                                </div>
                                                                <div className="absolute top-2 right-2 z-10" onClick={(e) => { e.stopPropagation(); handleToggleStoryboard(img); }}>
                                                                    <Tooltip text={isInStoryboard ? "Xóa khỏi Storyboard" : "Thêm vào Storyboard"}>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 bg-black/40 hover:bg-black/60 text-white rounded-full">
                                                                            {isInStoryboard ? <CheckCircle2 className="h-5 w-5 text-green-400" /> : <Circle className="h-5 w-5" />}
                                                                        </Button>
                                                                    </Tooltip>
                                                                </div>
                                                                <div className="absolute bottom-2 right-2 z-10">
                                                                    <div className="flex items-center gap-1.5 p-1 bg-slate-900/60 backdrop-blur-sm rounded-lg border border-slate-700/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                                        <Tooltip text="Dùng làm Ảnh tham chiếu">
                                                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-white" onClick={(e) => { e.stopPropagation(); onSetReference(img.url); }}><UserSquare className="h-4 w-4" /></Button>
                                                                        </Tooltip>
                                                                        {img.isUpscaled ? (
                                                                             <Tooltip text="Đã nâng cấp HD">
                                                                                <div className="h-7 w-7 flex items-center justify-center"><Badge variant="ai" className="px-2">HD</Badge></div>
                                                                             </Tooltip>
                                                                        ) : (
                                                                            <Tooltip text="Nâng cấp lên HD">
                                                                                <Button variant="ghost" size="icon" className="h-7 w-7 text-cyan-300" onClick={(e) => { e.stopPropagation(); handleUpscaleImage(img.id); }}><Sparkles className="h-4 w-4" /></Button>
                                                                            </Tooltip>
                                                                        )}
                                                                        <Tooltip text="Tải xuống">
                                                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-white" onClick={(e) => { e.stopPropagation(); onDownload(img.url, `ai_fashion_image_${downloadCounter.current++}.png`); }}><Download className="h-4 w-4" /></Button>
                                                                        </Tooltip>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            )
                                        })}
                                    </AnimatePresence>
                                </motion.div>
                            </div>
                        )}
                        {resultsTab === 'videos' && (
                            <div className="flex-1 flex flex-col min-h-0">
                                <AnimatePresence>
                                    {isBatchGeneratingVideos && (
                                        <motion.div className="mb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                            <ProgressBar
                                                label={`Đang tạo video... (${videoProgress.completed}/${videoProgress.total})`}
                                                progress={videoProgress.total > 0 ? (videoProgress.completed / videoProgress.total) * 100 : 0}
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                                <div className="space-y-3 flex-1 overflow-y-scroll pr-2 max-h-[57rem]">
                                    {videoDisplayItems.map((v) => {
                                        if (v.status === 'placeholder') {
                                            return (
                                                <div key={v.id} className="rounded-xl border-2 border-dashed border-slate-700/50 bg-transparent h-[150px] flex items-center justify-center">
                                                    <Video className="h-12 w-12 text-slate-600/50" />
                                                </div>
                                            );
                                        }
                                        return (
                                            <div
                                                key={v.id}
                                                className="rounded-xl border border-slate-800 p-3 bg-slate-900/50 relative min-h-[200px] flex flex-col justify-center"
                                                ref={(node) => {
                                                    if (node) videoContainerRefs.current.set(v.id, node);
                                                    else videoContainerRefs.current.delete(v.id);
                                                }}
                                            >
                                                 {v.status === "done" && (
                                                    <Tooltip text="Chọn/Bỏ chọn Video">
                                                        <button
                                                            onClick={() => toggleSelectVideo(v.id)}
                                                            className="absolute top-2 right-2 z-20 h-8 w-8 flex items-center justify-center bg-black/40 hover:bg-black/60 rounded-full"
                                                        >
                                                            {v.selected ? <CheckCircle2 className="h-5 w-5 text-green-400" /> : <Circle className="h-5 w-5 text-white" />}
                                                        </button>
                                                    </Tooltip>
                                                )}
                                                
                                                {v.status === "pending" && (
                                                    <div className="w-full px-4">
                                                        <ProgressBar 
                                                            progress={v.progress || 0} 
                                                            label={v.progressStatus || 'Đang khởi tạo...'} 
                                                        />
                                                    </div>
                                                )}
                                                
                                                {v.status === "error" && (
                                                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-sm rounded-xl p-4 text-center border border-red-500/20">
                                                        <div className="p-3 bg-red-500/10 rounded-full mb-3 border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.15)]">
                                                            <AlertTriangle className="h-6 w-6 text-red-400" />
                                                        </div>
                                                        <h4 className="text-sm font-bold text-red-200 mb-1">Tạo video thất bại</h4>
                                                        <p className="text-xs text-slate-400 mb-4 max-w-[240px] line-clamp-2" title={v.errorMessage}>
                                                            {v.errorMessage || "Đã xảy ra lỗi không xác định"}
                                                        </p>
                                                        <div className="flex items-center gap-2">
                                                            <Button 
                                                                variant="secondary" 
                                                                size="sm" 
                                                                onClick={() => retryVideoGeneration(v)}
                                                                className="h-8 border border-slate-600 hover:border-slate-500 hover:bg-slate-700"
                                                            >
                                                                <RefreshCcw className="h-3 w-3 mr-2" /> Thử lại
                                                            </Button>
                                                            <Button 
                                                                variant="ghost" 
                                                                size="sm" 
                                                                onClick={() => deleteVideo(v.id)}
                                                                className="h-8 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                )}

                                                {v.status === "done" && (
                                                    <div className="relative w-full h-full rounded-lg overflow-hidden cursor-pointer group" onClick={() => openModal('fullscreen', { content: { url: v.url, type: 'video' }})}>
                                                        <video src={v.url} className="w-full h-full object-cover" loop muted playsInline onMouseOver={e => e.target.play()} onMouseOut={e => e.target.pause()} />
                                                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 pointer-events-none">
                                                            <Maximize className="h-8 w-8 text-white drop-shadow-lg" />
                                                        </div>
                                                        <div className="absolute bottom-2 right-2 flex gap-1 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                                                             <Tooltip text="Tải xuống">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 bg-black/60 text-white rounded-full hover:bg-black/80" onClick={(e) => { e.stopPropagation(); onDownload(v.url, `ai_fashion_video_${downloadCounter.current++}.mp4`); }}>
                                                                    <Download className="h-4 w-4" />
                                                                </Button>
                                                            </Tooltip>
                                                            <Tooltip text="Xóa Video">
                                                                <Button variant="destructive" size="icon" className="h-8 w-8 rounded-full" onClick={(e) => { e.stopPropagation(); deleteVideo(v.id); }}>
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </Tooltip>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </CardContent>
        </Card>
    );
};

export const ResultsColumn = memo(ResultsColumnInternal);