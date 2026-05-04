// @ts-nocheck
import React, { useState, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    SlidersHorizontal, BrainCircuit, Film,
    Smartphone, RectangleHorizontal, User, Lightbulb, Shirt, ShoppingBag, Sparkles as SparklesIcon,
    Wand2, ChevronDown, Infinity
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, SegmentedControl, Select, Label, Input, Textarea, Tooltip, NumberStepper, ProgressBar } from './ui';
import { cn, parseApiError } from '../lib/utils';
import { apiClient } from '../api';
import { useAppState } from '../context/AppStateContext';
import { useWardrobeState } from '../context/WardrobeContext';
import { useGenerationState } from '../context/GenerationContext';

const PreflightCheck = ({ checks }) => (
    <div className="grid grid-cols-3 gap-2 text-center text-xs text-slate-400 border border-slate-700/60 bg-slate-900/40 p-2 rounded-lg">
        {checks.map(check => {
            const Icon = check.icon;
            const isOk = check.isOk;
            return (
                <div key={check.label} className={cn(
                    "flex flex-col items-center justify-center p-1 rounded-md transition-all duration-300",
                    isOk ? 'text-green-300 bg-green-500/10' : 'bg-slate-800/50'
                )}>
                    <Icon className="h-5 w-5 mb-1" />
                    <span>{check.label}</span>
                </div>
            )
        })}
    </div>
);

