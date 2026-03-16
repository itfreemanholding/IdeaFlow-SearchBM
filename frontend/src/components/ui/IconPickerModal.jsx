import React from 'react';
import { X } from 'lucide-react';
import { ICON_MAP, ICON_NAMES } from '../../utils/iconMap';
const COLORS = [
    { name: 'slate',   bg: 'bg-slate-500',   ring: 'ring-slate-500' },
    { name: 'blue',    bg: 'bg-blue-500',    ring: 'ring-blue-500' },
    { name: 'emerald', bg: 'bg-emerald-500', ring: 'ring-emerald-500' },
    { name: 'amber',   bg: 'bg-amber-500',   ring: 'ring-amber-500' },
    { name: 'purple',  bg: 'bg-purple-500',  ring: 'ring-purple-500' },
    { name: 'rose',    bg: 'bg-rose-500',    ring: 'ring-rose-500' },
    { name: 'indigo',  bg: 'bg-indigo-500',  ring: 'ring-indigo-500' },
    { name: 'cyan',    bg: 'bg-cyan-500',    ring: 'ring-cyan-500' },
];

const IconPickerModal = ({ isOpen, onClose, onIconSelect, onColorSelect, currentIcon, currentColor }) => {
    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
            onPointerDown={(e) => {
                // If user clicks the backdrop directly, close it
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
        >
            <div 
                className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
                onPointerDown={(e) => e.stopPropagation()} // Prevent drag interference inside modal
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-100">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">Выберите иконку</h2>
                        <p className="text-sm text-slate-500 mt-0.5">Выберите ассоциативную иконку для колонки</p>
                    </div>
                    <button
                        onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
                        className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Colors */}
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50">
                    <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Цвет колонки</p>
                    <div className="flex flex-wrap gap-2">
                        {COLORS.map(c => (
                            <button
                                key={c.name}
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onColorSelect(c.name);
                                }}
                                className={`w-8 h-8 rounded-full transition-transform focus:outline-none ${c.bg} ${currentColor === c.name ? 'ring-2 ring-offset-2 ' + c.ring + ' scale-110' : 'hover:scale-110 hover:opacity-90'}`}
                                title={c.name}
                            />
                        ))}
                    </div>
                </div>

                {/* Grid */}
                <div className="p-4 max-h-[50vh] overflow-y-auto">
                    <div className="grid grid-cols-6 sm:grid-cols-8 gap-3">
                        {ICON_NAMES.map(name => {
                            const IconCmp = ICON_MAP[name];
                            const isSelected = currentIcon === name;
                            
                            return (
                                <button
                                    key={name}
                                    onPointerDown={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        onIconSelect(name);
                                    }}
                                    className={`
                                        flex items-center justify-center p-3 rounded-xl transition-all aspect-square
                                        hover:scale-110 active:scale-95
                                        ${isSelected 
                                            ? 'bg-blue-100 text-blue-600 ring-2 ring-blue-500 shadow-sm' 
                                            : 'bg-slate-50 text-slate-600 hover:bg-slate-200 hover:text-slate-900 border border-slate-100'
                                        }
                                    `}
                                    title={name}
                                >
                                    <IconCmp size={24} />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IconPickerModal;
