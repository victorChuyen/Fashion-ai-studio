// @ts-nocheck
import { ImageDataType } from "../types";

export const cn = (...classes: (string | boolean | undefined | null)[]) => classes.filter(Boolean).join(' ');

export const fileToGenerativePart = async (file: File) => {
    const base64EncodedDataPromise = new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(file);
    });
    return {
        inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
    };
};

export const urlToGenerativePart = async (url: string) => {
    const response = await fetch(url);
    const blob = await response.blob();
    const reader = new FileReader();
    return new Promise<{ inlineData: { data: string; mimeType: string } }>((resolve, reject) => {
        reader.onloadend = () => {
            const base64data = reader.result as string;
            resolve({
                inlineData: {
                    data: base64data.split(',')[1],
                    mimeType: blob.type
                }
            });
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

export const fileToBase64 = (file: File): Promise<ImageDataType> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve({
        data: reader.result as string,
        name: file.name,
        type: file.type,
    });
    reader.onerror = error => reject(error);
});

export const base64ToFile = (base64Data: ImageDataType): File => {
    const byteString = atob(base64Data.data.split(',')[1]);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    return new File([ab], base64Data.name, { type: base64Data.type });
};

export const cropImage = (imageUrl: string, targetAspectString: '9:16' | '16:9'): Promise<string> => {
    return new Promise((resolve, reject) => {
        const targetAspectRatio = targetAspectString === '9:16' ? 9 / 16 : 16 / 9;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = imageUrl;
        img.onload = () => {
            const { width: originalWidth, height: originalHeight } = img;
            const originalAspectRatio = originalWidth / originalHeight;

            let sx = 0, sy = 0, sWidth = originalWidth, sHeight = originalHeight;

            // Nếu tỷ lệ khung hình đã gần đúng, không cần cắt
            if (Math.abs(originalAspectRatio - targetAspectRatio) < 0.01) {
                resolve(imageUrl);
                return;
            }

            if (originalAspectRatio > targetAspectRatio) {
                // Ảnh rộng hơn mục tiêu, cắt hai bên (center crop)
                sWidth = originalHeight * targetAspectRatio;
                sx = (originalWidth - sWidth) / 2;
            } else {
                // Ảnh cao hơn mục tiêu, cắt trên dưới (center crop)
                sHeight = originalWidth / targetAspectRatio;
                sy = (originalHeight - sHeight) / 2;
            }

            const canvas = document.createElement('canvas');
            canvas.width = sWidth;
            canvas.height = sHeight;

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return reject(new Error('Không thể lấy context của canvas'));
            }
            ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);

            resolve(canvas.toDataURL('image/png', 1.0));
        };
        img.onerror = () => reject(new Error('Không thể tải ảnh để cắt.'));
    });
};

export const parseApiError = (error: any): string => {
    let message = "";

    // First, attempt to extract the most specific message from various error structures.
    if (typeof error === 'object' && error !== null) {
        // Prioritize Google AI's specific error format
        if (error.error && typeof error.error.message === 'string') {
            message = error.error.message;
        } else if (typeof error.message === 'string') {
            // Fallback to a standard Error object message
            message = error.message;
        }
    } else if (typeof error === 'string') {
        // Handle cases where the error is just a raw string
        message = error;
    }

    const lowerMessage = message.toLowerCase();

    // Next, handle common, high-priority API errors with user-friendly, actionable messages.
    if (lowerMessage.includes("api key not valid")) {
        return "Lỗi API Key: Khóa API không hợp lệ. Vui lòng kiểm tra lại.";
    }
    if (lowerMessage.includes("permission")) {
        return "Lỗi Quyền Truy cập: API key của bạn không có quyền thực hiện yêu cầu này. Vui lòng kiểm tra cấu hình trên Google Cloud (kích hoạt API, thanh toán, v.v.).";
    }
    if (lowerMessage.includes("quota") || lowerMessage.includes("resource exhausted")) {
        return "Lỗi hạn ngạch: Đã hết hạn ngạch (quota) sử dụng API.";
    }
    if (lowerMessage.includes("deadline exceeded") || lowerMessage.includes("timeout")) {
        return "Yêu cầu quá hạn. Máy chủ có thể đang quá tải. Vui lòng thử lại.";
    }
    
    // Handle specific error messages from our own application logic which are already user-friendly.
    if (message.startsWith("AI không trả về hình ảnh. Phản hồi của AI:") || 
        message.startsWith("Nội dung bị chặn vì lý do an toàn.")) {
        return message; 
    }
    if (lowerMessage.includes("ai không trả về hình ảnh")) {
        return "AI không trả về hình ảnh. Hãy thử thay đổi prompt hoặc ảnh tham chiếu.";
    }

    // If a message was found but didn't match a specific case, display it directly.
    if (message) {
        return `Đã xảy ra lỗi: ${message}`;
    }
    
    // As a final fallback, provide a generic message.
    return "Đã xảy ra lỗi không xác định. Vui lòng kiểm tra console để biết thêm chi tiết.";
};
