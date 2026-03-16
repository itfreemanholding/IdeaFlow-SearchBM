import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Trash2, GripVertical, Pencil } from 'lucide-react';

const SortableItem = ({ item, onDelete, onUpdate, simulatedGap }) => {
    // We use a prefix system so DndContext can differentiate Drafts vs Params mapping to identical Postgres Serial IDs
    const sortableId = `param_${item.id}`;
    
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
            type: 'Param',
            item
        }
    });

    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(item.content);

    const gapStyle = simulatedGap === 'before' ? { marginTop: '40px' } 
                   : simulatedGap === 'after'  ? { marginBottom: '40px' } 
                   : {};

    const style = {
        transform: CSS.Transform.toString(transform),
        transition: transition || 'margin 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
        zIndex: isDragging ? 0 : 1,
        opacity: isDragging ? 0.3 : 1,
        ...gapStyle
    };

    const handleSave = () => {
        if (editValue.trim() !== item.content) {
            onUpdate(item.id, editValue.trim());
        }
        setIsEditing(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            setEditValue(item.content);
            setIsEditing(false);
        }
    };

    return (
        <div 
            ref={setNodeRef} 
            style={style}
            className={`group bg-white border ${isDragging ? 'border-blue-400 shadow-md ring-2 ring-blue-400/20' : 'border-slate-200'} rounded-xl p-3 sm:p-4 shadow-sm hover:shadow-md transition-all hover:border-slate-300 relative flex items-start gap-2`}
        >
            {/* Drag Handle */}
            <div 
                {...attributes} 
                {...listeners}
                className="mt-0.5 -ml-1.5 p-1 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing touch-none"
            >
                <GripVertical size={16} />
            </div>

            {/* Content Area */}
            {isEditing ? (
                <textarea
                    autoFocus
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleSave}
                    onKeyDown={handleKeyDown}
                    className="flex-1 w-full text-sm text-slate-900 border-b-2 border-slate-300 focus:border-blue-500 outline-none bg-slate-50 rounded pl-1 resize-none overflow-hidden custom-scrollbar"
                    style={{ minHeight: '40px' }}
                />
            ) : (
                <p className="text-sm text-slate-700 leading-relaxed font-medium flex-1 whitespace-pre-wrap break-words py-0.5">
                    {item.content}
                </p>
            )}
            
            {/* Action Buttons */}
            <div className="flex flex-col opacity-0 group-hover:opacity-100 transition-opacity -mr-2 -mt-1">
                <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsEditing(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-md"
                    title="Edit item text"
                >
                    <Pencil size={14} />
                </button>
                <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md"
                    title="Delete item"
                >
                    <Trash2 size={14} />
                </button>
            </div>
        </div>
    );
};

export default React.memo(SortableItem);
