// @ts-nocheck
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useWardrobe } from '../hooks/useWardrobe';

const WardrobeContext = createContext(null);

export const WardrobeProvider = ({ children }) => {
    // This provider will manage all the state related to user assets and wardrobe items
    const wardrobe = useWardrobe();

    // State for 'studio' mode
    const [referenceFile, setReferenceFile] = useState<File | null>(null);
    const [referencePreview, setReferencePreview] = useState<string | null>(null);
    const [poseReferenceFile, setPoseReferenceFile] = useState<File | null>(null);
    const [poseReferencePreview, setPoseReferencePreview] = useState<string | null>(null);
    const [faceDetectedStatus, setFaceDetectedStatus] = useState<'idle' | 'loading' | 'detected' | 'not-detected'>('idle');

    // State for 'try-on' mode
    const [originalImage, setOriginalImage] = useState({ file: null, preview: null });
    const [extractedOutfit, setExtractedOutfit] = useState({ url: null, colors: [], isLoading: false, error: '' });
    const [newModel, setNewModel] = useState({ file: null, preview: null });
    const [newModelPose, setNewModelPose] = useState({ file: null, preview: null });

    // State for 'product' mode
    const [productModelImage, setProductModelImage] = useState({ file: null, preview: null });
    const [productImage1, setProductImage1] = useState({ file: null, preview: null });
    const [productImage2, setProductImage2] = useState({ file: null, preview: null });
    const [productBackgroundImage, setProductBackgroundImage] = useState({ file: null, preview: null });
    
    // Cleanup blob URLs on unmount or when changed
    useEffect(() => {
        const previews = [
            referencePreview, poseReferencePreview, originalImage.preview, 
            newModel.preview, newModelPose.preview, extractedOutfit.url,
            productModelImage.preview, productImage1.preview, productImage2.preview,
            productBackgroundImage.preview
        ];
        return () => {
            previews.forEach(p => {
                if (p && p.startsWith('blob:')) {
                    URL.revokeObjectURL(p);
                }
            });
        };
    }, [
        referencePreview, poseReferencePreview, originalImage.preview, 
        newModel.preview, newModelPose.preview, extractedOutfit.url,
        productModelImage.preview, productImage1.preview, productImage2.preview,
        productBackgroundImage.preview
    ]);


    const value = {
        ...wardrobe, // from useWardrobe hook
        
        // Studio Mode State
        referenceFile, setReferenceFile,
        referencePreview, setReferencePreview,
        poseReferenceFile, setPoseReferenceFile,
        poseReferencePreview, setPoseReferencePreview,
        faceDetectedStatus, setFaceDetectedStatus,

        // Try-On Mode State
        originalImage, setOriginalImage,
        extractedOutfit, setExtractedOutfit,
        newModel, setNewModel,
        newModelPose, setNewModelPose,

        // Product Mode State
        productModelImage, setProductModelImage,
        productImage1, setProductImage1,
        productImage2, setProductImage2,
        productBackgroundImage, setProductBackgroundImage
    };

    return (
        <WardrobeContext.Provider value={value}>
            {children}
        </WardrobeContext.Provider>
    );
};

export const useWardrobeState = () => {
    const context = useContext(WardrobeContext);
    if (!context) {
        throw new Error('useWardrobeState must be used within a WardrobeProvider');
    }
    return context;
};
