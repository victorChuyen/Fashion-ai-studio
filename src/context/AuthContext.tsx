
// @ts-nocheck
import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, initializationError } from "../firebaseConfig";
import { 
    GoogleAuthProvider, 
    signInWithPopup, 
    signOut, 
    onAuthStateChanged,
    User 
} from "firebase/auth";

interface AuthContextType {
    user: User | null;
    loading: boolean;
    isConfigured: boolean;
    isGuest: boolean; // Trạng thái khách
    configError: Error | null;
    loginWithGoogle: () => Promise<void>;
    loginAsGuest: () => void; // Hàm đăng nhập khách
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [isConfigured, setIsConfigured] = useState(false);
    const [isGuest, setIsGuest] = useState(false); // Mặc định không phải khách

    useEffect(() => {
        if (auth) {
            setIsConfigured(true);
            const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
                setUser(currentUser);
                setLoading(false);
                if (currentUser) {
                    setIsGuest(false); // Nếu đã login thật thì tắt chế độ khách
                }
            });
            return () => unsubscribe();
        } else {
            setIsConfigured(false);
            setLoading(false);
        }
    }, []);

    const loginWithGoogle = async () => {
        if (!auth) {
            alert("Vui lòng cấu hình Firebase trước khi đăng nhập.");
            return;
        }
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
        } catch (error) {
            console.error("Lỗi đăng nhập Google:", error);
            const message = (error as any).message || "Đăng nhập thất bại.";
            if (message.includes("api-key-not-valid")) {
                alert("API Key không hợp lệ. Vui lòng kiểm tra lại cấu hình Firebase.");
            } else {
                alert(`Lỗi: ${message}`);
            }
        }
    };

    const loginAsGuest = () => {
        setIsGuest(true);
    };

    const logout = async () => {
        if (isGuest) {
            setIsGuest(false);
            return;
        }
        if (!auth) return;
        try {
            await signOut(auth);
            setIsGuest(false);
        } catch (error) {
            console.error("Lỗi đăng xuất:", error);
        }
    };

    return (
        <AuthContext.Provider value={{ 
            user, 
            loading, 
            isConfigured,
            isGuest, 
            configError: initializationError,
            loginWithGoogle,
            loginAsGuest,
            logout 
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
