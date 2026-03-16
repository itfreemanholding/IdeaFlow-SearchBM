import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import PageLayout from '../components/PageLayout';
import { Layers, Loader2, Play, Edit2, Check, MessageSquare, Plus, Trash2, PencilLine, EyeOff, Eye } from 'lucide-react';
import CreateBMModal from '../components/ui/CreateBMModal';
import EditBMModal from '../components/ui/EditBMModal';
import ConfirmDeleteModal from '../components/ui/ConfirmDeleteModal';

const METRIC_COLUMNS = [
    { key: 'business_type', label: 'B2B / B2C / B2G', placeholder: 'Например: B2B' },
    { key: 'idea_space', label: 'Idea Space', placeholder: 'AI, SaaS, Robots, Energy...' },
    { key: 'target_audience', label: 'Целевая Аудитория', placeholder: 'Кого мы спасаем?' },
    { key: 'problem', label: 'Проблема', placeholder: 'Какую боль решаем?' },
    { key: 'solution', label: 'Решение', placeholder: 'Как мы это делаем?' },
    { key: 'model_type', label: 'Тип Модели', placeholder: 'Рабочая БМ или Инновация?' },
    { key: 'competitors', label: 'Конкуренты', placeholder: 'Названия и ссылки на сайты конкурентов' },
    { key: 'market_size', label: 'Объем Рынка (TAM)', placeholder: 'Размер рынка ($)' },
    { key: 'capital_req', label: 'Требуемый Капитал', placeholder: '$1k - $5k' },
    { key: 'time_to_launch', label: 'Время до Запуска', placeholder: '2-4 недели' },
    { key: 'complexity', label: 'Сложность (1-10)', placeholder: '10' },
    { key: 'confidence', label: 'Уверенность (1-10)', placeholder: '8' }
];

