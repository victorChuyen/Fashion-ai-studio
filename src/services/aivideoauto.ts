// @ts-nocheck
import axios from 'axios';
import type { GenerateImagePayload, GenerateVideoPayload } from '../types';

const AIVIDEOAUTO_BASE_URL = "https://api.gommo.net/ai";

const handleAivideoautoError = (error, taskDescription = "hoạt động") => {
    if (axios.isAxiosError(error) && error.response) {
        // API trả về lỗi có cấu trúc
        const message = error.response.data?.message || `Lỗi không xác định từ API khi ${taskDescription}.`;
        throw new Error(message);
    }
    // Lỗi mạng hoặc lỗi không xác định khác
    throw new Error(error.message || `Lỗi mạng hoặc lỗi không xác định khi ${taskDescription}.`);
};

const fileToBase64WithoutPrefix = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                // Return only the base64 part, without the data URI scheme
                resolve(reader.result.split(',')[1]);
            } else {
                reject(new Error("Failed to read file as data URL."));
            }
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

const uploadImage = async (file: File, accessToken: string) => {
    if (!accessToken) throw new Error("Access Token không được để trống.");
    try {
        const base64Data = await fileToBase64WithoutPrefix(file);
        const response = await axios.post(
            `${AIVIDEOAUTO_BASE_URL}/image-upload`, {
                access_token: accessToken,
                domain: "aivideoauto.com",
                project_id: "default",
                data: base64Data,
                file_name: file.name,
                size: file.size.toString(),
            }, {
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
            }
        );
        if (response.data?.success && response.data?.imageInfo) {
            return response.data.imageInfo;
        }
        throw new Error(response.data?.message || "Lỗi không xác định khi tải ảnh lên.");
    } catch (error) {
        handleAivideoautoError(error, "tải ảnh lên");
    }
};

const checkVideoStatus = async (videoId: string, accessToken: string) => {
    if (!accessToken) throw new Error("Access Token không được để trống.");
    try {
        const response = await axios.post(
            `${AIVIDEOAUTO_BASE_URL}/video`, {
                access_token: accessToken,
                domain: "aivideoauto.com",
                videoId: videoId,
            }, {
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
            }
        );
        return response.data; // Return the full response data
    } catch (error) {
        handleAivideoautoError(error, "kiểm tra trạng thái video");
    }
};

// --- Public Client Methods ---

const fetchModels = async (accessToken: string, type: 'image' | 'video' = 'image') => {
    if (!accessToken) throw new Error("Access Token không được để trống.");
    try {
        const response = await axios.post(
            `${AIVIDEOAUTO_BASE_URL}/models`, {
                access_token: accessToken,
                domain: "aivideoauto.com",
                type: type,
            }, {
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
            }
        );
        if (response.data && Array.isArray(response.data.data)) {
            return response.data.data;
        }
        throw new Error("Định dạng dữ liệu model không hợp lệ.");
    } catch (error) {
        handleAivideoautoError(error, "lấy danh sách models");
    }
};
    
const generateImage = async (payload: GenerateImagePayload, accessToken: string) => {
    const { prompt, aivideoautoModel, referenceFile, poseReferenceFile, aspect, accessoryItems } = payload;
    if (!accessToken) throw new Error("Aivideoauto Access Token is required.");
    if (!aivideoautoModel) throw new Error("Vui lòng chọn một model của Aivideoauto.");
    if (!referenceFile) throw new Error("Reference image is required for Aivideoauto.");

    try {
        const subjects = [];

        // Add reference file as the primary subject
        const referenceData = await fileToBase64WithoutPrefix(referenceFile);
        subjects.push({ data: referenceData });

        // Add pose reference file if it exists. This maintains the order the prompt expects (1st=identity, 2nd=pose)
        if (poseReferenceFile) {
            const poseData = await fileToBase64WithoutPrefix(poseReferenceFile);
            subjects.push({ data: poseData });
        }

        // Add any accessory items as additional subjects
        if (accessoryItems) {
            for (const item of accessoryItems) {
                const accessoryData = await fileToBase64WithoutPrefix(item.file);
                subjects.push({ data: accessoryData });
            }
        }
        
        const requestBody = {
            access_token: accessToken,
            domain: "aivideoauto.com",
            project_id: "default",
            action_type: "create",
            model: aivideoautoModel,
            prompt: prompt,
            subjects: subjects,
            ratio: aspect.replace(':', '_'), // Convert '9:16' to '9_16'
        };

        const response = await axios.post(
            `${AIVIDEOAUTO_BASE_URL}/generateImage`, 
            requestBody, 
            {
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
            }
        );
        
        const generatedImageUrl = response.data?.imageInfo?.url; 
        if (generatedImageUrl) {
            return generatedImageUrl;
        }
        
        if (response.data && response.data.message) {
            throw new Error(response.data.message);
        }

        throw new Error("API không trả về URL ảnh hợp lệ.");

    } catch (error) {
        handleAivideoautoError(error, "tạo ảnh");
    }
};

