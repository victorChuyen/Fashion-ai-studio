// @ts-nocheck
import { useState, useEffect } from 'react';
import { WardrobeItem, CurrentOutfitItem, CurrentAccessoryItem } from '../types';
import { apiClient } from '../api';
import { parseApiError } from '../lib/utils';


interface UseWardrobeProps {
    initialOutfit?: CurrentOutfitItem[];
}

export const useWardrobe = ({ initialOutfit = [] }: UseWardrobeProps = {}) => {
    const [currentOutfitItems, setCurrentOutfitItems] = useState<CurrentOutfitItem[]>(initialOutfit);
    const [currentOutfitAccessories, setCurrentOutfitAccessories] = useState<CurrentAccessoryItem[]>([]);
    const [newItem, setNewItem] = useState({ type: "Áo", ten: "", mauSac: "", chatLieu: "" });
    
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    
    useEffect(() => {
        const accessories = currentOutfitAccessories;
        return () => {
            accessories.forEach(item => URL.revokeObjectURL(item.previewUrl));
        };
    }, [currentOutfitAccessories]);

    const addItemToOutfit = (item: Partial<WardrobeItem>) => {
        if (!item.ten?.trim()) return;
        const finalItem: CurrentOutfitItem = {
            id: crypto.randomUUID(),
            type: item.type || 'Khác',
            ten: item.ten,
            mauSac: item.mauSac,
            chatLieu: item.chatLieu,
            imageData: item.imageData,
            moTaChiTiet: item.moTaChiTiet,
        };
        setCurrentOutfitItems(prev => [finalItem, ...prev]);
        setNewItem({ type: "Áo", ten: "", mauSac: "", chatLieu: "" });
    };
    
    const addItemsFromSmartModal = (newItems: Partial<WardrobeItem>[]) => {
        const currentItemNames = new Set(currentOutfitItems.map(i => i.ten.toLowerCase().trim()));
        const itemsToAdd = newItems.filter(item => item.ten && !currentItemNames.has(item.ten.toLowerCase().trim()));
        itemsToAdd.forEach(item => addItemToOutfit(item));
    };

    const addItemsFromText = async (text: string) => {
        if (!text.trim()) return;
        setIsAnalyzing(true);
        try {
            const { items } = await apiClient.analyzeTextForItems(text);
            if (items && items.length > 0) {
                addItemsFromSmartModal(items);
            } else {
                alert("AI không tìm thấy item nào trong văn bản của bạn. Vui lòng thử mô tả chi tiết hơn.");
            }
        } catch (e) {
            console.error(e);
            alert(parseApiError(e));
        } finally {
            setIsAnalyzing(false);
        }
    };
    
    const addSuggestedItems = (items: WardrobeItem[]) => {
        if (items && items.length > 0) {
            addItemsFromSmartModal(items);
        }
    };

    const removeItemFromOutfit = (id: string) => {
        setCurrentOutfitItems(prev => prev.filter(x => x.id !== id));
    };

    const clearCurrentOutfit = () => {
        setCurrentOutfitItems([]);
        currentOutfitAccessories.forEach(item => URL.revokeObjectURL(item.previewUrl));
        setCurrentOutfitAccessories([]);
    };

    const handleAddAccessories = (files: File[]) => {
        if (!files || files.length === 0) return;
        const currentCount = currentOutfitAccessories.length;
        const MAX_ACCESSORIES = 4;
        if (currentCount >= MAX_ACCESSORIES) {
            alert(`Bạn chỉ có thể thêm tối đa ${MAX_ACCESSORIES} phụ kiện.`);
            return;
        }
        const filesToAdd = files.slice(0, MAX_ACCESSORIES - currentCount);
        const newItems: CurrentAccessoryItem[] = filesToAdd.map(file => ({
            id: crypto.randomUUID(),
            file: file,
            previewUrl: URL.createObjectURL(file)
        }));
        setCurrentOutfitAccessories(prev => [...prev, ...newItems]);
    };

    const handleRemoveAccessory = (id: string) => {
        setCurrentOutfitAccessories(prev => {
            const itemToRemove = prev.find(item => item.id === id);
            if (itemToRemove) URL.revokeObjectURL(itemToRemove.previewUrl);
            return prev.filter(item => item.id !== id);
        });
    };

    const updateAccessory = (id: string, updates: Partial<CurrentAccessoryItem>) => {
        setCurrentOutfitAccessories(prev => {
            const oldItem = prev.find(item => item.id === id);
            // If we are providing a new URL, revoke the old one.
            if (oldItem && updates.previewUrl && oldItem.previewUrl !== updates.previewUrl && oldItem.previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(oldItem.previewUrl);
            }
            return prev.map(item =>
                item.id === id ? { ...item, ...updates } : item
            );
        });
    };

    return {
        currentOutfitItems,
        currentOutfitAccessories,
        newItem,
        isAnalyzing,
        setNewItem,
        addItemsFromText,
        addSuggestedItems,
        removeItemFromOutfit,
        clearCurrentOutfit,
        handleAddAccessories,
        handleRemoveAccessory,
        updateAccessory,
    };
};