// @ts-nocheck
import { useState, useRef, useEffect, useCallback } from 'react';
import { apiClient } from '../api';
import { parseApiError, cropImage } from '../lib/utils';
import { defaultVideoPrompt } from '../lib/constants';
import { GeneratedImage, GeneratedVideo, GenerateImagePayload, GenerateVideoPayload, ApiService, CurrentAccessoryItem, ProSettings } from '../types';
import { useAppState } from '../context/AppStateContext';
import { useWardrobeState } from '../context/WardrobeContext';

export const useGeneration = () => {
    const { 
        selectedService, aivideoautoAccessToken, aivideoautoVideoModels, flowCookie,
        proSettings, aspect, numVariations, detailedPrompt
    } = useAppState();
    
    const { 
        referenceFile, 
        poseReferenceFile, 
        currentOutfitAccessories,
        newModel, 
        extractedOutfit, 
        newModelPose
    } = useWardrobeState();
    
    const [genImages, setGenImages] = useState<GeneratedImage[]>([]);
    const [genVideos, setGenVideos] = useState<GeneratedVideo[]>([]);
    const [storyboardItems, setStoryboardItems] = useState<(GeneratedImage & { videoPrompt: string; isSuggestingPrompt?: boolean; })[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generationProgress, setGenerationProgress] = useState({ completed: 0, total: 0 });
    const [isBatchGeneratingVideos, setIsBatchGeneratingVideos] = useState(false);
    const [videoProgress, setVideoProgress] = useState({ completed: 0, total: 0 });
    const [newlyFinishedVideoId, setNewlyFinishedVideoId] = useState<string | null>(null);

    // Direct Video State
    const [directVideoImages, setDirectVideoImages] = useState([]); // {id, file, preview}
    const [selectedDirectVideoImageIds, setSelectedDirectVideoImageIds] = useState(new Set());
    const [isSuggestingAllPrompts, setIsSuggestingAllPrompts] = useState(false);

    // Cleanup blob URLs on unmount
    const genImagesRef = useRef(genImages);
    const genVideosRef = useRef(genVideos);
    const directVideoImagesRef = useRef(directVideoImages);
    useEffect(() => {
        genImagesRef.current = genImages;
        genVideosRef.current = genVideos;
        directVideoImagesRef.current = directVideoImages;
        return () => {
            genImagesRef.current.forEach(i => {
                if (i.url && i.url.startsWith('blob:')) {
                    URL.revokeObjectURL(i.url);
                }
            });
            genVideosRef.current.forEach(v => {
                if (v.url && v.url.startsWith('blob:')) {
                    URL.revokeObjectURL(v.url);
                }
            });
            directVideoImagesRef.current.forEach(img => {
                if (img.preview && img.preview.startsWith('blob:')) {
                    URL.revokeObjectURL(img.preview);
                }
            });
        };
    }, [genImages, genVideos, directVideoImages]);
    
    const startImageGeneration = async (payload: GenerateImagePayload, numVariations: number, overridePrompts?: string[]) => {
        setIsGenerating(true);
        setGenerationProgress({ completed: 0, total: numVariations });
        
        const pendingImages = Array.from({ length: numVariations }, (_, i) => ({
            id: crypto.randomUUID(),
            url: "",
            aspect: payload.aspect,
            style: payload.style,
            prompt: overridePrompts ? overridePrompts[i] : payload.prompt,
            status: "pending",
        }));
        setGenImages(prev => [...pendingImages, ...prev]);

        for (let i = 0; i < numVariations; i++) {
            const pendingImg = pendingImages[i];
            const currentPayload = { ...payload };
            if (overridePrompts) {
                currentPayload.prompt = overridePrompts[i];
            }
            
            try {
                // Generate the raw image from the API dispatcher
                const rawImageUrl = await apiClient.generateImage(currentPayload);
                // Automatically crop the image to the selected aspect ratio
                const croppedImageUrl = await cropImage(rawImageUrl, payload.aspect);
                
                setGenImages(current =>
                    current.map(img => img.id === pendingImg.id ? { ...img, status: "done", url: croppedImageUrl } : img)
                );
            } catch (e) {
                console.error(e);
                setGenImages(current =>
                    current.map(img => img.id === pendingImg.id ? { ...img, status: "error", errorMessage: parseApiError(e) } : img)
                );
            }
            setGenerationProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
        }
        setIsGenerating(false);
    };

    const handleMainGeneration = (
        prompt: string, 
        refOverride?: File, 
        poseOverride?: File, 
        accOverride?: CurrentAccessoryItem[]
    ) => {
        const payload: GenerateImagePayload = {
            prompt,
            aspect,
            style: proSettings.style,
            referenceFile: refOverride || referenceFile,
            poseReferenceFile: poseOverride || poseReferenceFile,
            accessoryItems: accOverride || currentOutfitAccessories,
            service: selectedService,
            aivideoautoModel: proSettings.aivideoautoModel,
            aivideoautoAccessToken: aivideoautoAccessToken,
        };
        
        if (!payload.referenceFile) {
            alert("Ảnh tham chiếu là bắt buộc để tạo ảnh.");
            return;
        }

        startImageGeneration(payload, numVariations);
    };

    const startVirtualTryOnGeneration = async (
        newModelFile: File | null,
        extractedOutfitUrl: string,
        newModelPoseFile?: File | null,
        conceptPayload?: { prompt: string; settings: ProSettings } | null
    ) => {
        if (!newModelFile) {
            console.error("startVirtualTryOnGeneration called without a newModelFile.");
            setIsGenerating(false);
            return;
        }
        setIsGenerating(true);
        setGenerationProgress({ completed: 0, total: numVariations });

        const pendingImages: GeneratedImage[] = Array.from({ length: numVariations }, (_, i) => ({
            id: crypto.randomUUID(),
            url: "",
            aspect: aspect,
            style: conceptPayload ? conceptPayload.settings.style : 'Cinematic Still',
            prompt: `Virtual Try-On variation ${i + 1}`,
            status: "pending",
        }));
        setGenImages(prev => [...pendingImages, ...prev]);

        try {
            const response = await fetch(extractedOutfitUrl);
            const blob = await response.blob();
            const extractedOutfitFile = new File([blob], "outfit.png", { type: "image/png" });
            const accessoryItemForOutfit: CurrentAccessoryItem = { id: 'outfit-image', file: extractedOutfitFile, previewUrl: extractedOutfitUrl };

            if (selectedService === 'aivideoauto') {
                if (!proSettings.aivideoautoModel || !aivideoautoAccessToken) {
                    throw new Error("Mô hình và access token của Aivideoauto là bắt buộc cho chế độ Thử đồ.");
                }

                const buildAivideoautoPrompt = () => {
                     const sceneAndMood = conceptPayload?.prompt || "a photorealistic image of the model wearing the provided outfit";
                     const settings = conceptPayload?.settings;
                     const artisticDirection = `
                        **Artistic Direction:**
                        - **Scene, Mood:** ${sceneAndMood}
                        - **Style:** ${settings?.style}
                        - **Camera Angle:** ${settings?.cameraAngle}
                     `;
                     return `
                        **Virtual Try-On Task:**
                        1.  **Identity (CRITICAL):** Replicate the person's face from the **first image** (new model) with 100% accuracy.
                        2.  **Outfit (CRITICAL):** Dress the person in the outfit from the accessory image (extracted outfit).
                        3.  **Pose:** If a pose reference image is provided, use its pose. Otherwise, create a natural pose based on the artistic direction.
                        ${artisticDirection}
                    `.trim().replace(/^\s*[\r\n]/gm, '');
                };


                for (let i = 0; i < numVariations; i++) {
                    const pendingImg = pendingImages[i];
                    const payload: GenerateImagePayload = {
                        prompt: `${buildAivideoautoPrompt()}, variation ${i + 1}`,
                        aspect,
                        style: conceptPayload?.settings.style || "Cinematic Still",
                        referenceFile: newModelFile,
                        poseReferenceFile: newModelPoseFile,
                        accessoryItems: [accessoryItemForOutfit],
                        service: 'aivideoauto',
                        aivideoautoModel: proSettings.aivideoautoModel,
                        aivideoautoAccessToken,
                    };

                    try {
                        const rawImageUrl = await apiClient.generateImage(payload);
                        const croppedImageUrl = await cropImage(rawImageUrl, aspect);
                        setGenImages(current => current.map(img => img.id === pendingImg.id ? { ...img, status: "done", url: croppedImageUrl } : img));
                    } catch (e) {
                        console.error(e);
                        setGenImages(current => current.map(img => img.id === pendingImg.id ? { ...img, status: "error", errorMessage: parseApiError(e) } : img));
                    }
                    setGenerationProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
                }

            } else { // service === 'google'
                if (!conceptPayload) {
                    throw new Error("Concept payload is required for Google Virtual Try-On.");
                }

                const { prompt: sceneAndMood, settings } = conceptPayload;
                
                const poseInstruction = newModelPoseFile
                    ? `**Pose Reference (Second Image):** Replicate the *exact pose* from this image. Ignore the identity and clothing of the person in it.`
                    : `**Pose Instruction (Text):** Create a natural, confident pose that fits the scene and outfit.`;

                const finalPrompt = `
You are an expert AI Art Director specializing in virtual fashion. Your task is to create a high-quality, photorealistic image based on the provided assets.

**PRIMARY GOAL: IMAGE FIDELITY**
1.  **FACE (CRITICAL):** Replicate the face from the **first input image (New Model)** with 100% accuracy. All facial features must be perfectly preserved. This is your most important task.
2.  **OUTFIT (CRITICAL):** Dress the model in the *exact* outfit from the provided **accessory image**.
3.  **POSE:** ${poseInstruction}

**SECONDARY GOAL: ARTISTIC DIRECTION**
Place the model in the following scene, paying attention to the mood and style.
- **Scene & Mood:** ${sceneAndMood}
- **Overall Style:** ${settings.style}
- **Camera Angle:** ${settings.cameraAngle}

**TECHNICAL SPECIFICATIONS**
- The final image must be a high-resolution, professional-quality photograph.
- The composition must be a **${aspect === '16:9' ? '16:9 Landscape' : '9:16 Portrait'}** frame.
`;
                for (let i = 0; i < numVariations; i++) {
                    const payload: GenerateImagePayload = {
                        prompt: finalPrompt,
                        aspect: aspect,
                        style: settings.style,
                        referenceFile: newModelFile,
                        poseReferenceFile: newModelPoseFile,
                        accessoryItems: [accessoryItemForOutfit],
                        service: 'google',
                    };
            
                    const pendingImg = pendingImages[i];
                    try {
                        const rawImageUrl = await apiClient.generateImage(payload);
                        const croppedImageUrl = await cropImage(rawImageUrl, aspect);
                        setGenImages(current => current.map(img => img.id === pendingImg.id ? { ...img, status: "done", url: croppedImageUrl } : img));
                    } catch (e) {
                        console.error(e);
                        setGenImages(current => current.map(img => img.id === pendingImg.id ? { ...img, status: "error", errorMessage: parseApiError(e) } : img));
                    }
                    setGenerationProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
                }
            }
        } catch (e) {
            console.error("Error in virtual try-on setup:", e);
            setGenImages(current => current.map(img => pendingImages.some(p => p.id === img.id) ? { ...img, status: "error", errorMessage: "Lỗi chuẩn bị: " + parseApiError(e)} : img ));
        }

        setIsGenerating(false);
    };

    const createVideoFromImage = async (image: GeneratedImage, customPrompt: string, options: { service: ApiService; aivideoautoModel?: string; aivideoautoAccessToken?: string; aivideoautoMode?: 'fast' | 'quality'; aivideoautoRatio?: string; aivideoautoResolution?: '720p'; }, existingVideoId: string | null = null) => {
        const vId = existingVideoId || crypto.randomUUID();
        const { service, aivideoautoModel, aivideoautoAccessToken, aivideoautoMode, aivideoautoRatio, aivideoautoResolution } = options;
        
        const videoState: GeneratedVideo = {
            id: vId,
            url: "",
            fromImageId: image.id,
            status: "pending",
            selected: false,
            aspect: image.aspect,
            service: service,
            aivideoautoModel: aivideoautoModel,
            aivideoautoMode,
            aivideoautoRatio,
            aivideoautoResolution,
            progressStatus: "Đang khởi tạo...",
            progress: 0,
        };

        if (existingVideoId) {
            setGenVideos(prev => prev.map(v => v.id === vId ? videoState : v));
        } else {
            setGenVideos(prev => [videoState, ...prev]);
        }

        const handleStatusUpdate = (statusData: any) => {
            if (!statusData || !statusData.status) return;

            const statusMap = {
                'MEDIA_GENERATION_STATUS_PENDING': 'Yêu cầu đã gửi, đang chờ xử lý.',
                'MEDIA_GENERATION_STATUS_ACTIVE': 'Tác vụ đã được kích hoạt.',
                'MEDIA_GENERATION_STATUS_PROCESSING': 'AI đang render video, vui lòng đợi.',
            };
            const message = statusMap[statusData.status] || 'Đang xử lý...';
            
            setGenVideos(prev => 
                prev.map(v => v.id === vId ? { ...v, progressStatus: message } : v)
            );
        };

        // Simulation Interval to provide visual feedback
        // Videos typically take 30-90s. We simulate progress up to 95%.
        const progressInterval = setInterval(() => {
             setGenVideos(prev => prev.map(v => {
                 if (v.id === vId && v.status === 'pending') {
                     // Increment logic: Fast at first, slower later
                     const current = v.progress || 0;
                     let increment = 1.5; 
                     if (current > 30) increment = 0.8;
                     if (current > 70) increment = 0.3;
                     if (current > 90) increment = 0.05; // Very slow near the end
                     
                     const next = Math.min(current + increment, 95); // Cap at 95% until actually done
                     return { ...v, progress: next };
                 }
                 return v;
             }));
        }, 500);

        try {
            let finalPrompt = customPrompt;
            // For Google video, automatically expand the prompt to follow the system.
            if (service === 'google') {
                const { script } = await apiClient.generateVideoScriptFromImageAndPrompt(image.url, customPrompt);
                finalPrompt = script; // Use the structured prompt
            }

            const payload: GenerateVideoPayload = { 
                prompt: finalPrompt, 
                sourceImage: image, 
                aspect: image.aspect,
                service,
                aivideoautoModel,
                aivideoautoAccessToken,
                aivideoautoMode,
                aivideoautoRatio,
                aivideoautoResolution,
                flowCookie, // Pass the flow cookie
            };
            
            const videoBlobUrl = await apiClient.generateVideo(payload, handleStatusUpdate);

            clearInterval(progressInterval);
            setGenVideos(prev => prev.map(v => v.id === vId ? { ...v, status: "done", url: videoBlobUrl, progress: 100, progressStatus: undefined } : v));
            setNewlyFinishedVideoId(vId);
        } catch (e) {
            console.error(e);
            clearInterval(progressInterval);
            setGenVideos(prev => prev.map(v => v.id === vId ? { ...v, status: "error", errorMessage: parseApiError(e), progressStatus: undefined, progress: 0 } : v));
        }
    };

    const createBatchVideos = async (images: GeneratedImage[], prompt: string | string[], options: { service: ApiService; aivideoautoModel?: string; aivideoautoAccessToken?: string; aivideoautoMode?: 'fast' | 'quality'; aivideoautoRatio?: string; aivideoautoResolution?: '720p'; }) => {
        setIsBatchGeneratingVideos(true);
        const totalVideos = images.length;
        setVideoProgress({ completed: 0, total: totalVideos });
    
        const videoPromises = images.map((img, index) => {
            const customPrompt = Array.isArray(prompt)
                ? (prompt[index] || defaultVideoPrompt)
                : (prompt || defaultVideoPrompt);
            
            return createVideoFromImage(img, customPrompt, options)
                .then(() => {
                    setVideoProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
                })
                .catch(err => {
                    console.error(`Tạo video cho ảnh ${img.id} thất bại:`, err);
                    setVideoProgress(prev => ({ ...prev, completed: prev.completed + 1 }));
                });
        });
    
        await Promise.all(videoPromises);
    
        setIsBatchGeneratingVideos(false);
    };

    const handleUpscaleImage = async (imageId: string) => {
        const imageToUpscale = genImages.find(img => img.id === imageId);
        if (!imageToUpscale || imageToUpscale.status !== 'done') return;

        setGenImages(current =>
            current.map(img => img.id === imageId ? { ...img, status: 'upscaling' } : img)
        );

        try {
            const upscaledImageUrl = await apiClient.upscaleImage(imageToUpscale.url);
            const croppedUpscaledUrl = await cropImage(upscaledImageUrl, imageToUpscale.aspect);
            
            setGenImages(current =>
                current.map(img => img.id === imageId ? { ...img, status: 'done', url: croppedUpscaledUrl, isUpscaled: true } : img)
            );
        } catch (e) {
            console.error(e);
            setGenImages(current =>
                current.map(img => img.id === imageId ? { ...img, status: 'error', errorMessage: parseApiError(e) } : img)
            );
        }
    };

    const deleteOne = (id: string) => {
        setGenImages(prev => prev.filter(x => x.id !== id));
        setStoryboardItems(prev => prev.filter(item => item.id !== id));
    };

    const deleteVideo = (id: string) => {
        setGenVideos(prev => {
            const videoToRemove = prev.find(v => v.id === id);
            if (videoToRemove && videoToRemove.url && videoToRemove.url.startsWith('blob:')) {
                URL.revokeObjectURL(videoToRemove.url);
            }
            return prev.filter(x => x.id !== id);
        });
    };

    const toggleSelectVideo = (id: string, all: boolean = false) => {
         if (all) {
            const doneVideos = genVideos.filter(v => v.status === 'done');
            if (doneVideos.length === 0) return;
            const allSelected = doneVideos.every(v => v.selected);
            setGenVideos(prev => prev.map(v => 
                v.status === 'done' ? { ...v, selected: !allSelected } : v
            ));
        } else {
            setGenVideos(prev => prev.map(x => x.id === id ? { ...x, selected: !x.selected } : x));
        }
    };

    const retryVideoGeneration = (videoToRetry: GeneratedVideo) => {
        const sourceImage = genImages.find(img => img.id === videoToRetry.fromImageId);
        if (!sourceImage) {
            setGenVideos(prev => prev.map(v => v.id === videoToRetry.id ? { ...v, errorMessage: "Lỗi: Không tìm thấy ảnh nguồn." } : v));
            return;
        }
        if (videoToRetry.url?.startsWith('blob:')) URL.revokeObjectURL(videoToRetry.url);
        
        const promptForRetry = defaultVideoPrompt;
        const videoOptions = {
            service: videoToRetry.service,
            aivideoautoModel: videoToRetry.aivideoautoModel,
            aivideoautoAccessToken: aivideoautoAccessToken,
            aivideoautoMode: videoToRetry.aivideoautoMode,
            aivideoautoRatio: videoToRetry.aivideoautoRatio,
            aivideoautoResolution: videoToRetry.aivideoautoResolution,
        };

        createVideoFromImage(sourceImage, promptForRetry, videoOptions, videoToRetry.id);
    };

    const toggleSelectAllImages = () => {
        const doneImages = genImages.filter(img => img.status === 'done');
        if (storyboardItems.length === doneImages.length && doneImages.length > 0) {
            setStoryboardItems([]);
        } else {
            setStoryboardItems(doneImages.map(img => ({ ...img, videoPrompt: defaultVideoPrompt })));
        }
    };

    const deleteSelected = () => {
        const selectedImageIds = new Set(storyboardItems.map(i => i.id));
        const selectedVideoIds = new Set(genVideos.filter(v => v.selected).map(v => v.id));

        genVideos.forEach(v => {
            if (selectedVideoIds.has(v.id) && v.url && v.url.startsWith('blob:')) {
                URL.revokeObjectURL(v.url);
            }
        });

        setGenImages(prev => prev.filter(i => !selectedImageIds.has(i.id)));
        setGenVideos(prev => prev.filter(v => !selectedVideoIds.has(v.id)));
        setStoryboardItems([]);
    };

    const clearStoryboard = () => {
        setStoryboardItems([]);
    };
    
    // --- Direct Video Handlers ---
    const handleDirectVideoImagesChange = useCallback((files) => {
        const newImages = Array.from(files).map(file => {
            const id = crypto.randomUUID();
            return { id, file, preview: URL.createObjectURL(file) };
        });
        setDirectVideoImages(prev => [...prev, ...newImages]);
        setSelectedDirectVideoImageIds(prev => {
            const newSet = new Set(prev);
            newImages.forEach(img => newSet.add(img.id));
            return newSet;
        });
    }, []);

    const handleClearDirectVideoImage = useCallback((id) => {
        setDirectVideoImages(prev => {
            const imageToRemove = prev.find(img => img.id === id);
            if (imageToRemove && imageToRemove.preview.startsWith('blob:')) {
                URL.revokeObjectURL(imageToRemove.preview);
            }
            return prev.filter(img => img.id !== id);
        });
        setSelectedDirectVideoImageIds(prev => {
            const newSet = new Set(prev);
            newSet.delete(id);
            return newSet;
        });
    }, []);

    const handleToggleDirectVideoImageSelection = useCallback((id) => {
        setSelectedDirectVideoImageIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    }, []);
    
    const handleToggleAllDirectVideoImages = useCallback(() => {
        setSelectedDirectVideoImageIds(prev => {
            const allIds = directVideoImages.map(img => img.id);
            const allSelected = directVideoImages.length > 0 && prev.size === directVideoImages.length;
            return allSelected ? new Set() : new Set(allIds);
        });
    }, [directVideoImages]);

    const handleClearSelectedDirectVideoImages = useCallback(() => {
        if (selectedDirectVideoImageIds.size === 0) return;
        setDirectVideoImages(prev => {
            return prev.filter(img => {
                if (selectedDirectVideoImageIds.has(img.id)) {
                    if (img.preview?.startsWith('blob:')) URL.revokeObjectURL(img.preview);
                    return false;
                }
                return true;
            });
        });
        setSelectedDirectVideoImageIds(new Set());
    }, [selectedDirectVideoImageIds]);

    const handleDirectVideoGeneration = useCallback(() => {
        const selectedImages = directVideoImages.filter(img => selectedDirectVideoImageIds.has(img.id));
        if (selectedImages.length === 0) return;

        const imagesForStoryboard = selectedImages.map(img => ({
            id: img.id,
            url: img.preview,
            aspect: aspect,
            style: 'Cinematic Still',
            prompt: `Uploaded Image: ${img.file.name}`,
            status: 'done',
            originalFile: img.file,
            videoPrompt: defaultVideoPrompt,
        }));

        setStoryboardItems(prev => {
            const existingIds = new Set(prev.map(item => item.id));
            const newItems = imagesForStoryboard.filter(item => !existingIds.has(item.id));
            return [...prev, ...newItems];
        });
        
        setSelectedDirectVideoImageIds(new Set());
    }, [directVideoImages, selectedDirectVideoImageIds, aspect]);

    const handleDownloadStoryboard = useCallback(async () => {
        if (storyboardItems.length === 0) return;
        const download = (url, filename) => {
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        };
        for (let i = 0; i < storyboardItems.length; i++) {
            download(storyboardItems[i].url, `storyboard_scene_${i + 1}.png`);
            await new Promise(resolve => setTimeout(resolve, 300));
        }
    }, [storyboardItems]);

    const handleUpdateStoryboardPrompt = useCallback((id: string, prompt: string) => {
        setStoryboardItems(prev =>
            prev.map(item => item.id === id ? { ...item, videoPrompt: prompt } : item)
        );
    }, []);

    const handleAiSuggestSinglePrompt = useCallback(async (id: string) => {
        const item = storyboardItems.find(i => i.id === id);
        if (!item) return;

        setStoryboardItems(prev => prev.map(i => i.id === id ? { ...i, isSuggestingPrompt: true } : i));
        try {
            const { script } = await apiClient.generateVideoScriptFromImageAndPrompt(item.url, item.videoPrompt || 'một cảnh quay điện ảnh');
            if (script) handleUpdateStoryboardPrompt(id, script);
        } catch (e) {
            alert(parseApiError(e));
        } finally {
            setStoryboardItems(prev => prev.map(i => i.id === id ? { ...i, isSuggestingPrompt: false } : i));
        }
    }, [storyboardItems, handleUpdateStoryboardPrompt]);

    const handleAiSuggestAllPrompts = useCallback(async () => {
        if (storyboardItems.length === 0) return;
        setIsSuggestingAllPrompts(true);
        try {
            alert("AI đang tạo kịch bản cho tất cả các cảnh. Quá trình có thể mất một chút thời gian.");
            const { prompts } = await apiClient.generateStoryboardPrompts(detailedPrompt, storyboardItems);
            if (!prompts || prompts.length !== storyboardItems.length) throw new Error("AI không thể tạo đủ kịch bản.");
            setStoryboardItems(prev =>
                prev.map((item, index) => ({ ...item, videoPrompt: prompts[index] || defaultVideoPrompt }))
            );
        } catch (error) {
            alert(parseApiError(error));
        } finally {
            setIsSuggestingAllPrompts(false);
        }
    }, [storyboardItems, detailedPrompt]);


    return {
        genImages,
        genVideos,
        storyboardItems,
        setStoryboardItems,
        isGenerating,
        generationProgress,
        isBatchGeneratingVideos,
        videoProgress,
        newlyFinishedVideoId,
        setNewlyFinishedVideoId,
        handleMainGeneration,
        startImageGeneration,
        onVirtualTryOn: startVirtualTryOnGeneration,
        createVideoFromImage,
        createBatchVideos,
        handleUpscaleImage,
        deleteOne,
        deleteVideo,
        toggleSelectVideo,
        retryVideoGeneration,
        toggleSelectAllImages,
        deleteSelected,
        handleDownloadStoryboard,
        clearStoryboard,
        // Direct Video
        directVideoImages,
        selectedDirectVideoImageIds,
        handleDirectVideoImagesChange,
        handleClearDirectVideoImage,
        handleToggleDirectVideoImageSelection,
        handleDirectVideoGeneration,
        handleToggleAllDirectVideoImages,
        handleClearSelectedDirectVideoImages,
        // Storyboard AI
        isSuggestingAllPrompts,
        handleUpdateStoryboardPrompt,
        handleAiSuggestSinglePrompt,
        handleAiSuggestAllPrompts,
    };
};