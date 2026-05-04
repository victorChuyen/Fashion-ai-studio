// @ts-nocheck
import React from 'react';
import { AnimatePresence, motion, Reorder } from 'framer-motion';
import { Film, Download, Trash2, GripVertical, X } from 'lucide-react';
import { Card, Button, Tooltip } from './ui';
import { cn } from '../lib/utils';
import { useGenerationState } from '../context/GenerationContext';

export const StoryboardDock = ({ onOpenDirectorModal, onDownloadStoryboard, onClearStoryboard, isGenerating }) => {
    const { storyboardItems, setStoryboardItems } = useGenerationState();
    const totalItems = storyboardItems.length;

    const handleRemoveItem = (id) => {
        setStoryboardItems(prev => prev.filter(i => i.id !== id));
    };

    return (
        <AnimatePresence>
            {totalItems > 0 && (
                <div className="storyboard-dock">
                    <motion.div
                        className="container mx-auto max-w-screen-2xl"
                        initial={{ y: 300, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 300, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                    >
                        <Card className="flex flex-col sm:flex-row items-center p-2 sm:p-3 gap-2 sm:gap-4 shadow-2xl">
                            <div className="w-full sm:w-32 flex-shrink-0 flex sm:flex-col items-center justify-center text-center">
                                 <h4 className="font-bold text-lg text-slate-100">Storyboard</h4>
                                 <p className="text-sm text-slate-400 ml-2 sm:ml-0">Kéo để sắp xếp</p>
                                 <GripVertical className="h-6 w-6 text-slate-600 hidden sm:block mt-2" />
                            </div>

                            <div className="w-full flex-1 border-t sm:border-t-0 sm:border-l sm:border-r border-slate-700/50 pt-2 sm:pt-0 sm:px-4">
                                <Reorder.Group
                                    axis="x"
                                    values={storyboardItems}
                                    onReorder={setStoryboardItems}
                                    className="flex gap-4 h-[7rem] sm:h-[8rem] items-center hide-scrollbar overflow-x-auto py-2"
                                    style={{ listStyle: 'none' }}
                                >
                                    {storyboardItems.map((item, index) => (
                                        <Reorder.Item key={item.id} value={item} className="relative flex-shrink-0 transition-shadow duration-300 hover:shadow-cyan-500/30">
                                            <div className="relative">
                                                <span className="absolute top-0 left-0 z-10 bg-black/70 text-white text-xs font-bold rounded-br-lg px-2 py-1">{index + 1}</span>
                                                <img src={item.url} alt={`Cảnh ${index + 1}`} className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-lg border-2 border-slate-700" />
                                                <Tooltip text={`Xóa cảnh ${index + 1}`}>
                                                    <button
                                                        onClick={() => handleRemoveItem(item.id)}
                                                        className="absolute top-[-8px] right-[-8px] z-20 p-1 bg-red-600 text-white rounded-full hover:bg-red-500 transition-colors shadow-md"
                                                        aria-label={`Xóa cảnh ${index + 1}`}
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </button>
                                                </Tooltip>
                                            </div>
                                        </Reorder.Item>
                                    ))}
                                </Reorder.Group>
                            </div>

                            <div className="flex flex-col gap-2 w-full sm:w-48 flex-shrink-0 px-2 sm:px-0">
                               <Button
                                    variant="ai"
                                    className={cn("w-full gap-2", totalItems > 0 && !isGenerating && "generate-button-pulse")}
                                    onClick={onOpenDirectorModal}
                                    disabled={totalItems === 0 || isGenerating}
                                >
                                    <Film className="h-4 w-4" />
                                    {isGenerating ? 'Đang tạo...' : `Tạo Video (${totalItems})`}
                                </Button>
                                 <div className="flex gap-2">
                                    <Tooltip text={`Tải Storyboard (${totalItems} ảnh)`}>
                                         <Button className="flex-1" variant="secondary" onClick={onDownloadStoryboard} disabled={totalItems === 0}><Download className="h-4 w-4" /></Button>
                                    </Tooltip>
                                    <Tooltip text="Xóa toàn bộ Storyboard">
                                        <Button className="flex-1" variant="outline" onClick={onClearStoryboard} disabled={totalItems === 0}><Trash2 className="h-4 w-4" /></Button>
                                    </Tooltip>
                                </div>
                            </div>
                        </Card>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
