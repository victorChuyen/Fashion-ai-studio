// @ts-nocheck
import React, { createContext, useContext } from 'react';
import { useGeneration } from '../hooks/useGeneration';

const GenerationContext = createContext(null);

export const GenerationProvider = ({ children }) => {
    const generation = useGeneration();
    return (
        <GenerationContext.Provider value={generation}>
            {children}
        </GenerationContext.Provider>
    );
};

export const useGenerationState = () => {
    const context = useContext(GenerationContext);
    if (!context) {
        throw new Error('useGenerationState must be used within a GenerationProvider');
    }
    return context;
};
