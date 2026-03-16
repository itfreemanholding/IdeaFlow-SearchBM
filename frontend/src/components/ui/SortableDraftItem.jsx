import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Edit2, Trash2, Plus, GripVertical } from 'lucide-react';

const SortableDraftItem = ({ draft, onUpdate, onDelete, onConvert, simulatedGap }) => {
    // Prefix system to avoid dnd-kit collision crashes with Search Params
    const sortableId = `draft_${draft.id}`;
    
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ 
        id: sortableId,
        data: {
            type: 'Draft',
            draft
        }
    });

    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(draft.text);

    const gapStyle = simulatedGap === 'before' ? { marginLeft: '60px' } 
                   : simulatedGap === 'after'  ? { marginRight: '60px' } 
                   : {};

    const style = {
        transform: CSS.Transform.toString(transform),
        transition: transition || 'margin 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
        zIndex: isDragging ? 0 : 1,
        opacity: isDragging ? 0.3 : 1,
        ...gapStyle
    };

    const handleSave = () => {
        if (editValue.trim() !== draft.text) {
            onUpdate(draft.id, editValue.trim());
        }
        setIsEditing(false);
    };

    return (
        <div 
            ref={setNodeRef} 
            style={style} 
            className="flex-shrink-0 w-80 bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col hover:border-blue-300 transition-colors group relative"
        >
            <div 
                {...attributes} 
                {...listeners} 
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <GripVertical size={16} />
            </div>

            <div className="pl-6 flex-1 flex flex-col">
                {isEditing ? (
                    <div className="flex-1 mb-4 flex flex-col">
                        <textarea
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-full text-sm rounded-lg border border-blue-300 p-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white min-h-[5rem] custom-scrollbar resize-none"
                            autoFocus
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSave();
                                }
                                if (e.key === 'Escape') setIsEditing(false);
                            }}
                        />
                        <div className="flex items-center gap-2 mt-2 self-end">
                            <button 
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    setIsEditing(false);
                                }}
                                className="p-1 px-2 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors"
                            >
                                Отмена
                            </button>
                            <button 
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleSave();
                                }}
                                className="p-1 px-2 text-xs font-medium bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-md transition-colors flex items-center gap-1"
                            >
                                Сохранить
                           </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <p className="text-sm text-slate-700 flex-1 whitespace-pre-wrap line-clamp-3 mb-4">{draft.text}</p>
                        
                        <button
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsEditing(true);
                            }}
                            className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-10 p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md bg-slate-50 border border-transparent hover:border-blue-100 shadow-sm"
                            title="Edit Draft"
                        >
                            <Edit2 size={14} />
                        </button>
                        
                        <button
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(draft.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md bg-slate-50 border border-transparent hover:border-red-100 shadow-sm"
                            title="Delete Draft"
                        >
                            <Trash2 size={14} />
                        </button>
                    </>
                )}
                <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onConvert(draft);
                    }}
                    className="w-full py-2 px-3 bg-white border border-slate-200 text-blue-600 text-sm font-medium rounded-lg hover:bg-blue-50 hover:border-blue-200 transition-all flex items-center justify-center gap-2 group-hover:shadow-sm mt-auto"
                >
                    <Plus size={16} /> Convert to BM
                </button>
            </div>
        </div>
    );
};

export default React.memo(SortableDraftItem);
