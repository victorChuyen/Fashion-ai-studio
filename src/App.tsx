
// @ts-nocheck
import React from 'react';
import { AnimatePresence } from 'framer-motion';

// Context Providers
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { WardrobeProvider } from './context/WardrobeContext';
import { GenerationProvider, useGenerationState } from './context/GenerationContext';
import { AuthProvider, useAuth } from './context/AuthContext';

// Components
import { SettingsColumn } from './components/SettingsColumn';
import { WardrobeColumn } from './components/WardrobeColumn';
import { ResultsColumn } from './components/ResultsColumn';
import { Header } from './components/Header';
import { StoryboardDock } from './components/StoryboardDock';
import { TabNavBar } from './components/TabNavBar';
import { LoginScreen } from './components/LoginScreen';
import {
    FullscreenViewer,
    VideoPromptModal,
    ConfirmationModal,
    CropModal,
    SettingsModal,
    AIStoryboardDirectorModal,
} from './components/modals';

// --- Main App Layout Component ---
const AppLayout = () => {
    // Hooks to get state and dispatchers from context
    const { modalState, closeModal, openModal, showConfirmation } = useAppState();
    const { isBatchGeneratingVideos, storyboardItems, isSuggestingAllPrompts, handleDownloadStoryboard, clearStoryboard, genImages, genVideos, isGenerating } = useGenerationState();
    const { user, loading, isGuest } = useAuth();

    const [activeTab, setActiveTab] = React.useState('staging');

    if (loading) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-[#0D0C22]">
                <div className="flex flex-col items-center">
                    <div className="loader ease-linear rounded-full border-4 border-t-4 border-cyan-500 h-12 w-12 animate-spin mb-4"></div>
                    <p className="text-slate-400 animate-pulse">Đang khởi động Studio...</p>
                </div>
            </div>
        );
    }

    // Nếu không có user VÀ không phải chế độ khách, hiển thị LoginScreen
    if (!user && !isGuest) {
        return <LoginScreen />;
    }

    return (
        <>
            <main className="h-screen flex flex-col">
                <Header onOpenSettings={() => openModal('settings')} />
                <div className="flex-1 min-h-0 relative">
                    <div className="full-tab-panel" data-visible={activeTab === 'staging'}>
                        <div className="tab-content-staging">
                            <WardrobeColumn />
                        </div>
                    </div>
                    <div className="full-tab-panel" data-visible={activeTab === 'controls'}>
                        <div className="tab-content-controls">
                            <SettingsColumn />
                        </div>
                    </div>
                    <div className="full-tab-panel" data-visible={activeTab === 'library'}>
                        <div className="tab-content-library">
                            <ResultsColumn />
                        </div>
                    </div>
                </div>
            </main>

            <TabNavBar
                activeTab={activeTab}
                onTabChange={setActiveTab}
                imageCount={genImages.length}
                videoCount={genVideos.length}
                isGenerating={isGenerating}
            />

            <StoryboardDock
                storyboardItems={storyboardItems}
                onOpenDirectorModal={() => openModal('storyboardDirector')}
                onDownloadStoryboard={handleDownloadStoryboard}
                onClearStoryboard={clearStoryboard}
                isGenerating={isBatchGeneratingVideos || isSuggestingAllPrompts}
            />

            {/* --- Modals --- */}
            <AnimatePresence>
                {modalState.fullscreen?.isOpen && (
                    <FullscreenViewer content={modalState.fullscreen.content} onClose={() => closeModal('fullscreen')} />
                )}
                {modalState.videoPrompt.isOpen && (
                    <VideoPromptModal
                        {...modalState.videoPrompt}
                        onClose={() => closeModal('videoPrompt')}
                    />
                )}
                {modalState.storyboardDirector.isOpen && (
                    <AIStoryboardDirectorModal
                        isOpen={modalState.storyboardDirector.isOpen}
                        onClose={() => closeModal('storyboardDirector')}
                    />
                )}
                {modalState.confirmation.isOpen && (
                    <ConfirmationModal
                        {...modalState.confirmation}
                        onClose={() => closeModal('confirmation')}
                    >
                        {modalState.confirmation.children}
                    </ConfirmationModal>
                )}
                {modalState.crop.isOpen && (
                    <CropModal
                        {...modalState.crop}
                        onClose={() => closeModal('crop')}
                    />
                )}
                {modalState.settings.isOpen && (
                    <SettingsModal
                        isOpen={modalState.settings.isOpen}
                        onClose={() => closeModal('settings')}
                        showConfirmation={showConfirmation}
                    />
                )}
            </AnimatePresence>
        </>
    );
};


// --- App Entry Point with Providers ---
function App() {
    return (
        <AuthProvider>
            <AppStateProvider>
                <WardrobeProvider>
                    <GenerationProvider>
                        <AppLayout />
                    </GenerationProvider>
                </WardrobeProvider>
            </AppStateProvider>
        </AuthProvider>
    );
}

export default App;
