// @ts-nocheck
import { ItemType } from '../types';

export const SESSION_STORAGE_KEY = 'fashionMixMatchState_v3';
export const PERSONAL_WARDROBE_KEY = 'fashionPersonalWardrobe_v1';
export const SAVED_OUTFITS_KEY = 'fashionSavedOutfits_v1';

export const ITEM_TYPES: ItemType[] = ['Tất cả', 'Áo', 'Quần/Váy', 'Giày', 'Phụ kiện', 'Khác'];

// --- FASHION PROMPT SYSTEM – PRO FRAMEWORK CONSTANTS ---

export const CAMERA_ANGLES = [
    { label: "Toàn cảnh", value: "Full shot, showing the entire subject from head to toe, perfect for outfits" },
    { label: "Trung cảnh", value: "Medium shot, framing from the waist up, balancing detail and context" },
    { label: "Góc ngang tầm mắt", value: "Eye-level shot, natural and direct perspective" },
    { label: "Cận cảnh", value: "Close-up shot, focusing tightly on the face or a specific accessory" },
    { label: "Góc thấp", value: "Low-angle shot, looking up at the subject, making them appear dominant" },
    { label: "Góc trên cao", value: "High-angle shot, looking down on the subject" },
    { label: "Nhìn từ trên xuống", value: "Bird's-eye view, directly overhead shot" },
    { label: "Nhìn qua vai", value: "Over-the-shoulder shot, giving a sense of perspective and intimacy" },
    { label: "Góc nghiêng", value: "Dutch angle / Tilted horizon, creating a dynamic or uneasy feeling" }
];

export const STYLES = [
  { label: "Ảnh Điện ảnh", value: "Cinematic Still, dramatic lighting, film grain" },
  { label: "Ảnh Đời thường", value: "Candid lifestyle photo, natural lighting, authentic moment" },
  { label: "Ảnh Studio", value: "Professional studio photoshoot, clean background, controlled lighting" },
  { label: "Ảnh E-commerce", value: "E-commerce product shot, crisp details, plain neutral background, commercial lighting" },
];

export const LENSES = [
    { label: "50mm f/1.8", value: "50mm f/1.8 prime lens, classic portrait" },
    { label: "85mm f/1.4", value: "85mm f/1.4 prime lens, professional portrait, beautiful bokeh" },
    { label: "35mm f/1.4", value: "35mm f/1.4 prime lens, environmental portrait" },
    { label: "24-70mm f/2.8", value: "24-70mm f/2.8 zoom lens, versatile, sharp" },
    { label: "70-200mm f/2.8", value: "70-200mm f/2.8 telephoto zoom, compressed background" },
    { label: "16-35mm f/4", value: "16-35mm f/4 wide-angle zoom, expansive scenery" },
];

export const APERTURES = [
    { label: "f/1.4", value: "f/1.4 - extremely shallow depth of field, creamy bokeh" },
    { label: "f/2.8", value: "f/2.8 - shallow depth of field, great for portraits" },
    { label: "f/4", value: "f/4 - versatile, sharp, moderate depth of field" },
    { label: "f/8", value: "f/8 - deep depth of field, sharp landscape/group" },
    { label: "f/16", value: "f/16 - very deep depth of field, everything in focus" },
];

export const CAMERAS = [
    { label: "Canon EOS R5", value: "Canon EOS R5 - High-resolution, cinematic color science" },
    { label: "Sony A7 IV", value: "Sony Alpha 7 IV - Hybrid powerhouse, excellent autofocus" },
    { label: "Nikon Z9", value: "Nikon Z9 - Professional sports & wildlife, rugged build" },
    { label: "Fujifilm GFX 100S", value: "Fujifilm GFX 100S - Medium format, incredible detail" },
    { label: "Leica M11", value: "Leica M11 - Rangefinder style, iconic and discreet" },
];

export const ISOS = [
    { label: "100", value: "ISO 100 - bright light, maximum quality" },
    { label: "400", value: "ISO 400 - overcast day, good quality" },
    { label: "800", value: "ISO 800 - indoor light, slight grain" },
    { label: "1600", value: "ISO 1600 - low light, noticeable grain" },
    { label: "3200", value: "ISO 3200 - very low light, prominent grain" },
];


export const defaultVideoPrompt = "Người mẫu chuyển động nhẹ nhàng, quay cận cảnh biểu cảm khuôn mặt, cinematic style.";

export const PRODUCT_CAMERA_ANGLES = [
    'Full-body shot chính diện',
    '3/4 body shot (từ đầu gối trở lên)',
    'Half-body shot (nửa người trên)',
    'Close-up portrait cầm sản phẩm',
    'Side profile shot (nghiêng 45°)',
    'Over-the-shoulder shot (qua vai)',
    'Low angle (chụp từ dưới lên)',
    'High angle (chụp từ trên xuống)',
    'Walking shot (chụp lúc đang bước)',
    'Seated pose shot (ngồi với sản phẩm)',
    'Detail close-up (cận sản phẩm trên tay)',
    'Hand focus shot (tay + sản phẩm)',
    'Mirror shot (trước gương)',
    'Backlight shot (ngược sáng)',
    'Candid lifestyle shot (khoảnh khắc tự nhiên với sản phẩm)',
];