const GenerationControls = () => {
    const { 
        selectedService, mode, proSettings,
        detailedPrompt, setDetailedPrompt, 
        productBackgroundPrompt, setProductBackgroundPrompt,
        conceptState, setConceptState,
        seed, setSeed,
        numVariations, setNumVariations
    } = useAppState();
    
    const { 
        referenceFile, currentOutfitItems, currentOutfitAccessories,
        newModel, extractedOutfit, newModelPose,
        productModelImage, productImage1, productImage2, productBackgroundImage
    } = useWardrobeState();
    
    const { isGenerating, generationProgress, handleMainGeneration, onVirtualTryOn } = useGenerationState();

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const isStudioReady = mode === 'studio' && !!referenceFile && detailedPrompt.trim() !== '' && currentOutfitAccessories.length > 0;
    const isTryOnReady = mode === 'try-on' && !!newModel.file && !!extractedOutfit.url && detailedPrompt.trim() !== '';
    const isProductReady = mode === 'product' && !!productModelImage.file && !!productImage1.file && detailedPrompt.trim() !== '';

    const isReadyToGenerate = isStudioReady || isTryOnReady || isProductReady;

    const handleSuggestConcept = async () => {
        if (conceptState === 'loading') return;
        setConceptState('loading');
        try {
            let result;
            if (mode === 'studio') {
                if (!referenceFile) {
                    alert("Vui lòng tải ảnh tham chiếu trước.");
                    setConceptState('idle');
                    return;
                }
                result = await apiClient.suggestCreativeConcept(detailedPrompt, referenceFile, currentOutfitItems, currentOutfitAccessories);
                if (result.suggestion) setDetailedPrompt(result.suggestion);
            } else if (mode === 'try-on') {
                if (!newModel.file || !extractedOutfit.url) {
                    alert("Vui lòng tải ảnh người mẫu và tách trang phục trước.");
                    setConceptState('idle');
                    return;
                }
                const response = await fetch(extractedOutfit.url);
                const blob = await response.blob();
                const outfitFile = new File([blob], 'outfit.png', { type: 'image/png' });
                result = await apiClient.suggestTryOnConcept(newModel.file, outfitFile, 'main');
                if (result.concept) setDetailedPrompt(result.concept);
            } else if (mode === 'product') {
                if (!productModelImage.file || !productImage1.file) {
                    alert("Vui lòng tải ảnh người mẫu và sản phẩm trước.");
                    setConceptState('idle');
                    return;
                }
                result = await apiClient.suggestProductConcept(productModelImage.file, productImage1.file, productImage2.file, productBackgroundImage.file);
                if (result.concept) setDetailedPrompt(result.concept);
            }
        } catch (e) {
            alert(parseApiError(e));
        } finally {
            setConceptState('idle');
        }
    };
    
    const finalGenerateHandler = () => {
        if (mode === 'try-on') {
            const conceptPayload = { prompt: detailedPrompt, settings: proSettings };
            onVirtualTryOn(newModel.file, extractedOutfit.url, newModelPose.file, conceptPayload);
        } else if (mode === 'product') {
            if (!productModelImage.file || !productImage1.file) {
                alert("Ảnh người mẫu và sản phẩm chính là bắt buộc.");
                return;
            }

            const accessories = [productImage1, productImage2]
                .filter(img => img && img.file)
                .map(img => ({
                    id: crypto.randomUUID(),
                    file: img.file,
                    previewUrl: img.preview
                }));
                
            const conceptInstructions = detailedPrompt.replace(/CẤM MÔ TẢ BỐI CẢNH:.*?\n/g, '').trim();
            
            if (selectedService === 'aivideoauto') {
                if (productBackgroundImage.file) {
                    alert("Dịch vụ Aivideoauto không hỗ trợ sử dụng ảnh nền riêng trong chế độ Sản phẩm. Vui lòng sử dụng prompt văn bản để mô tả nền hoặc xóa ảnh nền.");
                    return;
                }
                
                const backgroundInstruction = (productBackgroundPrompt && productBackgroundPrompt.trim() !== '')
                    ? `\n- **Background:** ${productBackgroundPrompt}`
                    : '\n- **Background:** A clean, minimalist studio background with soft, professional lighting.';

                const finalPrompt = `
**AI Photoshoot Director Brief:**

**Core Task:** Create a professional product photograph featuring the provided model and product(s).

**Image Analysis (Input):**
- **Image 1 (Model):** This is the person. Their face and identity MUST be preserved with 100% accuracy.
- **Image 2+ (Products):** These are the products to be featured. Integrate them naturally.

**Creative Execution:**
- **Pose:** The model should have a natural, confident pose that effectively showcases the product(s).
- **Scene & Mood:** ${conceptInstructions || 'A modern, chic, and aspirational lifestyle scene.'}
${backgroundInstruction}
`.trim();


                handleMainGeneration(
                    finalPrompt,
                    productModelImage.file,
                    null, // Aivideoauto does not have a dedicated background image slot.
                    accessories
                );
            } else { // 'google' or default service
                let finalPrompt = `
**Nhiệm vụ:** Tạo ảnh quảng cáo sản phẩm chuyên nghiệp.

**Phân tích Hình ảnh Đầu vào:**
1.  **Người mẫu (Ảnh đầu tiên):** Giữ nguyên đặc điểm khuôn mặt và vóc dáng của người mẫu này.
${productBackgroundImage.file ? '2.  **Bối cảnh (Ảnh thứ hai):** Sử dụng hình ảnh này làm nền.' : ''}
3.  **Sản phẩm (Các ảnh còn lại):** Đặt các sản phẩm này vào cảnh.

**Chỉ đạo nghệ thuật:**
${conceptInstructions}
`;
    
                if (!productBackgroundImage.file) {
                    finalPrompt += `\n**Bối cảnh:** ${productBackgroundPrompt || 'Tạo một nền studio tối giản, hiện đại với ánh sáng dịu.'}`;
                }

                handleMainGeneration(
                    finalPrompt,
                    productModelImage.file,
                    productBackgroundImage.file, // Pass background as the "pose" file slot for Google.
                    accessories
                );
            }
        } else { // 'studio' mode
            handleMainGeneration(detailedPrompt);
        }
    };
    
    return (
        <div className="space-y-4">
            <div>
                <div className="flex justify-between items-center mb-2">
                    <Label htmlFor="main-prompt" className="text-base font-bold text-slate-100">Ý tưởng & Prompt</Label>
                    <Tooltip text="Để AI gợi ý concept sáng tạo">
                        <Button variant="ghost" size="sm" onClick={handleSuggestConcept} disabled={conceptState === 'loading'}>
                            {conceptState === 'loading' ? (
                                <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-4 w-4 mr-2 animate-spin" />
                            ) : (
                                <Wand2 className="h-4 w-4 mr-2" />
                            )}
                            Gợi ý
                        </Button>
                    </Tooltip>
                </div>
                <Textarea
                    id="main-prompt"
                    rows={mode === 'product' ? 4 : 6}
                    value={detailedPrompt}
                    onChange={(e) => setDetailedPrompt(e.target.value)}
                    placeholder="VD: một cô gái mặc áo khoác da, đứng trên đường phố Tokyo vào ban đêm..."
                    className="text-base"
                />
            </div>

            {mode === 'product' && (
                <div>
                    <Label htmlFor="bg-prompt" className="text-base font-bold text-slate-100">Prompt cho Nền</Label>
                    <Textarea
                        id="bg-prompt"
                        rows={2}
                        value={productBackgroundPrompt}
                        onChange={(e) => setProductBackgroundPrompt(e.target.value)}
                        placeholder="VD: một studio tối giản với ánh sáng dịu..."
                        className="text-sm mt-2"
                    />
                </div>
            )}

            <div className="border border-slate-700/60 bg-slate-900/40 p-3 rounded-lg">
                <button className="flex items-center justify-between w-full" onClick={() => setIsSettingsOpen(!isSettingsOpen)}>
                    <h4 className="text-base font-semibold text-slate-200">Cài đặt Nâng cao</h4>
                    <ChevronDown className={cn("h-5 w-5 text-slate-400 transition-transform", isSettingsOpen && "rotate-180")} />
                </button>
                <AnimatePresence>
                    {isSettingsOpen && (
                        <motion.div
                            initial={{ height: 0, opacity: 0, marginTop: 0 }}
                            animate={{ height: 'auto', opacity: 1, marginTop: '12px' }}
                            exit={{ height: 0, opacity: 0, marginTop: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="grid grid-cols-2 gap-4 pt-3">
                                <div>
                                    <Label>Seed</Label>
                                    <Input
                                        type="number"
                                        value={seed}
                                        onChange={(e) => setSeed(Number(e.target.value))}
                                        className="mt-1 font-monospace"
                                    />
                                </div>
                                <div>
                                    <Label>Số biến thể</Label>
                                    <NumberStepper min={1} max={4} value={numVariations} onChange={setNumVariations} />
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className="pt-2 space-y-3">
                <Button
                    variant="ai"
                    className={cn(
                        "w-full h-14 text-lg gap-3",
                        isReadyToGenerate && !isGenerating && "generate-button-pulse"
                    )}
                    onClick={finalGenerateHandler}
                    disabled={!isReadyToGenerate || isGenerating}
                >
                    {isGenerating ? (
                        <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-6 w-6 animate-spin" />
                    ) : (
                        <SparklesIcon className="h-6 w-6" />
                    )}
                    <span>{isGenerating ? 'Đang xử lý...' : 'Tạo Ảnh'}</span>
                </Button>
                <AnimatePresence>
                    {isGenerating && (
                        <ProgressBar
                            label="Tiến độ tạo ảnh"
                            progress={(generationProgress.completed / generationProgress.total) * 100}
                        />
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};


const SettingsColumnInternal = () => {
    const {
        selectedService, setSelectedService, aivideoautoModels,
        aspect, setAspect, proSettings, setProSettings, mode, detailedPrompt, flowCookie
    } = useAppState();
    
    const {
        referenceFile, currentOutfitItems, currentOutfitAccessories,
        newModel, extractedOutfit, productModelImage, productImage1
    } = useWardrobeState();

    const handleProSettingsChange = (field, value) => {
        setProSettings(prev => ({ ...prev, [field]: value }));
    };

    const preflightChecks = {
        studio: [
            { label: "Ảnh tham chiếu", icon: User, isOk: !!referenceFile },
            { label: "Ý tưởng", icon: Lightbulb, isOk: detailedPrompt.trim() !== '' },
            { label: "Trang phục", icon: Shirt, isOk: currentOutfitAccessories.length > 0 },
        ],
        'try-on': [
            { label: "Người mẫu Mới", icon: User, isOk: !!newModel.file },
            { label: "Trang phục", icon: Shirt, isOk: !!extractedOutfit.url },
            { label: "Ý tưởng", icon: Lightbulb, isOk: detailedPrompt.trim() !== '' },
        ],
        product: [
            { label: "Người mẫu", icon: User, isOk: !!productModelImage.file },
            { label: "Sản phẩm", icon: ShoppingBag, isOk: !!productImage1.file },
            { label: "Ý tưởng", icon: Lightbulb, isOk: detailedPrompt.trim() !== '' },
        ],
    };

    return (
        <Card className="flex flex-col flex-1 column-glow">
            <CardHeader>
                <CardTitle className="column-title"><SlidersHorizontal className="h-5 w-5 text-cyan-400" />Bảng Điều Khiển</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col min-h-0 p-4">
                <div className="flex-1 space-y-4 overflow-y-auto pr-2">
                     <div className="space-y-4">
                        <SegmentedControl
                            label="Tỉ lệ ảnh"
                            options={[
                                { label: "9:16", value: "9:16", icon: Smartphone },
                                { label: "16:9", value: "16:9", icon: RectangleHorizontal }
                            ]}
                            value={aspect}
                            onChange={setAspect}
                        />
                         <SegmentedControl
                            label="Dịch vụ AI"
                            options={[
                                { label: "Google", value: "google", icon: BrainCircuit },
                                { label: "Aivideoauto", value: "aivideoauto", icon: Film },
                                { label: "Google Flow", value: "google-flow", icon: Infinity }
                            ]}
                            value={selectedService}
                            onChange={setSelectedService}
                        />
                        {selectedService === 'google-flow' && !flowCookie && (
                            <div className="mt-2 p-2 bg-yellow-500/10 border border-yellow-500/30 rounded-md">
                                <p className="text-xs text-yellow-200 mb-1 font-semibold">
                                    Cần có Cookie để sử dụng Google Flow.
                                </p>
                                <p className="text-xs text-slate-400">
                                    Vui lòng truy cập <a href="https://labs.google/fx/tools/flow" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">labs.google/fx/tools/flow</a> để lấy cookie và dán vào phần Cài đặt.
                                </p>
                            </div>
                        )}
                    </div>

                    <AnimatePresence>
                    {selectedService === 'aivideoauto' && (
                        <motion.div
                             initial={{ height: 0, opacity: 0 }}
                             animate={{ height: 'auto', opacity: 1 }}
                             exit={{ height: 0, opacity: 0 }}
                             transition={{ duration: 0.3, ease: "easeInOut" }}
                             className="overflow-hidden space-y-3"
                        >
                            <div>
                                <Label>Model (Ảnh)</Label>
                                <Select 
                                className="mt-1" 
                                value={proSettings.aivideoautoModel} 
                                onChange={(e) => handleProSettingsChange('aivideoautoModel', e.target.value)}
                                disabled={aivideoautoModels.length === 0}
                                >
                                <option value="" disabled>-- Chọn Model Ảnh --</option>
                                {aivideoautoModels
                                    .filter(model => model.withSubject === true) // chỉ giữ model có withSubject = true
                                    .map(model => (
                                    <option key={model.model} value={model.model}>
                                        {model.name}
                                    </option>
                                ))}
                                </Select>
                                {aivideoautoModels.length === 0 && <p className="text-xs text-yellow-400 mt-1">Không có model ảnh. Vui lòng kiểm tra Access Token trong Cài đặt.</p>}
                            </div>
                        </motion.div>
                    )}
                    </AnimatePresence>
                    
                    <div className="border-t border-slate-800/50 pt-4 space-y-2">
                        <Label className="text-sm font-semibold text-slate-200">Hệ thống Kiểm duyệt</Label>
                        <PreflightCheck checks={preflightChecks[mode]} />
                    </div>
                </div>

                 <div className="pt-4 border-t border-slate-700/60 bg-slate-900/20 -mx-4 px-4 pb-0">
                    <GenerationControls />
                </div>
            </CardContent>
        </Card>
    );
};

export const SettingsColumn = memo(SettingsColumnInternal);