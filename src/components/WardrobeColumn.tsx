// @ts-nocheck
import React, { useState, useRef, useEffect, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Shirt, VenetianMask, Save, Trash2, Plus, Wand2, UploadCloud, X, Bookmark, Edit,
    PlusCircle, ShoppingBag, FolderHeart, User, PersonStanding, Upload,
    CheckCircle2, AlertTriangle, Crop, LayoutGrid, Sparkles as SparklesIcon,
    Archive, ClipboardList, Lightbulb, ChevronDown, SlidersHorizontal
} from 'lucide-react';
import {
    Card, CardHeader, CardTitle, CardContent, Button, Label, Textarea,
    Badge, SegmentedControl, Tooltip, Input, NumberStepper, ProgressBar
} from './ui';
import { PRODUCT_CAMERA_ANGLES } from '../lib/constants';
import { cn, parseApiError, base64ToFile } from '../lib/utils';
import { apiClient, refineAndCompleteConcept } from '../api';
import type { CurrentAccessoryItem } from '../types';
import { useWardrobeState } from '../context/WardrobeContext';
import { useAppState } from '../context/AppStateContext';

// Make TypeScript aware of the face-api script loaded in index.html
declare const faceapi: any;

// --- Helper Components ---

const DropZone = ({ onDrop, children, className, disabled = false, ...props }) => {
    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) {
            onDrop(files);
        }
    };

    return (
        <div className={className} onDragOver={handleDragOver} onDrop={handleDrop} {...props}>
            {children}
        </div>
    );
};