const CompareBM = () => {
    const navigate = useNavigate();
    const [bms, setBms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showHidden, setShowHidden] = useState(false);
    
    const [editingCell, setEditingCell] = useState({ bmId: null, metricKey: null });
    const [editDraft, setEditDraft] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingBM, setEditingBM] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [bmToDelete, setBmToDelete] = useState(null);

    useEffect(() => {
        fetchBMs();
    }, []);

    const fetchBMs = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:4005/api/current-bms');
            // Filter out launched/abandoned if desired, or just show everything.
            // For now, let's prefer 'Idea' and 'Researching' but show all for completeness
            setBms(response.data);
        } catch (error) {
            console.error('Failed to fetch business models:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCellClick = (bmId, metricKey, currentValue) => {
        setEditingCell({ bmId, metricKey });
        setEditDraft(currentValue || '');
    };

    const handleSaveCell = async (bmId) => {
        setIsSaving(true);
        try {
            // Find the current BM
            const targetBM = bms.find(b => b.id === bmId);
            const currentMetrics = targetBM.comparison_metrics || {};
            
            // Generate the new payload
            const newMetrics = {
                ...currentMetrics,
                [editingCell.metricKey]: editDraft
            };

            // Call API
            await axios.put(`http://localhost:4005/api/current-bms/${bmId}/metrics`, newMetrics);
            
            // Mutate local state
            setBms(bms.map(bm => bm.id === bmId ? { ...bm, comparison_metrics: newMetrics } : bm));
            
            // Close editing
            setEditingCell({ bmId: null, metricKey: null });
        } catch (error) {
            console.error('Failed to save metric:', error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleLaunchAnalysis = async (bm) => {
        // If it's just an Idea, maybe optionally auto-promote it to 'Building' and then transfer
        if (bm.status === 'Idea' || bm.status === 'Researching') {
            try {
                await axios.put(`http://localhost:4005/api/current-bms/${bm.id}`, {
                    title: bm.title,
                    description: bm.description,
                    status: 'Building'
                });
            } catch (err) {
                console.error("Failed to promote BM status", err);
            }
        }
        
        // Navigate
        navigate(`/analysis/${bm.id}`);
    };

    const handleToggleHide = async (bm) => {
        const currentMetrics = bm.comparison_metrics || {};
        const isCurrentlyHidden = currentMetrics.isHidden || false;
        
        const newMetrics = {
            ...currentMetrics,
            isHidden: !isCurrentlyHidden
        };

        try {
            await axios.put(`http://localhost:4005/api/current-bms/${bm.id}/metrics`, newMetrics);
            setBms(bms.map(b => b.id === bm.id ? { ...b, comparison_metrics: newMetrics } : b));
        } catch (error) {
            console.error('Failed to toggle hide status:', error);
        }
    };

    const handleEditClick = (bm) => {
        setEditingBM(bm);
        setIsEditModalOpen(true);
    };

    const handleDeleteClick = (id) => {
        setBmToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!bmToDelete) return;
        try {
            await axios.delete(`http://localhost:4005/api/current-bms/${bmToDelete}`);
            fetchBMs();
        } catch (error) {
            console.error('Failed to delete business model:', error);
            alert("Failed to delete business model");
        } finally {
            setIsDeleteModalOpen(false);
            setBmToDelete(null);
        }
    };

    const displayedBms = bms.filter(bm => {
        const isHidden = bm.comparison_metrics?.isHidden;
        if (showHidden) return isHidden;
        return !isHidden;
    });

    return (
        <PageLayout>
            <main className="flex-1 flex flex-col h-full overflow-hidden z-10 relative">
                {/* Header */}
                <header className="glass bg-white/50 border-b border-slate-200 p-4 md:p-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
                    <div className="flex items-center gap-3">
                        <Layers className="text-slate-400" size={24} />
                        <h2 className="text-xl font-semibold text-slate-900">
                            Сравнение БМ (Comparison Matrix)
                        </h2>
                    </div>

                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => setShowHidden(!showHidden)}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${showHidden ? 'bg-slate-800 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                        >
                            {showHidden ? <Eye size={16} /> : <EyeOff size={16} />}
                            {showHidden ? 'Hide Hidden' : 'Show Hidden'}
                        </button>
                        <button 
                            onClick={() => setIsCreateModalOpen(true)}
                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md shadow-blue-500/20"
                        >
                            <Plus size={16} />
                            New Model
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                            <Loader2 className="animate-spin text-blue-500" size={40} />
                        </div>
                    ) : bms.length === 0 ? (
                        <div className="text-center p-12 bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-2xl mx-auto mt-12">
                            <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 transform -rotate-6">
                                <Layers size={32} />
                            </div>
                            <h3 className="text-2xl font-bold text-slate-900 mb-3">No Models to Compare</h3>
                            <p className="text-slate-500 mb-6">Create a business model in "Текущие БМ" first to start comparing ideas. If you have hidden models, try toggling 'Show Hidden'.</p>
                        </div>
                    ) : displayedBms.length === 0 ? (
                        <div className="text-center p-12 bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-2xl mx-auto mt-12">
                            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-6">
                                <EyeOff size={32} />
                            </div>
                            <h3 className="text-xl font-semibold text-slate-900 mb-2">All Models Hidden</h3>
                            <p className="text-slate-500">You have hidden all models from the comparison matrix. Click 'Show Hidden' to view them.</p>
                        </div>
                    ) : (
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-full animate-in fade-in">
                            <div className="overflow-x-auto overflow-y-auto custom-scrollbar flex-1 relative">
                                <table className="w-full text-left border-collapse min-w-[1200px]">
                                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10 shadow-sm">
                                        <tr>
                                            <th className="py-4 px-6 font-semibold text-sm text-slate-700 w-48 sticky left-0 bg-slate-50 border-r border-slate-200 z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                                Business Model
                                            </th>
                                            {METRIC_COLUMNS.map(col => (
                                                <th key={col.key} className="py-4 px-6 font-semibold text-sm text-slate-600 min-w-[180px]">
                                                    {col.label}
                                                </th>
                                            ))}
                                            <th className="py-4 px-6 font-semibold text-sm text-slate-600 text-center w-32 sticky right-0 bg-slate-50 border-l border-slate-200 z-20 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 relative z-0">
                                        {displayedBms.map((bm) => {
                                            const metrics = bm.comparison_metrics || {};
                                            return (
                                                <tr key={bm.id} className="hover:bg-blue-50/30 transition-colors group">
                                                    
                                                    {/* Sticky Row Header */}
                                                    <td className="py-3 px-6 sticky left-0 bg-white group-hover:bg-slate-50 border-r border-slate-200 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                                        <div className="font-semibold text-slate-900 truncate" title={bm.title}>
                                                            {bm.title}
                                                        </div>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="text-[10px] font-medium px-2 py-0.5 rounded-md inline-block bg-slate-100 text-slate-500">
                                                                {bm.status}
                                                            </div>
                                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button 
                                                                    onClick={() => handleToggleHide(bm)}
                                                                    className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                                                                    title={bm.comparison_metrics?.isHidden ? "Unhide Model" : "Hide Model"}
                                                                >
                                                                    {bm.comparison_metrics?.isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                                                                </button>
                                                                <button 
                                                                    onClick={() => handleEditClick(bm)}
                                                                    className="p-1 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-md transition-colors"
                                                                    title="Edit Model"
                                                                >
                                                                    <PencilLine size={14} />
                                                                </button>
                                                                <button 
                                                                    onClick={() => handleDeleteClick(bm.id)}
                                                                    className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                                    title="Delete Model"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    
                                                    {/* Dynamic Cells */}
                                                    {METRIC_COLUMNS.map(col => {
                                                        const isEditing = editingCell.bmId === bm.id && editingCell.metricKey === col.key;
                                                        const val = metrics[col.key];

                                                        return (
                                                            <td key={col.key} className="py-2 px-4 relative align-top min-w-[180px]">
                                                                {isEditing ? (
                                                                    <div className="relative animate-in zoom-in-95 duration-100 z-20">
                                                                        <textarea
                                                                            autoFocus
                                                                            value={editDraft}
                                                                            onChange={(e) => setEditDraft(e.target.value)}
                                                                            className="w-full text-sm border-2 border-blue-500 rounded-lg p-2.5 focus:outline-none focus:ring-4 focus:ring-blue-500/20 bg-white shadow-lg resize-none min-h-[80px]"
                                                                            placeholder={col.placeholder}
                                                                            onKeyDown={(e) => {
                                                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                                                    e.preventDefault();
                                                                                    handleSaveCell(bm.id);
                                                                                }
                                                                                if (e.key === 'Escape') {
                                                                                    setEditingCell({ bmId: null, metricKey: null });
                                                                                }
                                                                            }}
                                                                        />
                                                                        <div className="absolute -bottom-8 right-0 flex gap-2">
                                                                            <button 
                                                                                onClick={() => handleSaveCell(bm.id)}
                                                                                disabled={isSaving}
                                                                                className="bg-blue-600 hover:bg-blue-700 text-white rounded-md p-1.5 shadow-md flex items-center justify-center disabled:opacity-50"
                                                                            >
                                                                                {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <div 
                                                                        onClick={() => handleCellClick(bm.id, col.key, val)}
                                                                        className={`w-full min-h-[60px] p-2.5 rounded-lg border-2 border-transparent hover:border-blue-100 hover:bg-blue-50/50 cursor-text transition-all text-sm group/cell flex flex-col justify-start relative ${!val ? 'text-slate-400 italic' : 'text-slate-700'}`}
                                                                    >
                                                                        {val || col.placeholder}
                                                                        
                                                                        <div className="absolute top-2 right-2 opacity-0 group-hover/cell:opacity-100 text-blue-400 transition-opacity">
                                                                            <Edit2 size={14} />
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </td>
                                                        );
                                                    })}

                                                    {/* Sticky Right Action Column */}
                                                    <td className="py-4 px-6 sticky right-0 bg-white group-hover:bg-slate-50 border-l border-slate-200 z-10 text-center shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                                        <button 
                                                            onClick={() => handleLaunchAnalysis(bm)}
                                                            className="flex flex-col items-center justify-center gap-1 w-full p-2 rounded-xl text-blue-600 hover:bg-blue-50 hover:text-blue-700 font-medium transition-colors text-xs border border-transparent hover:border-blue-100"
                                                        >
                                                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                                                                <Play fill="currentColor" size={14} />
                                                            </div>
                                                            Launch
                                                        </button>
                                                    </td>

                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <CreateBMModal 
                isOpen={isCreateModalOpen} 
                onClose={() => setIsCreateModalOpen(false)} 
                onSuccess={fetchBMs}
            />

            <EditBMModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSuccess={fetchBMs}
                initialData={editingBM}
            />

            <ConfirmDeleteModal
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false);
                    setBmToDelete(null);
                }}
                onConfirm={confirmDelete}
            />
        </PageLayout>
    );
};

export default CompareBM;