const generateVideo = async (payload: GenerateVideoPayload, onStatusUpdate?: (status: any) => void): Promise<string> => {
    const { prompt, sourceImage, aivideoautoModel, aivideoautoAccessToken, aivideoautoMode, aivideoautoRatio, aivideoautoResolution } = payload;
    if (!aivideoautoModel || !aivideoautoAccessToken) {
        throw new Error("Cần có model Aivideoauto và Access Token để tạo video.");
    }
    
    try {
        let imageFile: File;

        // Prioritize using the original file if available (for direct uploads)
        if (sourceImage.originalFile instanceof File) {
            imageFile = sourceImage.originalFile;
        } else if (sourceImage.url) {
            // Fallback to fetching from URL for generated images
            const imageResponse = await fetch(sourceImage.url);
            if (!imageResponse.ok) {
                throw new Error(`Không thể tải ảnh từ URL: ${imageResponse.statusText}`);
            }
            const blob = await imageResponse.blob();
            const filename = sourceImage.url.split('/').pop()?.split('?')[0] || 'source-image.png';
            imageFile = new File([blob], filename, { type: blob.type });
        } else {
             throw new Error("Không thể tạo video Aivideoauto: nguồn ảnh không hợp lệ.");
        }

        // Step 2: Upload the image to get imageInfo.
        const imageInfo = await uploadImage(imageFile, aivideoautoAccessToken);
        if (!imageInfo || !imageInfo.id_base || !imageInfo.url) {
            throw new Error("Tải ảnh lên thất bại hoặc không trả về thông tin cần thiết.");
        }
        
        // Step 3: Use the imageInfo to create the video.
        const imagesPayload = [{
            id_base: imageInfo.id_base,
            url: imageInfo.url
        }];
        
        const requestBody: any = {
            access_token: aivideoautoAccessToken,
            domain: "aivideoauto.com",
            model: aivideoautoModel,
            prompt: prompt,
            translate_to_en: "true",
            privacy: "PRIVATE",
            images: imagesPayload,
        };
        
        // Add specific params for veo_3_1 model
        if (aivideoautoModel === 'veo_3_1') {
            if (aivideoautoMode) requestBody.mode = aivideoautoMode;
            requestBody.ratio = aivideoautoRatio || payload.aspect;
            if (aivideoautoResolution) requestBody.resolution = aivideoautoResolution;
        }

        const response = await axios.post(
            `${AIVIDEOAUTO_BASE_URL}/create-video`, 
            requestBody,
            {
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
            }
        );
        if (!response.data?.videoInfo) {
            throw new Error(response.data?.message || "Lỗi không xác định khi tạo video.");
        }
        const videoId = response.data.videoInfo.id_base;

        // Step 4: Polling logic
        let retries = 0;
        const maxRetries = 60; // 60 * 10s = 10 minutes timeout
        while(retries < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 10000));
            const statusData = await checkVideoStatus(videoId, aivideoautoAccessToken);
            
            if (onStatusUpdate) {
                onStatusUpdate(statusData?.videoInfo || statusData);
            }
            
            const videoInfo = statusData?.videoInfo;

            if (!videoInfo || !videoInfo.status) {
                console.warn(`Phản hồi trạng thái video không hợp lệ từ Aivideoauto, đang thử lại... (Lần thử ${retries + 1}/${maxRetries})`, statusData);
                retries++;
                continue;
            }
            
            switch (videoInfo.status) {
                case 'MEDIA_GENERATION_STATUS_SUCCESSFUL':
                    if (videoInfo.download_url) {
                        return videoInfo.download_url;
                    }
                    // Wait for URL even if status is successful
                    retries++;
                    break;
                case 'MEDIA_GENERATION_STATUS_FAILED':
                    throw new Error(videoInfo.message || "Aivideoauto không thể tạo video. Vui lòng thử lại.");
                case 'MEDIA_GENERATION_STATUS_PENDING':
                case 'MEDIA_GENERATION_STATUS_ACTIVE':
                case 'MEDIA_GENERATION_STATUS_PROCESSING':
                    retries++;
                    break;
                default:
                    throw new Error(`Trạng thái video không xác định: ${videoInfo.status}`);
            }
        }
        throw new Error("Hết thời gian chờ tạo video.");
    } catch (error) {
        handleAivideoautoError(error, "tạo video");
    }
};

export const aivideoautoClient = {
    fetchModels,
    generateImage,
    generateVideo
};