const ImageSlot = ({ 
    preview, 
    onFileDrop, 
    onClear, 
    onRemoveBgClick,
    isRemovingBg,
    isAutoCropping,
    inputRef, 
    title, 
    icon: Icon, 
    aspectClass = 'aspect-square' 
}) => {
    const handleClick = () => {
        if (!preview) inputRef.current?.click();
    };

    return (
        <div className="relative w-full group">
            <DropZone
                onDrop={onFileDrop}
                onClick={handleClick}
                className={cn(
                    "w-full rounded-lg border-2 border-dashed border-slate-700/80 transition-colors flex items-center justify-center text-slate-500 overflow-hidden bg-slate-900/50",
                    !preview && "hover:border-violet-500/80 hover:bg-violet-500/10 hover:text-violet-300 cursor-pointer",
                    aspectClass
                )}
            >
                {preview ? (
                    <img src={preview} alt={title} className="h-full w-full object-contain" />
                ) : (
                    <div className="text-center p-4">
                        <Icon className="h-8 w-8 mx-auto mb-2" />
                        <span className="text-sm font-semibold">{title}</span>
                        <p className="text-xs">Kéo thả hoặc nhấp</p>
                    </div>
                )}
            </DropZone>
            
            {isRemovingBg && (
                <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center text-center p-2 rounded-lg backdrop-blur-sm">
                    <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-8 w-8 animate-spin"></div>
                    <p className="text-sm text-slate-300 mt-2">Đang xóa nền...</p>
                </div>
             )}
            
            {isAutoCropping && (
                <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center text-center p-2 rounded-lg backdrop-blur-sm">
                    <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-8 w-8 animate-spin"></div>
                    <p className="text-sm text-slate-300 mt-2">Nhận diện & cắt khuôn mặt...</p>
                </div>
             )}

            <AnimatePresence>
                {preview && !isRemovingBg && !isAutoCropping && (
                    <>
                        <motion.div
                            className="absolute -top-2 -right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                        >
                            {onRemoveBgClick && (
                                <Tooltip text="Xóa nền">
                                    <Button variant="secondary" size="icon" className="h-7 w-7 rounded-full bg-slate-800" onClick={onRemoveBgClick}>
                                        <Wand2 className="h-4 w-4" />
                                    </Button>
                                </Tooltip>
                            )}
                             <Tooltip text="Xóa ảnh">
                                <Button variant="destructive" size="icon" className="h-7 w-7 rounded-full" onClick={onClear}>
                                    <X className="h-4 w-4" />
                                </Button>
                            </Tooltip>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};


const StagingSection = ({ number, title, children, className, titleAccessory }) => (
    <div className={cn("staging-section", className)}>
        <div className="staging-header">
            <span className="staging-number">{number}</span>
            <h3 className="staging-title flex-1">{title}</h3>
            {titleAccessory}
        </div>
        {children}
    </div>
);

const FaceDetectionStatus = ({ status }) => {
    const Spinner = () => <div className="loader ease-linear rounded-full border-2 border-t-2 border-slate-400 h-3 w-3 inline-block mr-1"></div>;

    if (status === 'loading') {
        return <div className="text-xs flex items-center justify-center gap-1 text-slate-400"><Spinner /> Đang phân tích...</div>;
    }
    if (status === 'detected') {
        return <div className="text-xs flex items-center justify-center gap-1 text-green-400"><CheckCircle2 size={12} /> Khuôn mặt đã được nhận diện.</div>;
    }
    if (status === 'not-detected') {
        return <div className="text-xs flex items-center justify-center gap-1 text-yellow-400"><AlertTriangle size={12} /> Không tìm thấy khuôn mặt rõ nét.</div>;
    }
    return null;
};


const StagingStation = () => {
    const { 
        referenceFile, setReferenceFile,
        referencePreview, setReferencePreview,
        poseReferenceFile, setPoseReferenceFile,
        poseReferencePreview, setPoseReferencePreview,
        currentOutfitAccessories,
        handleAddAccessories, handleRemoveAccessory,
        updateAccessory,
        faceDetectedStatus, setFaceDetectedStatus
    } = useWardrobeState();

    const refInputRef = useRef(null);
    const poseInputRef = useRef(null);
    const accessoryInputRef = useRef(null);
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [isRemovingReferenceBg, setIsRemovingReferenceBg] = useState(false);
    const [needsAutoCrop, setNeedsAutoCrop] = useState(false);
    const [isAutoCropping, setIsAutoCropping] = useState(false);

    useEffect(() => {
        let isMounted = true;
        
        const loadModels = async () => {
            if (typeof faceapi === 'undefined' || !isMounted) return;
            try {
                const MODEL_URL = 'https://aistudiocdn.com/face-api-models@^0.22.2';
                // Check if models are already loaded to avoid re-loading errors
                if (!faceapi.nets.tinyFaceDetector.params) {
                    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
                }
                if (isMounted) setModelsLoaded(true);
            } catch (error) {
                console.error("Lỗi tải mô hình face-api:", error);
            }
        };

        if (typeof faceapi !== 'undefined') {
            loadModels();
        } else {
            const script = document.getElementById('face-api-script');
            if (script) {
                script.addEventListener('load', loadModels);
            }
        }

        return () => {
            isMounted = false;
            const script = document.getElementById('face-api-script');
            if (script) {
                script.removeEventListener('load', loadModels);
            }
        };
    }, []);

    useEffect(() => {
        if (!needsAutoCrop || !referencePreview || !modelsLoaded) {
            if (!referencePreview && faceDetectedStatus !== 'idle') {
                setFaceDetectedStatus('idle');
            }
            return;
        }

        const autoCropFace = async () => {
            setNeedsAutoCrop(false);
            setIsAutoCropping(true);
            setFaceDetectedStatus('loading');
            
            const img = document.createElement('img');
            img.src = referencePreview;
            img.crossOrigin = 'anonymous';
            
            const cleanup = () => setIsAutoCropping(false);
            
            const handleDetectionResult = (detection) => {
                if (detection) {
                    setFaceDetectedStatus('detected');
                    const { box } = detection;
                    
                    const padding = box.width * 0.4;
                    const sx = Math.max(0, box.x - padding);
                    const sy = Math.max(0, box.y - padding);
                    const sWidth = box.width + padding * 2;
                    const sHeight = box.height + padding * 2;
                    
                    const clampedWidth = Math.min(sWidth, img.naturalWidth - sx);
                    const clampedHeight = Math.min(sHeight, img.naturalHeight - sy);

                    const canvas = document.createElement('canvas');
                    canvas.width = clampedWidth;
                    canvas.height = clampedHeight;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, sx, sy, clampedWidth, clampedHeight, 0, 0, clampedWidth, clampedHeight);

                    canvas.toBlob(blob => {
                        if (!blob) {
                            console.error("Canvas to Blob conversion failed.");
                            setFaceDetectedStatus('not-detected');
                            cleanup();
                            return;
                        }

                        const newFileName = referenceFile.name.replace(/(\.[\w\d_-]+)$/i, '_face.png') || 'face_cropped.png';
                        const newFile = new File([blob], newFileName, { type: blob.type });

                        if (referencePreview?.startsWith('blob:')) {
                            URL.revokeObjectURL(referencePreview);
                        }
                        
                        setReferenceFile(newFile);
                        setReferencePreview(URL.createObjectURL(newFile));
                        cleanup();
                    }, 'image/png');
                } else {
                    setFaceDetectedStatus('not-detected');
                    cleanup();
                }
            };

            img.onload = async () => {
                try {
                    const detection = await faceapi.detectSingleFace(img, new faceapi.TinyFaceDetectorOptions());
                    handleDetectionResult(detection);
                } catch (error) {
                    console.error("Face detection/cropping error:", error);
                    setFaceDetectedStatus('not-detected');
                    cleanup();
                }
            };
            img.onerror = () => {
                console.error("Error loading image for face detection.");
                setFaceDetectedStatus('not-detected');
                cleanup();
            };
        };

        autoCropFace();

    }, [needsAutoCrop, referenceFile, referencePreview, modelsLoaded, setReferenceFile, setReferencePreview, setFaceDetectedStatus]);

    const handleFileChange = (e, type) => {
        const files = Array.from(e.target.files);
        handleFileDrop(files, type);
    };
    
    const handleFileDrop = (files, type) => {
        if (!files || files.length === 0) return;
        
        if (type === 'reference') {
            const file = files[0];
            setReferenceFile(file);
            const previewUrl = URL.createObjectURL(file);
             if (referencePreview && referencePreview.startsWith('blob:')) {
                URL.revokeObjectURL(referencePreview);
            }
            setReferencePreview(previewUrl);
            setNeedsAutoCrop(true);
        } else if (type === 'pose') {
            const file = files[0];
            setPoseReferenceFile(file);
            const previewUrl = URL.createObjectURL(file);
             if (poseReferencePreview && poseReferencePreview.startsWith('blob:')) {
                URL.revokeObjectURL(poseReferencePreview);
            }
            setPoseReferencePreview(previewUrl);
        } else if (type === 'accessory') {
            handleAddAccessories(files);
        }
    };
    
    const handleClearReference = () => {
        setReferenceFile(null);
        if (referencePreview && referencePreview.startsWith('blob:')) {
            URL.revokeObjectURL(referencePreview);
        }
        setReferencePreview(null);
    };

    const handleClearPose = () => {
        setPoseReferenceFile(null);
        if (poseReferencePreview && poseReferencePreview.startsWith('blob:')) {
            URL.revokeObjectURL(poseReferencePreview);
        }
        setPoseReferencePreview(null);
    };
    
    const handleRemoveReferenceBg = async () => {
        if (!referencePreview || !referenceFile) return;
        setIsRemovingReferenceBg(true);
        try {
            const newDataUrl = await apiClient.removeImageBackground(referencePreview);
            const newFileName = referenceFile.name.replace(/(\.[\w\d_-]+)$/i, '_nobg.png');
            const newFile = base64ToFile({ data: newDataUrl, name: newFileName, type: 'image/png' });

            if (referencePreview && referencePreview.startsWith('blob:')) {
                URL.revokeObjectURL(referencePreview);
            }
            setReferenceFile(newFile);
            setReferencePreview(newDataUrl);
        } catch (error) {
            alert(parseApiError(error));
        } finally {
            setIsRemovingReferenceBg(false);
        }
    };
    
    const handleRemoveAccessoryBg = async (acc: CurrentAccessoryItem) => {
        updateAccessory(acc.id, { isRemovingBg: true });
        try {
            const newDataUrl = await apiClient.removeImageBackground(acc.previewUrl);
            const newFileName = acc.file.name.replace(/(\.[\w\d_-]+)$/i, '_nobg.png');
            const newFile = base64ToFile({ data: newDataUrl, name: newFileName, type: 'image/png' });
            updateAccessory(acc.id, { file: newFile, previewUrl: newDataUrl, isRemovingBg: false });
        } catch (error) {
            alert(parseApiError(error));
            updateAccessory(acc.id, { isRemovingBg: false });
        }
    };
    
    return (
        <div>
            <input type="file" accept="image/*" ref={refInputRef} className="hidden" onChange={(e) => handleFileChange(e, 'reference')} />
            <input type="file" accept="image/*" ref={poseInputRef} className="hidden" onChange={(e) => handleFileChange(e, 'pose')} />
            <input type="file" accept="image/*" ref={accessoryInputRef} multiple className="hidden" onChange={(e) => handleFileChange(e, 'accessory')} />
             
            <StagingSection number="01" title="Dàn dựng Cảnh">
                <div className="flex flex-col gap-4">
                    {/* --- Top Row: Character & Accessories --- */}
                    <div className="flex flex-col sm:flex-row gap-3 items-start">
                        {/* Left Column: Character */}
                        <div className="w-full sm:w-1/2 flex-shrink-0 flex flex-col gap-1">
                             <div className="relative">
                                <ImageSlot
                                    preview={referencePreview}
                                    onFileDrop={(files) => handleFileDrop(files, 'reference')}
                                    onClear={handleClearReference}
                                    onRemoveBgClick={handleRemoveReferenceBg}
                                    isRemovingBg={isRemovingReferenceBg}
                                    isAutoCropping={isAutoCropping}
                                    inputRef={refInputRef}
                                    title="Ảnh Tham chiếu (Nhân vật)"
                                    icon={User}
                                    aspectClass="aspect-square"
                                />
                                <AnimatePresence>
                                {referencePreview && faceDetectedStatus === 'detected' && !isAutoCropping && (
                                     <motion.div 
                                        initial={{ opacity: 0 }} 
                                        animate={{ opacity: [0, 1, 1, 0] }} 
                                        transition={{ duration: 4, times: [0, 0.1, 0.9, 1] }}
                                        className="absolute bottom-2 left-2 right-2 z-10 pointer-events-none"
                                     >
                                        <div className="bg-slate-800/80 backdrop-blur-sm text-green-300 text-xs font-semibold p-1.5 rounded-md text-center flex items-center justify-center gap-1.5 border border-green-500/30 shadow-lg">
                                            <CheckCircle2 size={12} />
                                            Đã tối ưu hóa chân dung
                                        </div>
                                     </motion.div>
                                )}
                                </AnimatePresence>
                             </div>
                            <div className="text-center h-4">
                                <FaceDetectionStatus status={faceDetectedStatus} />
                            </div>
                        </div>

                        {/* Right Column: Accessories */}
                        <div className="w-full sm:w-1/2 flex flex-col gap-2">
                             <Label className="text-sm font-semibold text-slate-200">Ảnh phụ kiện ({currentOutfitAccessories.length}/4)</Label>
                            <div className="grid grid-cols-2 gap-2">
                                <AnimatePresence>
                                    {currentOutfitAccessories.map((acc, index) => (
                                        <motion.div
                                            key={acc.id}
                                            layout
                                            initial={{ scale: 0.5, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            exit={{ scale: 0.5, opacity: 0 }}
                                            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                                            className="relative group w-full"
                                        >
                                            <img 
                                                src={acc.previewUrl} 
                                                alt={`Phụ kiện ${index + 1}`}
                                                className="w-full h-full object-contain rounded-md bg-slate-800/50 p-1 border border-slate-700 aspect-square" 
                                            />
                                            {acc.isRemovingBg ? (
                                                 <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center rounded-md backdrop-blur-sm">
                                                    <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 animate-spin"></div>
                                                </div>
                                            ) : (
                                                <div className="absolute -top-1.5 -right-1.5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                                                    <Tooltip text="Xóa nền">
                                                        <Button variant="secondary" size="icon" className="h-5 w-5 rounded-full bg-slate-800" onClick={() => handleRemoveAccessoryBg(acc)}>
                                                            <Wand2 className="h-3 w-3" />
                                                        </Button>
                                                    </Tooltip>
                                                    <Tooltip text="Xóa">
                                                        <Button
                                                            variant="destructive" size="icon"
                                                            className="h-5 w-5 rounded-full z-10"
                                                            onClick={() => handleRemoveAccessory(acc.id)}
                                                        >
                                                            <X className="h-3 w-3" />
                                                        </Button>
                                                    </Tooltip>
                                                </div>
                                            )}
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                                {Array.from({ length: 4 - currentOutfitAccessories.length }).map((_, index) => (
                                    <motion.div layout key={`placeholder-${index}`}>
                                        <DropZone
                                            onDrop={(files) => handleFileDrop(files, 'accessory')}
                                            onClick={() => accessoryInputRef.current?.click()}
                                            className="w-full aspect-square rounded-md border-2 border-dashed border-slate-700/80 transition-colors flex items-center justify-center text-slate-500 hover:border-violet-500/80 hover:bg-violet-500/10 hover:text-violet-300 cursor-pointer"
                                        >
                                            <div className="text-center p-1">
                                                <PlusCircle className="h-5 w-5 mx-auto mb-1" />
                                                <span className="text-xs">Thêm phụ kiện</span>
                                            </div>
                                        </DropZone>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </div>
                    {/* --- Bottom Row: Pose --- */}
                    <div>
                         <Label className="text-sm font-semibold text-slate-200">Tham chiếu Dáng & Tư thế</Label>
                         <div className="mt-2 flex flex-col items-center">
                            <ImageSlot
                                preview={poseReferencePreview}
                                onFileDrop={(files) => handleFileDrop(files, 'pose')}
                                onClear={handleClearPose}
                                inputRef={poseInputRef}
                                title="Ảnh Tham chiếu (Dáng)"
                                icon={PersonStanding}
                                aspectClass="aspect-[2/1] w-full"
                            />
                        </div>
                    </div>
                </div>
            </StagingSection>
        </div>
    );
};

const VirtualTryOnView = () => {
    const {
        originalImage, setOriginalImage,
        extractedOutfit, setExtractedOutfit,
        newModel, setNewModel,
        newModelPose, setNewModelPose
    } = useWardrobeState();

    const originalInputRef = useRef(null);
    const newModelInputRef = useRef(null);
    const newModelPoseInputRef = useRef(null);
    
    const handleFileChange = (e, type) => {
        const file = e.target.files?.[0];
        if (!file) return;

        let setter;
        if (type === 'original') setter = setOriginalImage;
        else if (type === 'newModel') setter = setNewModel;
        else setter = setNewModelPose;

        setter(prev => {
            if (prev.preview && prev.preview.startsWith('blob:')) URL.revokeObjectURL(prev.preview);
            return { file, preview: URL.createObjectURL(file) };
        });
        if (type === 'original') {
             setExtractedOutfit(prev => {
                if (prev.url && prev.url.startsWith('blob:')) {
                    URL.revokeObjectURL(prev.url);
                }
                return { url: null, colors: [], isLoading: false, error: '' };
             });
        }
    };

    const handleClearImage = (type) => {
        let setter;
        if (type === 'original') setter = setOriginalImage;
        else if (type === 'newModel') setter = setNewModel;
        else setter = setNewModelPose;

        setter(prev => {
            if (prev.preview && prev.preview.startsWith('blob:')) URL.revokeObjectURL(prev.preview);
            return { file: null, preview: null };
        });
        if (type === 'original') {
             setExtractedOutfit(prev => {
                if (prev.url && prev.url.startsWith('blob:')) {
                    URL.revokeObjectURL(prev.url);
                }
                return { url: null, colors: [], isLoading: false, error: '' };
            });
        }
    };

    const handleExtractOutfit = useCallback(async () => {
        if (!originalImage.file) return;
        setExtractedOutfit({ url: null, colors: [], isLoading: true, error: '' });
        try {
            const outfitUrl = await apiClient.extractOutfit(originalImage.file);
            const colors = await apiClient.getDominantColors(outfitUrl);
            setExtractedOutfit({ url: outfitUrl, colors: colors, isLoading: false, error: '' });
        } catch (e) {
            setExtractedOutfit({ url: null, colors: [], isLoading: false, error: parseApiError(e) });
        }
    }, [originalImage.file, setExtractedOutfit]);
    
    const colorDots = (
        extractedOutfit.url && extractedOutfit.colors.length > 0 && (
            <div className="flex items-center gap-1.5">
                {extractedOutfit.colors.map((color, i) => (
                    <Tooltip key={i} text={color}>
                        <div 
                            className="w-4 h-4 rounded-full border-2 border-slate-600" 
                            style={{ backgroundColor: color }} 
                        />
                    </Tooltip>
                ))}
            </div>
        )
    );

    return (
        <div className="space-y-3">
            <input type="file" accept="image/*" ref={originalInputRef} className="hidden" onChange={(e) => handleFileChange(e, 'original')} />
            <input type="file" accept="image/*" ref={newModelInputRef} className="hidden" onChange={(e) => handleFileChange(e, 'newModel')} />
            <input type="file" accept="image/*" ref={newModelPoseInputRef} className="hidden" onChange={(e) => handleFileChange(e, 'newModelPose')} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Step 1 */}
                <StagingSection number="1" title="Người mẫu & Trang phục Gốc">
                    <ImageSlot
                        preview={originalImage.preview}
                        onFileDrop={(files) => handleFileChange({ target: { files } }, 'original')}
                        onClear={() => handleClearImage('original')}
                        inputRef={originalInputRef}
                        title="Tải ảnh gốc"
                        icon={User}
                        aspectClass="aspect-[9/16]"
                    />
                </StagingSection>

                {/* Step 2 */}
                <StagingSection number="2" title="Trang phục đã tách" titleAccessory={colorDots}>
                    <div className={cn("w-full aspect-[9/16] rounded-lg border-2 border-slate-700/80 flex items-center justify-center text-slate-500 overflow-hidden bg-slate-900/50", extractedOutfit.url ? 'border-solid' : 'border-dashed')}>
                        {extractedOutfit.isLoading ? (
                            <div className="text-center p-4">
                                <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-8 w-8 mx-auto mb-2 animate-spin"></div>
                                <p className="text-sm text-slate-300 mt-2">AI đang xử lý...</p>
                            </div>
                        ) : extractedOutfit.error ? (
                            <div className="text-center p-4">
                                <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-red-400" />
                                <p className="text-sm text-red-400">{extractedOutfit.error}</p>
                            </div>
                        ) : extractedOutfit.url ? (
                            <img src={extractedOutfit.url} alt="Extracted Outfit" className="h-full w-full object-contain" />
                        ) : (
                             <div className="text-center p-4">
                                <Shirt className="h-8 w-8 mx-auto mb-2" />
                                <span className="text-sm font-semibold">Kết quả tách sẽ hiện ở đây</span>
                            </div>
                        )}
                    </div>
                </StagingSection>
            </div>

            <Button
                variant="ai"
                onClick={handleExtractOutfit}
                disabled={!originalImage.file || extractedOutfit.isLoading}
                className="w-full h-11 text-base gap-2"
            >
                {extractedOutfit.isLoading ? (
                    <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-5 w-5 animate-spin" />
                ) : (
                    <Wand2 className="h-5 w-5" />
                )}
                {extractedOutfit.isLoading ? 'Đang tách...' : 'Tách trang phục'}
            </Button>

            {/* Step 3 */}
            <StagingSection number="3" title="Người mẫu Mới & Dáng điệu">
                <div className="grid grid-cols-2 gap-3">
                    <ImageSlot
                        preview={newModel.preview}
                        onFileDrop={(files) => handleFileChange({ target: { files } }, 'newModel')}
                        onClear={() => handleClearImage('newModel')}
                        inputRef={newModelInputRef}
                        title="Ảnh người mẫu mới"
                        icon={User}
                        aspectClass="aspect-[9/16]"
                    />
                    <ImageSlot
                        preview={newModelPose.preview}
                        onFileDrop={(files) => handleFileChange({ target: { files } }, 'newModelPose')}
                        onClear={() => handleClearImage('newModelPose')}
                        inputRef={newModelPoseInputRef}
                        title="Ảnh tham chiếu Dáng"
                        icon={PersonStanding}
                        aspectClass="aspect-[9/16]"
                    />
                </div>
            </StagingSection>
        </div>
    );
};


const ModeTabButton = ({ value, label, active, onClick, icon: Icon }) => (
    <button
        onClick={() => onClick(value)}
        className="relative flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-semibold transition"
    >
        <span className={cn('z-10 flex items-center', active ? 'text-slate-50' : 'text-slate-400 hover:text-slate-200')}>
            <Icon className="h-4 w-4 inline-block mr-1.5" /> {label}
        </span>
        {active && (
            <motion.div
                className="absolute inset-0 bg-slate-700/50 rounded-md"
                layoutId="activeModeTab"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
        )}
    </button>
);

// --- Product Studio Components ---

const ProductImageSlot = ({ title, optional = false, image, onImageChange, onImageClear }) => {
    const inputRef = useRef(null);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (image.preview && image.preview.startsWith('blob:')) {
                URL.revokeObjectURL(image.preview);
            }
            onImageChange({ file, preview: URL.createObjectURL(file) });
        }
    };

    const handleDrop = (files) => {
        const file = files[0];
        if (file) {
            if (image.preview && image.preview.startsWith('blob:')) {
                URL.revokeObjectURL(image.preview);
            }
            onImageChange({ file, preview: URL.createObjectURL(file) });
        }
    };
    
    const triggerInput = () => inputRef.current?.click();

    return (
        <div className="flex flex-col gap-2">
             <input type="file" accept="image/*" ref={inputRef} className="hidden" onChange={handleFileChange} />
            <p className="font-semibold text-slate-200 text-sm">
                {title}
                {optional && <span className="text-slate-400 font-normal ml-1">(Tùy chọn)</span>}
            </p>
            <div className="relative w-full aspect-[3/4] group">
                {image.preview ? (
                    <>
                        <img src={image.preview} alt={title} className="w-full h-full object-cover rounded-md border-2 border-slate-700" />
                        <button 
                            onClick={onImageClear}
                            className="absolute top-1.5 right-1.5 z-10 p-1 bg-black/50 text-white rounded-full hover:bg-red-600 transition-colors"
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </>
                ) : (
                    <DropZone 
                        onDrop={handleDrop} 
                        onClick={triggerInput}
                        className="w-full h-full flex flex-col items-center justify-center text-center p-4 border-2 border-dashed border-violet-500/50 bg-violet-500/10 rounded-md text-violet-300 cursor-pointer"
                    >
                        <Upload className="h-8 w-8 mb-2" />
                        <p className="text-xs">Kéo & thả hoặc chọn ảnh</p>
                    </DropZone>
                )}
            </div>
             <Button variant="outline" size="sm" onClick={triggerInput} className="w-full">
                {image.preview ? 'Thay đổi ảnh' : 'Tải ảnh lên'}
            </Button>
        </div>
    );
};

const ProductView = () => {
    const { 
        productModelImage, setProductModelImage,
        productImage1, setProductImage1,
        productImage2, setProductImage2,
        productBackgroundImage, setProductBackgroundImage
    } = useWardrobeState();

    const clearImage = (setter, currentImage) => () => {
        if (currentImage.preview && currentImage.preview.startsWith('blob:')) {
            URL.revokeObjectURL(currentImage.preview);
        }
        setter({ file: null, preview: null });
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ProductImageSlot title="Ảnh người mẫu" image={productModelImage} onImageChange={setProductModelImage} onImageClear={clearImage(setProductModelImage, productModelImage)} />
                <ProductImageSlot title="Ảnh sản phẩm 1" image={productImage1} onImageChange={setProductImage1} onImageClear={clearImage(setProductImage1, productImage1)} />
                <ProductImageSlot title="Ảnh sản phẩm 2" optional image={productImage2} onImageChange={setProductImage2} onImageClear={clearImage(setProductImage2, productImage2)} />
                <ProductImageSlot title="Ảnh nền" optional image={productBackgroundImage} onImageChange={setProductBackgroundImage} onImageClear={clearImage(setProductBackgroundImage, productBackgroundImage)} />
            </div>
        </div>
    );
};


const WardrobeColumnInternal = () => {
    const { mode, setMode } = useAppState();

    const renderContent = () => {
        switch (mode) {
            case 'studio':
                return <StagingStation />;
            case 'try-on':
                return <VirtualTryOnView />;
            case 'product':
                 return <ProductView />;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-5">
            <h2 className="tab-section-title">
                <LayoutGrid className="h-6 w-6 text-violet-400" />
                Không gian Dàn dựng
            </h2>
            <div className="bg-slate-900/50 p-1 rounded-lg flex border border-slate-700/50 max-w-md">
                <ModeTabButton value="studio" label="STUDIO" active={mode === 'studio'} onClick={setMode} icon={User} />
                <ModeTabButton value="try-on" label="THỬ ĐỒ" active={mode === 'try-on'} onClick={setMode} icon={Shirt} />
                <ModeTabButton value="product" label="SẢN PHẨM" active={mode === 'product'} onClick={setMode} icon={ShoppingBag} />
            </div>
            <AnimatePresence mode="wait">
                <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                >
                    {renderContent()}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export const WardrobeColumn = memo(WardrobeColumnInternal);