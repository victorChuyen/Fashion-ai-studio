
// @ts-nocheck
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const STORAGE_KEY = 'firebase_config_v1';

// Helper to get config from storage
const getStoredConfig = () => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) return JSON.parse(stored);
    } catch (e) {
        console.error("Lỗi đọc cấu hình Firebase từ storage:", e);
    }
    return null;
};

// Function to save config and reload app
export const saveFirebaseConfig = (config) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.location.reload();
};

export const clearFirebaseConfig = () => {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
};

let app = null;
let auth = null;
let initializationError = null;

const config = getStoredConfig();

if (config) {
    try {
        // Initialize Firebase
        if (!getApps().length) {
            app = initializeApp(config);
        } else {
            app = getApp();
        }
        auth = getAuth(app);
    } catch (error) {
        console.error("Firebase initialization error:", error);
        initializationError = error;
    }
}

export { app, auth, initializationError };
