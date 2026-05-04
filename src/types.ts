// @ts-nocheck
export type ItemTypeName = 'Áo' | 'Quần/Váy' | 'Giày' | 'Phụ kiện' | 'Khác';

export interface WardrobeItem {
  id: string;
  type: ItemTypeName;
  ten: string; // ví dụ: "áo khoác da"
  moTaChiTiet?: string; // ví dụ: "Một chiếc áo khoác da màu đen theo phong cách cổ điển."
  mauSac?: string;
  chatLieu?: string;
  hoaTiet?: string; // ví dụ: "kẻ sọc", "trơn"
  phongCach?: string; // ví dụ: "cổ điển", "streetwear"
  imageData?: ImageDataType; 
}

export interface ImageDataType {
  data: string; // base64
  name: string;
  type: string;
}

export interface CurrentOutfitItem extends WardrobeItem {
}

export interface CurrentAccessoryItem {
    id: string;
    file: File;
    previewUrl: string;
    isRemovingBg?: boolean;
}

export interface GeneratedAsset {
  id: string;
  url: string;
  status: 'pending' | 'done' | 'error' | 'upscaling';
  errorMessage?: string;
}

export interface GeneratedImage extends GeneratedAsset {
  aspect: AspectRatio;
  style: Style;
  prompt: string;
  isUpscaled?: boolean;
  originalFile?: File;
}

export interface GeneratedVideo extends GeneratedAsset {
  fromImageId: string;
  selected: boolean;
  aspect: AspectRatio;
  service: ApiService;
  aivideoautoModel?: string;
  aivideoautoMode?: 'fast' | 'quality';
  aivideoautoRatio?: '9:16' | '16:9';
  aivideoautoResolution?: '720p';
  progressStatus?: string;
  progress?: number;
}

export interface GenerateImagePayload {
    prompt: string;
    aspect: AspectRatio;
    style: Style;
    referenceFile: File;
    poseReferenceFile?: File | null;
    accessoryItems: CurrentAccessoryItem[];
    service: ApiService;
    aivideoautoModel?: string;
    aivideoautoAccessToken?: string;
}


export interface GenerateVideoPayload {
    prompt: string;
    sourceImage: GeneratedImage;
    aspect: AspectRatio;
    service: ApiService;
    aivideoautoModel?: string;
    aivideoautoAccessToken?: string;
    aivideoautoMode?: 'fast' | 'quality';
    aivideoautoRatio?: '9:16' | '16:9';
    aivideoautoResolution?: '720p';
    flowCookie?: string; // Added for Google Flow
}

export interface ProSettings {
    cameraAngle: string;
    style: Style;
    lighting: string;
    lens: string;
    aperture: string;
    camera: string;
    iso: string;
    aivideoautoModel: string;
    aivideoautoVideoModel: string;
    aivideoautoMode?: 'fast' | 'quality';
    aivideoautoRatio?: '9:16' | '16:9';
    aivideoautoResolution?: '720p';
}

export interface AivideoautoModel {
    id_base: string;
    name: string;
    model: string;
    withSubject?: boolean; // For filtering image models
}

export type ApiKeyEntry = {
  key: string;
  status: 'valid' | 'invalid' | 'unchecked' | 'checking';
};

export type GenerationType = 'image' | 'video';
export type AspectRatio = '9:16' | '16:9';
export type Style = "Cinematic Still" | "Hyperrealistic" | "Concept Art" | "Oil Painting" | "Noir Style" | "Minimalist Aesthetic" | "Futuristic Sci-Fi" | "Street Fashion Documentary" | "Fantasy Couture" | "Editorial Pop Art";
export type ItemType = 'Tất cả' | ItemTypeName;
export type ApiService = 'google' | 'aivideoauto' | 'google-flow';