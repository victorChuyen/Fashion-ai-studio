// @ts-nocheck
import { googleClient } from './services/google';
import { aivideoautoClient as aivideoautoApiService } from './services/aivideoauto';
import { flowClient } from './services/flow';
import type { GenerateImagePayload, GenerateVideoPayload, ApiKeyEntry } from './types';

// --- Service Initialization & Testing ---
export const initializeGoogleAI = (apiKeys: ApiKeyEntry[]) => googleClient.initialize(apiKeys);
export const testGoogleApiKey = (apiKey: string) => googleClient.testApiKey(apiKey);

// Re-export the aivideoauto client for direct calls like fetching models
export const aivideoautoClient = aivideoautoApiService;

// --- Direct Exports for existing component compatibility ---
export const refineAndCompleteConcept = googleClient.refineAndCompleteConcept;
export const generateStoryboardPrompts = googleClient.generateStoryboardPrompts;

// --- Service Dispatchers ---

/**
 * Image generation dispatcher. Routes the request to the selected AI service.
 */
const generateImage = async (payload: GenerateImagePayload): Promise<string> => {
    if (payload.service === 'aivideoauto') {
        if (!payload.aivideoautoAccessToken) throw new Error("Aivideoauto access token is required.");
        return aivideoautoApiService.generateImage(payload, payload.aivideoautoAccessToken);
    }
    // Default to Google Gemini
    return googleClient.generateImage(payload);
};

/**
 * Video generation dispatcher. Routes the request to the selected AI service.
 */
const generateVideo = async (payload: GenerateVideoPayload, onStatusUpdate?: (status: any) => void): Promise<string> => {
    if (payload.service === 'aivideoauto') {
        return aivideoautoApiService.generateVideo(payload, onStatusUpdate);
    }
    
    if (payload.service === 'google-flow') {
        return flowClient.generateVideo(payload);
    }

    // Default to Google Gemini
    return googleClient.generateVideo(payload);
};

// --- Unified API Client for the App ---
// This object is the primary interface for most of the application's API calls.
export const apiClient = {
    // Dispatchers
    generateImage,
    generateVideo,
    
    // Google-specific functions (can be called directly as they are unique to Google service)
    upscaleImage: googleClient.upscaleImage,
    removeImageBackground: googleClient.removeImageBackground,
    generatePoseSketchFromText: googleClient.generatePoseSketchFromText,
    refinePoseSketch: googleClient.refinePoseSketch,
    suggestPoses: googleClient.suggestPoses,
    suggestProductPoses: googleClient.suggestProductPoses,
    suggestBackground: googleClient.suggestBackground,
    suggestOutfitItems: googleClient.suggestOutfitItems,
    suggestCameraAngles: googleClient.suggestCameraAngles,
    analyzeTextForItems: googleClient.analyzeTextForItems,
    refineAndCompleteConcept: googleClient.refineAndCompleteConcept,
    generateStoryboardPrompts: googleClient.generateStoryboardPrompts,
    extractOutfit: googleClient.extractOutfit,
    getDominantColors: googleClient.getDominantColors,
    suggestCreativeConcept: googleClient.suggestCreativeConcept,
    suggestTryOnConcept: googleClient.suggestTryOnConcept,
    suggestProductConcept: googleClient.suggestProductConcept,
    suggestProductBackground: googleClient.suggestProductBackground,
    generateVideoScriptFromImage: googleClient.generateVideoScriptFromImage,
    generateVideoScriptFromImageAndPrompt: googleClient.generateVideoScriptFromImageAndPrompt,
    generateUnifiedVideoScriptFromImages: googleClient.generateUnifiedVideoScriptFromImages,
};