// @ts-nocheck
import { GoogleGenAI, HarmCategory, HarmBlockThreshold, Part, Modality, Type } from '@google/genai';
import type { GenerateImagePayload, GenerateVideoPayload, ApiKeyEntry, WardrobeItem, CurrentOutfitItem, CurrentAccessoryItem } from '../types';
import { fileToGenerativePart, urlToGenerativePart } from '../lib/utils';

let googleAIs: { key: string; client: GoogleGenAI; status: 'valid' | 'invalid' }[] = [];
let keyIndex = 0;

const safetySettings = [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

const getValidClient = () => {
    const validClients = googleAIs.filter(ai => ai.status === 'valid');
    if (validClients.length === 0) {
        throw new Error("Không có Google API Key hợp lệ nào được cấu hình. Vui lòng thêm một khóa hợp lệ trong phần Cài đặt.");
    }
    keyIndex = (keyIndex + 1) % validClients.length;
    return validClients[keyIndex];
};

const invalidateKey = (client: GoogleGenAI) => {
    const index = googleAIs.findIndex(ai => ai.client === client);
    if (index !== -1) {
        googleAIs[index].status = 'invalid';
        console.warn(`API key ${googleAIs[index].key.substring(0, 4)}... marked as invalid for this session.`);
    }
};

const withRetries = async <T>(apiCall: (client: GoogleGenAI, apiKey: string) => Promise<T>): Promise<T> => {
    const validClients = googleAIs.filter(ai => ai.status === 'valid');
    if (validClients.length === 0) {
        throw new Error("Không có Google API Key hợp lệ nào được cấu hình.");
    }

    let lastError: any;

    for (let i = 0; i < validClients.length; i++) {
        const { client, key } = getValidClient();
        try {
            return await apiCall(client, key);
        } catch (error) {
            lastError = error;
            const errorMessage = (error.message || '').toLowerCase();
            if (errorMessage.includes('api key not valid') || errorMessage.includes('permission denied') || errorMessage.includes("api key is invalid")) {
                invalidateKey(client);
            }
        }
    }
    
    throw lastError || new Error("Tất cả các API key đều không thành công.");
};

const initialize = (apiKeys: ApiKeyEntry[]) => {
    googleAIs = apiKeys
        .filter(entry => entry.status === 'valid')
        .map(entry => ({
            key: entry.key,
            client: new GoogleGenAI({ apiKey: entry.key }),
            status: 'valid'
        }));
    keyIndex = 0;
};

const testApiKey = async (apiKey: string): Promise<boolean> => {
    if (!apiKey || apiKey.trim() === '') return false;
    try {
        const ai = new GoogleGenAI({ apiKey });
        await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: "test",
            config: {
                maxOutputTokens: 1,
            }
        });
        return true;
    } catch (e) {
        console.error("Lỗi kiểm tra API Key:", e);
        return false;
    }
};

const generateImage = async (payload: GenerateImagePayload): Promise<string> => {
    return withRetries(async (ai, apiKey) => {
        const { prompt, referenceFile, poseReferenceFile, accessoryItems } = payload;

        const modelName = 'gemini-2.5-flash-image';
        const parts: Part[] = [{ text: prompt }];

        if (referenceFile) {
            parts.push(await fileToGenerativePart(referenceFile));
        }
        if (poseReferenceFile) {
            parts.push(await fileToGenerativePart(poseReferenceFile));
        }
        if (accessoryItems && accessoryItems.length > 0) {
            for (const item of accessoryItems) {
                parts.push(await fileToGenerativePart(item.file));
            }
        }
        
        const response = await ai.models.generateContent({
            model: modelName,
            contents: { parts },
            config: {
                responseModalities: [Modality.IMAGE],
            },
            safetySettings,
        });
        
        const imagePart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (imagePart && imagePart.inlineData) {
            return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
        }
        
        const textResponse = response.text?.trim() || "Không có phản hồi văn bản.";
        if (response.candidates?.[0]?.finishReason === 'SAFETY') {
            throw new Error(`Nội dung bị chặn vì lý do an toàn. Phản hồi của AI: ${textResponse}`);
        }
        throw new Error(`AI không trả về hình ảnh. Phản hồi của AI: ${textResponse}`);
    });
};

const generateVideo = async (payload: GenerateVideoPayload): Promise<string> => {
    return withRetries(async (ai, apiKey) => {
        const { prompt, sourceImage } = payload;
        
        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-generate-preview',
            prompt: prompt,
            image: {
                imageBytes: sourceImage.url.split(',')[1],
                mimeType: sourceImage.url.match(/data:(.*);/)?.[1] || 'image/png'
            },
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: sourceImage.aspect,
            }
        });
        
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 10000));
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }
        
        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) {
            throw new Error("Tạo video thành công nhưng không tìm thấy link tải về.");
        }
        
        // The service layer now handles fetching the blob and creating a URL.
        const response = await fetch(`${downloadLink}&key=${apiKey}`);
        if (!response.ok) {
            throw new Error(`Tải video thất bại (status: ${response.status})`);
        }
        const blob = await response.blob();
        return URL.createObjectURL(blob);
    });
};

