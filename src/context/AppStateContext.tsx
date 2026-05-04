// @ts-nocheck
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { initializeGoogleAI, aivideoautoClient } from '../api';
import type { ApiService, AivideoautoModel, ApiKeyEntry, ProSettings } from '../types';
import { CAMERA_ANGLES, STYLES } from '../lib/constants';

const AppStateContext = createContext(null);

export const AppStateProvider = ({ children }) => {
    // --- STATE MANAGEMENT ---
    const [selectedService, setSelectedService] = useState<ApiService>('google');
    const [aivideoautoAccessToken, setAivideoautoAccessToken] = useLocalStorage('aivideoauto_token', '');
    const [flowCookie, setFlowCookie] = useLocalStorage('flow_cookie_v1', ''); // State mới cho Flow Cookie
    const [googleApiKeys, setGoogleApiKeys] = useLocalStorage<ApiKeyEntry[]>('google_api_keys', []);
    const [aivideoautoModels, setAivideoautoModels] = useState<AivideoautoModel[]>([]);
    const [aivideoautoVideoModels, setAivideoautoVideoModels] = useState<AivideoautoModel[]>([]);
    
    // Migration from old single key to new multi-key format
    useEffect(() => {
        const oldKey = localStorage.getItem('google_api_key');
        if (oldKey && oldKey !== 'null') {
            try {
                const parsedOldKey = JSON.parse(oldKey);
                if (typeof parsedOldKey === 'string' && parsedOldKey.trim() !== '' && parsedOldKey.trim() !== 'undefined') {
                    if (googleApiKeys.length === 0) {
                        setGoogleApiKeys([{ key: parsedOldKey, status: 'unchecked' }]);
                    }
                }
                localStorage.removeItem('google_api_key');
            } catch (e) {
                console.error("Lỗi di chuyển API key cũ:", e);
                localStorage.removeItem('google_api_key');
            }
        }
    }, []);

    useEffect(() => {
        initializeGoogleAI(googleApiKeys);
    }, [googleApiKeys]);
    
    useEffect(() => {
        const validateTokenAndFetchModels = async () => {
            if (aivideoautoAccessToken) {
                try {
                    const imageModels = await aivideoautoClient.fetchModels(aivideoautoAccessToken, 'image');
                    setAivideoautoModels(imageModels);
                    const videoModels = await aivideoautoClient.fetchModels(aivideoautoAccessToken, 'video');
                    setAivideoautoVideoModels(videoModels);
                } catch (error) {
                    console.error("Lỗi xác thực token Aivideoauto đã lưu:", error);
                    setAivideoautoAccessToken('');
                    setAivideoautoModels([]);
                    setAivideoautoVideoModels([]);
                }
            }
        };
        validateTokenAndFetchModels();
    }, [aivideoautoAccessToken]);

    const [mode, setMode] = useState('studio'); // 'studio', 'try-on', or 'product'
    const [aspect, setAspect] = useState<'9:16' | '16:9'>('9:16');
    
    // Prompts State
    const [prompts, setPrompts] = useState({
        studio: '',
        'try-on': '',
        product: '',
        productBackground: '',
    });
    const detailedPrompt = prompts[mode];
    const productBackgroundPrompt = prompts.productBackground;
    
    const setDetailedPrompt = useCallback((value) => {
        setPrompts(p => ({ ...p, [mode]: value }));
    }, [mode]);
    
    const setProductBackgroundPrompt = useCallback((value) => {
        setPrompts(p => ({ ...p, productBackground: value }));
    }, []);

    const [conceptState, setConceptState] = useState<'idle' | 'loading' | 'completed'>('idle');
    const [proSettings, setProSettings] = useState<ProSettings>({
        cameraAngle: CAMERA_ANGLES[0].value,
        style: STYLES[0].value,
        lighting: '', aivideoautoModel: '', aivideoautoVideoModel: '',
        lens: '', aperture: '', camera: '', iso: '',
        aivideoautoMode: 'fast', aivideoautoRatio: '16:9', aivideoautoResolution: '720p',
    });
    
    useEffect(() => { setConceptState('idle'); }, [detailedPrompt, proSettings.style, proSettings.cameraAngle]);

    const [seed, setSeed] = useState(Math.floor(Math.random() * 100000));
    const [numVariations, setNumVariations] = useState(2);

    // Consolidated Modal State
    const [modalState, setModalState] = useState({
        fullscreen: null,
        videoPrompt: { isOpen: false, image: null },
        confirmation: { isOpen: false, title: '', children: null, onConfirm: () => {} },
        crop: { isOpen: false, imageUrl: null, onConfirm: null, aspect: '9:16' },
        settings: { isOpen: false },
        storyboardDirector: { isOpen: false },
    });

    const openModal = useCallback((modal, payload) => {
        setModalState(prev => ({ ...prev, [modal]: { ...prev[modal], isOpen: true, ...payload }}));
    }, []);

    const closeModal = useCallback((modal) => {
        setModalState(prev => ({ ...prev, [modal]: { ...prev[modal], isOpen: false }}));
    }, []);

    const showConfirmation = useCallback((title: string, children: React.ReactNode, onConfirm: () => void) => {
        openModal('confirmation', { title, children, onConfirm: () => {
            onConfirm();
            closeModal('confirmation');
        }});
    }, [openModal, closeModal]);
    
    const value = {
        // API & Service State
        selectedService, setSelectedService,
        aivideoautoAccessToken, setAivideoautoAccessToken,
        flowCookie, setFlowCookie, // Export Flow Cookie logic
        googleApiKeys, setGoogleApiKeys,
        aivideoautoModels, setAivideoautoModels,
        aivideoautoVideoModels, setAivideoautoVideoModels,
        
        // App Mode & Global Settings
        mode, setMode,
        aspect, setAspect,

        // Prompts & Generation Settings
        detailedPrompt, setDetailedPrompt,
        productBackgroundPrompt, setProductBackgroundPrompt,
        conceptState, setConceptState,
        proSettings, setProSettings,
        seed, setSeed,
        numVariations, setNumVariations,

        // Modals
        modalState, openModal, closeModal, showConfirmation
    };

    return (
        <AppStateContext.Provider value={value}>
            {children}
        </AppStateContext.Provider>
    );
};

export const useAppState = () => {
    const context = useContext(AppStateContext);
    if (!context) {
        throw new Error('useAppState must be used within an AppStateProvider');
    }
    return context;
};