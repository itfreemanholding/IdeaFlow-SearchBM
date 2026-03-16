import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Loader2, Calendar, Target, LayoutTemplate, Trash2, GripVertical, PencilLine } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import PageLayout from '../components/PageLayout';
import CreateBMModal from '../components/ui/CreateBMModal';
import EditBMModal from '../components/ui/EditBMModal';
import ConfirmDeleteModal from '../components/ui/ConfirmDeleteModal';
import axios from 'axios';
import { format, parseISO } from 'date-fns';

const SortableRow = ({ bm, getStatusStyle, handleDelete, handleEdit }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: bm.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.8 : 1,
        backgroundColor: isDragging ? '#f8fafc' : undefined,
        position: isDragging ? 'relative' : undefined,
        zIndex: isDragging ? 10 : undefined,
    };

    return (
        <tr ref={setNodeRef} style={style} className={`hover:bg-slate-50/50 transition-colors group ${isDragging ? 'shadow-md border border-blue-200 rounded-xl' : ''}`}>
            <td className="py-5 pl-4 pr-2 w-10">
                <button 
                    {...attributes} 
                    {...listeners}
                    className="p-1.5 text-slate-300 hover:text-slate-600 cursor-grab active:cursor-grabbing hover:bg-slate-100 rounded-md transition-colors"
                >
                    <GripVertical size={18} />
                </button>
            </td>
            <td className="py-5 px-6">
                <div className="flex items-start gap-3">
                    <div className="p-2 bg-slate-100 text-slate-500 rounded-lg mt-0.5 shrink-0">
                        <LayoutTemplate size={16} />
                    </div>
                    <div>
                        <div className="font-semibold text-slate-900">{bm.title}</div>
                        <div className="text-sm text-slate-500 mt-1 line-clamp-2">{bm.description || 'No description provided.'}</div>
                    </div>
                </div>
            </td>
            <td className="py-5 px-6 align-top">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStatusStyle(bm.status)}`}>
                    <Target size={12} />
                    {bm.status}
                </span>
            </td>
            <td className="py-5 px-6 align-top">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Calendar size={14} />
                    {bm.created_at ? format(parseISO(bm.created_at), 'MMM d, yyyy') : 'Unknown'}
                </div>
            </td>
            <td className="py-5 px-6 align-top text-right">
                <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        onClick={() => handleEdit(bm)}
                        className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                        title="Edit Model"
                    >
                        <PencilLine size={16} />
                    </button>
                    <button 
                        onClick={() => handleDelete(bm.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Model"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            </td>
        </tr>
    );
};

const CurrentBM = () => {
    const [bms, setBms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingBM, setEditingBM] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [bmToDelete, setBmToDelete] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5, // 5px drag intent required
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    useEffect(() => {
        fetchBMs();
    }, []);

    const fetchBMs = async () => {
        try {
            const res = await axios.get('http://localhost:4005/api/current-bms');
            // User requested to only show business models in 'Building' status
            const filteredBms = res.data.filter(bm => bm.status === 'Building');
            setBms(filteredBms);
        } catch (error) {
            console.error('Failed to fetch business models:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDragEnd = async (event) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            let newlyOrderedItems = [];

            setBms((items) => {
                const oldIndex = items.findIndex(item => item.id === active.id);
                const newIndex = items.findIndex(item => item.id === over.id);
                newlyOrderedItems = arrayMove(items, oldIndex, newIndex);
                return newlyOrderedItems;
            });

            // Fire off API request to save new order asynchronously using the computed array
            // We use setTimeout to ensure React state batching has finished setting the UI
            setTimeout(async () => {
                try {
                    const orderedIds = newlyOrderedItems.map(item => item.id);
                    await axios.put('http://localhost:4005/api/current-bms/reorder', { orderedIds });
                } catch (e) {
                    console.error("Failed to reorder items on server", e);
                }
            }, 0);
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

    const getStatusStyle = (status) => {
        switch(status) {
            case 'Idea': return 'bg-slate-100 text-slate-600 border-slate-200';
            case 'Researching': return 'bg-purple-50 text-purple-700 border-purple-200';
            case 'Building': return 'bg-emerald-50 text-emerald-700 border-emerald-200'; // Marked green
            case 'Testing': return 'bg-amber-50 text-amber-700 border-amber-200';
            case 'Launched': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
            default: return 'bg-slate-100 text-slate-600 border-slate-200';
        }
    };

    return (
        <PageLayout>
            <main className="flex-1 flex flex-col h-full overflow-hidden z-10">
                {/* Header */}
            <header className="glass bg-white/50 border-b border-slate-200 p-4 md:p-6 flex items-center justify-between sticky top-0 z-20">
                <div className="flex items-center gap-3">
                    <Briefcase className="text-slate-400" size={24} />
                    <h2 className="text-xl font-semibold text-slate-900">
                        Текущие Бизнес Модели (Current BM)
                    </h2>
                </div>
                
                <button 
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md shadow-blue-500/20"
                >
                    <Plus size={16} />
                    New Business Model
                </button>
            </header>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                {loading ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4 min-h-[400px]">
                        <Loader2 className="animate-spin text-blue-500" size={40} />
                        <p>Loading your models...</p>
                    </div>
                ) : bms.length === 0 ? (
                    <div className="text-center p-12 bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500 mx-auto mt-12">
                        <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 transform -rotate-6">
                            <Briefcase size={32} />
                        </div>
                        <h3 className="text-2xl font-bold text-slate-900 mb-3">No Active Models</h3>
                        <p className="text-slate-500 max-w-md mx-auto mb-6">
                            You aren't tracking any active business models yet. Click the button above to start planning your next big idea!
                        </p>
                        <button 
                            onClick={() => setIsCreateModalOpen(true)}
                            className="inline-flex items-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-600 px-6 py-3 rounded-xl text-sm font-medium transition-colors"
                        >
                            <Plus size={16} />
                            Create First Model
                        </button>
                    </div>
                ) : (
                    <div className="w-full mx-auto">
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="overflow-x-auto pb-4">
                                <table className="w-full min-w-[800px] text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 border-b border-slate-200">
                                            <th className="py-4 pl-4 pr-2 w-10"></th>
                                            <th className="py-4 px-6 font-semibold text-sm text-slate-600 uppercase tracking-wider w-1/3">Project</th>
                                            <th className="py-4 px-6 font-semibold text-sm text-slate-600 uppercase tracking-wider w-1/4">Status</th>
                                            <th className="py-4 px-6 font-semibold text-sm text-slate-600 uppercase tracking-wider w-1/4">Created</th>
                                            <th className="py-4 px-6 font-semibold text-sm text-slate-600 uppercase tracking-wider text-right w-1/12">Actions</th>
                                        </tr>
                                    </thead>
                                    <DndContext 
                                        sensors={sensors}
                                        collisionDetection={closestCenter}
                                        onDragEnd={handleDragEnd}
                                    >
                                        <tbody className="divide-y divide-slate-100">
                                            <SortableContext 
                                                items={bms.map(b => b.id)}
                                                strategy={verticalListSortingStrategy}
                                            >
                                                {bms.map((bm) => (
                                                    <SortableRow 
                                                        key={bm.id} 
                                                        bm={bm} 
                                                        getStatusStyle={getStatusStyle} 
                                                        handleDelete={handleDeleteClick}
                                                        handleEdit={handleEditClick}
                                                    />
                                                ))}
                                            </SortableContext>
                                        </tbody>
                                    </DndContext>
                                </table>
                            </div>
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

export default CurrentBM;