const upscaleImage = async (imageUrl: string): Promise<string> => {
    // Placeholder, as Gemini doesn't have a direct upscaling API.
    // A real implementation might re-generate with a more detailed prompt.
    return Promise.resolve(imageUrl);
};

const removeImageBackground = async (imageUrl: string): Promise<string> => {
     return withRetries(async (ai, apiKey) => {
        const imagePart = await urlToGenerativePart(imageUrl);
        const prompt = "Please remove the background from this image, leaving only the main subject. The background should be transparent.";
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }, imagePart] },
            config: {
                responseModalities: [Modality.IMAGE]
            },
            safetySettings,
        });
        
        const resultPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (resultPart && resultPart.inlineData) {
            return `data:${resultPart.inlineData.mimeType};base64,${resultPart.inlineData.data}`;
        }
        
        throw new Error("AI không thể xóa nền.");
    });
};

const extractOutfit = async (imageFile: File): Promise<string> => {
    return withRetries(async (ai, apiKey) => {
        const imagePart = await fileToGenerativePart(imageFile);
        const prompt = `
            Your task is to act as an expert fashion segmentation tool.
            From the provided image, identify and isolate ONLY the main articles of clothing worn by the person (e.g., shirt, pants, dress, jacket, shoes).
            - IGNORE the person, their body, skin, hair, and face completely.
            - IGNORE all background elements.
            - IGNORE small accessories like jewelry, watches, or glasses unless they are a major part of the outfit.
            The final output MUST be an image with a transparent background, containing only the extracted clothing items, arranged as they were on the person.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }, imagePart] },
            config: {
                responseModalities: [Modality.IMAGE]
            },
            safetySettings,
        });

        const resultPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (resultPart && resultPart.inlineData) {
            return `data:${resultPart.inlineData.mimeType};base64,${resultPart.inlineData.data}`;
        }

        throw new Error("AI không thể tách trang phục.");
    });
};

const getDominantColors = async (imageUrl: string): Promise<string[]> => {
    return withRetries(async (ai, apiKey) => {
        const imagePart = await urlToGenerativePart(imageUrl);
        const prompt = "Analyze this image and identify the 3 most dominant colors. Return them as a JSON array of hex color codes. Example: [\"#RRGGBB\", \"#RRGGBB\", \"#RRGGBB\"]";
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: prompt }, imagePart] },
            config: {
                responseMimeType: 'application/json'
            },
            safetySettings,
        });

        try {
            const text = response.text.trim().replace(/```json|```/g, '');
            const colors = JSON.parse(text);
            if (Array.isArray(colors) && colors.every(c => typeof c === 'string' && c.startsWith('#'))) {
                return colors.slice(0, 3);
            }
        } catch (e) {
            console.error("Error parsing dominant colors:", e, "Response text:", response.text);
        }
        
        return [];
    });
};

const generatePoseSketchFromText = async (prompt: string): Promise<string> => {
    return withRetries(async (ai, apiKey) => {
        const fullPrompt = `Create a clean, black and white line-art sketch of a person in the following pose: "${prompt}". The sketch should be simple, like a mannequin or stick figure, focusing only on the body's position and form. The background must be solid white. Do not add any clothing, facial features, or background details.`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: fullPrompt,
            config: {
                responseModalities: [Modality.IMAGE]
            },
            safetySettings,
        });
        const resultPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (resultPart && resultPart.inlineData) {
            return `data:${resultPart.inlineData.mimeType};base64,${resultPart.inlineData.data}`;
        }
        throw new Error("AI không thể tạo phác thảo dáng.");
    });
};

const refinePoseSketch = async (prompt: string, imageUrl: string): Promise<string> => {
    return withRetries(async (ai, apiKey) => {
        const imagePart = await urlToGenerativePart(imageUrl);
        const fullPrompt = `Based on the provided sketch and this text prompt: "${prompt}", generate a new, slightly different line-art pose sketch. Keep the same simple, black-and-white, mannequin-like style on a solid white background.`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: fullPrompt }, imagePart] },
            config: {
                responseModalities: [Modality.IMAGE]
            },
            safetySettings,
        });
        const resultPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (resultPart && resultPart.inlineData) {
            return `data:${resultPart.inlineData.mimeType};base64,${resultPart.inlineData.data}`;
        }
        throw new Error("AI không thể tinh chỉnh phác thảo.");
    });
};

