// @ts-nocheck
import React, { useRef, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ReactSketchCanvas } from 'react-sketch-canvas';
import { Button, Slider, Tooltip, Label, Textarea } from './ui';
import { Undo, Trash2, Wand2, Sparkles } from 'lucide-react';
import { base64ToFile, parseApiError, cn } from '../lib/utils';
import { apiClient } from '../api';
import debounce from 'lodash.debounce';

export const PoseSketcher = ({ onSketchUpdate, aspect }) => {
    const canvasRef = useRef(null);
    const [brushRadius, setBrushRadius] = useState(4);
    const [posePrompt, setPosePrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState('');
    const [backgroundImageUrl, setBackgroundImageUrl] = useState('');

    const aspectClass = aspect === '9:16' ? 'aspect-[9/16]' : (aspect === '2:1' ? 'aspect-[2/1]' : 'aspect-[16/9]');

    // Use a ref to hold the latest onSketchUpdate callback.
    // This prevents re-creating the debounced function every time the parent re-renders,
    // which was causing the canvas to feel unresponsive.
    const onSketchUpdateRef = useRef(onSketchUpdate);
    useEffect(() => {
        onSketchUpdateRef.current = onSketchUpdate;
    }, [onSketchUpdate]);

    const debouncedOnUpdate = useCallback(
        debounce(async (canvas) => {
            if (!canvas) return;

            try {
                const paths = await canvas.getPaths();
                
                // If there are no user strokes AND no background image, the canvas is empty.
                if (paths.length === 0 && !backgroundImageUrl) {
                    onSketchUpdateRef.current(null, null);
                    return;
                }
                
                // Export the image (includes strokes and background)
                const dataUrl = await canvas.exportImage('png');
                const file = base64ToFile({ data: dataUrl, name: 'pose-sketch.png', type: 'image/png' });
                onSketchUpdateRef.current(file, dataUrl);

            } catch (error) {
                console.warn("Lỗi xuất ảnh phác thảo (có thể bỏ qua):", error);
                onSketchUpdateRef.current(null, null);
            }
        }, 300),
        [backgroundImageUrl] // Re-create debounce handler only when background changes
    );
    
    useEffect(() => {
        // Cleanup debounced function on unmount
        return () => {
            debouncedOnUpdate.cancel();
        }
    }, [debouncedOnUpdate]);

    const handleStroke = () => {
        debouncedOnUpdate(canvasRef.current);
    };

    const handleUndo = () => {
        canvasRef.current?.undo();
        debouncedOnUpdate(canvasRef.current);
    };

    const handleClear = () => {
        // Clear both the user's strokes and the AI background
        canvasRef.current?.clearCanvas();
        setBackgroundImageUrl('');
        onSketchUpdateRef.current(null, null);
    };
    
    const handleGeneratePoseSketch = async () => {
        if (!posePrompt.trim()) return;
        setIsGenerating(true);
        setError('');
        try {
            const imageUrl = await apiClient.generatePoseSketchFromText(posePrompt);
            
            canvasRef.current?.clearCanvas();
            setBackgroundImageUrl(imageUrl);
            
            const file = base64ToFile({ data: imageUrl, name: 'pose-sketch-ai.png', type: 'image/png' });
            onSketchUpdateRef.current(file, imageUrl);
        } catch (e) {
            setError(parseApiError(e));
        } finally {
            setIsGenerating(false);
        }
    };

    const handleGenerateVariation = async () => {
        if (!posePrompt.trim() || !backgroundImageUrl) return;
        setIsGenerating(true);
        setError('');
        try {
            const imageUrl = await apiClient.refinePoseSketch(posePrompt, backgroundImageUrl);

            canvasRef.current?.clearCanvas();
            setBackgroundImageUrl(imageUrl);
            const file = base64ToFile({ data: imageUrl, name: 'pose-sketch-ai-variation.png', type: 'image/png' });
            onSketchUpdateRef.current(file, imageUrl);
        } catch (e) {
            setError(parseApiError(e));
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="w-full flex flex-col gap-2">
            <ReactSketchCanvas
                ref={canvasRef}
                className={cn("w-full bg-slate-800/50 rounded-lg", aspectClass)}
                strokeWidth={brushRadius}
                strokeColor="#E0E6F1"
                canvasColor="rgba(13, 12, 34, 0)"
                onStroke={handleStroke}
                backgroundImage={backgroundImageUrl}
                preserveBackgroundImageAspectRatio="xMidYMid meet"
            />
            <div className="flex items-center gap-2">
                <Tooltip text="Hoàn tác">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleUndo} disabled={isGenerating}><Undo className="h-4 w-4" /></Button>
                </Tooltip>
                <Tooltip text="Xóa hết">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={handleClear} disabled={isGenerating}><Trash2 className="h-4 w-4" /></Button>
                </Tooltip>
                <div className="flex-1">
                    <Slider 
                        min="1" max="20" 
                        value={brushRadius}
                        onChange={(e) => setBrushRadius(parseInt(e.target.value, 10))}
                        disabled={isGenerating}
                    />
                </div>
            </div>
            <div className="space-y-3 pt-2">
                <Label htmlFor="pose-prompt" className="font-semibold">Trợ lý Dáng điệu AI</Label>
                <Textarea
                    id="pose-prompt"
                    rows={2}
                    value={posePrompt}
                    onChange={(e) => setPosePrompt(e.target.value)}
                    placeholder="VD: người đang chạy, ngồi bắt chéo chân, một người đang nhảy múa..."
                    disabled={isGenerating}
                    className="text-base resize-none"
                />
                <Button
                    variant={backgroundImageUrl ? "secondary" : "ai"}
                    className="w-full h-11 gap-2 text-base font-bold transition-colors duration-300"
                    onClick={backgroundImageUrl ? handleGenerateVariation : handleGeneratePoseSketch}
                    disabled={isGenerating || (!backgroundImageUrl && !posePrompt.trim())}
                >
                    {isGenerating ? (
                        <div className="loader ease-linear rounded-full border-2 border-t-2 border-gray-200 h-5 w-5 animate-spin" />
                    ) : backgroundImageUrl ? (
                        <Sparkles className="h-5 w-5" />
                    ) : (
                        <Wand2 className="h-5 w-5" />
                    )}
                    <span>
                        {isGenerating 
                            ? 'Đang xử lý...' 
                            : backgroundImageUrl 
                                ? 'Biến thể' 
                                : 'Tạo dáng'
                        }
                    </span>
                </Button>
                {error && <p className="text-sm text-red-400 text-center">{error}</p>}
            </div>
        </div>
    );
};