const analyzeTextForItems = async (text: string): Promise<{ items: Partial<WardrobeItem>[] }> => {
    return withRetries(async (ai, apiKey) => {
        const prompt = `Analyze the following text and extract all clothing and accessory items. For each item, provide its name, color, and material if mentioned. Return the result as a JSON object with an "items" key, which is an array of objects. Each object should have "ten" (name), "mauSac" (color), and "chatLieu" (material) keys.
Example Text: "A woman in a red silk dress and black leather jacket."
Example JSON: { "items": [ { "ten": "silk dress", "mauSac": "red", "chatLieu": "silk" }, { "ten": "leather jacket", "mauSac": "black", "chatLieu": "leather" } ] }

Text to analyze: "${text}"`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json'
            },
            safetySettings,
        });

        try {
            const result = JSON.parse(response.text.trim().replace(/```json|```/g, ''));
            if (result.items && Array.isArray(result.items)) {
                return result;
            }
        } catch (e) {
            console.error("Error parsing items from text:", e, "Response text:", response.text);
        }
        return { items: [] };
    });
};

const generateStoryboardPrompts = async (mainPrompt: string, images: any[]): Promise<{ prompts: string[] }> => {
    return withRetries(async (ai, apiKey) => {
        const imageParts: Part[] = [];
        for (const image of images) {
            imageParts.push(await urlToGenerativePart(image.url));
        }

        const prompt = `
            You are a creative director for a video shoot.
            The main concept for the video is: "${mainPrompt}".
            I am providing you with a sequence of ${images.length} images for a storyboard.
            Your task is to write a short, cinematic video prompt (1-2 sentences) for EACH image that describes the motion and emotion for that scene, building a coherent story that aligns with the main concept.
            Return the result as a JSON object with a "prompts" key, which is an array of strings. The array must contain exactly ${images.length} prompts, one for each image in the order they were provided.
            Example Response: { "prompts": ["The camera slowly zooms in on her face as a gentle breeze flows through her hair.", "A quick cut to a wide shot of her walking confidently down the city street.", "..."] }
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: prompt }, ...imageParts] },
            config: {
                responseMimeType: 'application/json',
            },
            safetySettings,
        });

        try {
            const result = JSON.parse(response.text.trim().replace(/```json|```/g, ''));
            if (result.prompts && Array.isArray(result.prompts) && result.prompts.length === images.length) {
                return result;
            }
        } catch (e) {
            console.error("Error generating storyboard prompts:", e);
        }
        throw new Error("AI không thể tạo kịch bản cho storyboard.");
    });
};

const suggestCreativeConcept = async (prompt: string, refFile: File, items: CurrentOutfitItem[], accessories: CurrentAccessoryItem[]): Promise<{ suggestion: string }> => {
    return withRetries(async (ai, apiKey) => {
        const imageParts: Part[] = [await fileToGenerativePart(refFile)];
        for (const acc of accessories) {
            imageParts.push(await fileToGenerativePart(acc.file));
        }

        const textItems = items.map(i => `${i.ten} (${i.mauSac || ''} ${i.chatLieu || ''})`).join(', ');

        const fullPrompt = `
            You are an AI Art Director for a fashion photoshoot.
            **Current Idea:** "${prompt}"
            **Model:** See first image.
            **Outfit Items (text):** ${textItems || 'None specified.'}
            **Outfit Items (images):** See subsequent images.

            Your task is to refine and expand the current idea into a more evocative and detailed concept.
            - Analyze the model's appearance and the style of the clothing.
            - Create a specific scene, mood, and story.
            - Suggest a compelling background.
            - DO NOT describe the person or clothing themselves; assume they will be used from the images. Focus ONLY on the scene, action, mood, and environment.
            - The output should be a single, concise paragraph.

            Example Output: "A candid shot of the model laughing as she walks through a sun-drenched Italian piazza in the late afternoon. The scene is warm and vibrant, with cobblestone streets and vintage architecture in the background, creating a feeling of effortless European chic."
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: fullPrompt }, ...imageParts] },
            safetySettings,
        });

        return { suggestion: response.text.trim() };
    });
};

const suggestTryOnConcept = async (modelFile: File, outfitFile: File, _type: 'main' | 'background'): Promise<{ concept: string }> => {
     return withRetries(async (ai, apiKey) => {
        const modelPart = await fileToGenerativePart(modelFile);
        const outfitPart = await fileToGenerativePart(outfitFile);
        
        const prompt = `
            You are an AI Art Director for a virtual try-on photoshoot. I have an image of a model and an image of an outfit.
            Your task is to suggest a creative concept for the final combined image.
            - Analyze the style of the outfit and the model's general look.
            - Propose a compelling scene, environment, and mood that would complement both.
            - The output should be a concise, one-paragraph description of the artistic direction.
            - Focus ONLY on the scene, action, and environment. DO NOT describe the model or the outfit.

            Example: "A moody, cinematic scene on a rain-slicked city street at night. Neon lights reflect in the puddles, and the model walks confidently towards the camera, creating a chic, urban-noir atmosphere."
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: prompt }, modelPart, outfitPart] },
            safetySettings,
        });

        return { concept: response.text.trim() };
    });
};

const suggestProductConcept = async (modelFile: File, productFile1: File, productFile2?: File, bgFile?: File): Promise<{ concept: string }> => {
    return withRetries(async (ai, apiKey) => {
        const parts: Part[] = [
            { text: "You are an AI Art Director for a product photoshoot." },
            { text: "\n**Model Image:**" },
            await fileToGenerativePart(modelFile),
            { text: "\n**Main Product Image:**" },
            await fileToGenerativePart(productFile1),
        ];

        if (productFile2) {
            parts.push({ text: "\n**Second Product Image:**" });
            parts.push(await fileToGenerativePart(productFile2));
        }
        if (bgFile) {
            parts.push({ text: "\n**Background Image:**" });
            parts.push(await fileToGenerativePart(bgFile));
        }

        parts.push({
            text: `\nBased on the provided images, write a creative concept for the final advertisement.
            - Describe a compelling action or pose for the model that showcases the product(s).
            - Suggest an overall mood and style.
            - CRITICAL: Do NOT describe the background if a background image is provided. The prompt will handle that separately.
            - CRITICAL: Do not describe the model or products. Just describe the artistic direction.
            - Output a single, concise paragraph.
            - CẤM MÔ TẢ BỐI CẢNH: Bắt đầu câu trả lời của bạn với chuỗi ký tự này. This is a special instruction.`
        });

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts },
            safetySettings,
        });

        return { concept: response.text.trim() };
    });
};

const generateVideoScriptFromImageAndPrompt = async (imageUrl: string, prompt: string): Promise<{ script: string }> => {
    return withRetries(async (ai, apiKey) => {
        const imagePart = await urlToGenerativePart(imageUrl);
        const fullPrompt = `
            You are a film director creating a short video clip from a single still image.
            The user's creative idea is: "${prompt}".
            The still image is provided.

            Your task is to write a detailed, structured prompt for a text-to-video AI model to bring this image to life.
            The prompt should describe:
            1.  **Subtle Motion:** Describe how the subject(s) and environment should move subtly. (e.g., "The woman's hair gently sways in the wind," "The city lights in the background twinkle.")
            2.  **Camera Movement:** Describe a simple, cinematic camera movement. (e.g., "A slow, gentle zoom-in towards the subject," "A slight dolly left movement.")
            3.  **Atmosphere:** Enhance the mood from the user's prompt. (e.g., "The atmosphere is serene and thoughtful," "The scene feels energetic and vibrant.")

            Combine these elements into a single, coherent paragraph.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [{ text: fullPrompt }, imagePart] },
            safetySettings,
        });

        return { script: response.text.trim() };
    });
};

const generateVideoScriptFromImage = async (imageUrl: string): Promise<{ script: string }> => {
    return generateVideoScriptFromImageAndPrompt(imageUrl, "a cinematic scene");
};


// --- Placeholder for unused functions to satisfy the API client interface ---
const suggestPoses = async (): Promise<any> => Promise.resolve({ poses: [] });
const suggestProductPoses = async (): Promise<any> => Promise.resolve({ poses: [] });
const suggestBackground = async (): Promise<any> => Promise.resolve({ background: '' });
const suggestOutfitItems = async (): Promise<any> => Promise.resolve({ items: [] });
const suggestCameraAngles = async (): Promise<any> => Promise.resolve({ angles: [] });
const refineAndCompleteConcept = async (concept: any): Promise<any> => Promise.resolve({ concept: '' });
const suggestProductBackground = async (): Promise<{ background: string }> => Promise.resolve({ background: '' });
const generateUnifiedVideoScriptFromImages = async (): Promise<any> => Promise.resolve({ script: '' });


export const googleClient = {
    initialize,
    testApiKey,
    generateImage,
    generateVideo,
    upscaleImage,
    removeImageBackground,
    generatePoseSketchFromText,
    refinePoseSketch,
    suggestPoses,
    suggestProductPoses,
    suggestBackground,
    suggestOutfitItems,
    suggestCameraAngles,
    analyzeTextForItems,
    refineAndCompleteConcept,
    generateStoryboardPrompts,
    extractOutfit,
    getDominantColors,
    suggestCreativeConcept,
    suggestTryOnConcept,
    suggestProductConcept,
    suggestProductBackground,
    generateVideoScriptFromImage,
    generateVideoScriptFromImageAndPrompt,
    generateUnifiedVideoScriptFromImages,
};