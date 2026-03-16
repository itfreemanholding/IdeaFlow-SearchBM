import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { 
    DndContext, 
    closestCorners, 
    rectIntersection,
    KeyboardSensor, 
    PointerSensor, 
    useSensor, 
    useSensors,
    DragOverlay,
    defaultDropAnimationSideEffects,
    MeasuringStrategy,
    useDroppable
} from '@dnd-kit/core';
import { 
    SortableContext, 
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    horizontalListSortingStrategy,
    arrayMove
} from '@dnd-kit/sortable';
import PageLayout from '../components/PageLayout';
import SortableItem from '../components/ui/SortableItem';
import SortableColumn from '../components/ui/SortableColumn';
import SortableDraftItem from '../components/ui/SortableDraftItem';
import ConvertBMModal from '../components/ui/ConvertBMModal';
import ConfirmDeleteModal from '../components/ui/ConfirmDeleteModal';
import IconPickerModal from '../components/ui/IconPickerModal';
import { ICON_MAP } from '../utils/iconMap';
import { Loader2, Plus, Trash2, Lightbulb, User, Search, Map, Send, Edit2, Check, X, List, GripHorizontal, GripVertical } from 'lucide-react';

const SearchBM = () => {
    const [categories, setCategories] = useState([]);
    const [params, setParams] = useState([]);
    const [drafts, setDrafts] = useState([]);
    const [newDraftText, setNewDraftText] = useState('');
    const [loading, setLoading] = useState(true);
    const [isAddingDraft, setIsAddingDraft] = useState(false);
    const [convertingIdea, setConvertingIdea] = useState(null);
    const [editingDraftId, setEditingDraftId] = useState(null);
    const [editDraftValue, setEditDraftValue] = useState('');
    
    // Category column states
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryTitle, setNewCategoryTitle] = useState('');
    const [editingCategoryId, setEditingCategoryId] = useState(null);
    const [editCategoryTitle, setEditCategoryTitle] = useState('');
    const [columnToDelete, setColumnToDelete] = useState(null);
    const [pickingIconCategoryId, setPickingIconCategoryId] = useState(null);

    const [newInputs, setNewInputs] = useState({});
    const [isAdding, setIsAdding] = useState({});

    // Drag and Drop States
    const [activeId, setActiveId] = useState(null);
    const [activeType, setActiveType] = useState(null);
    const [activeDragItem, setActiveDragItem] = useState(null);
    const [crossPollinationProps, setCrossPollinationProps] = useState(null);
    
    // Synchronous Ref to securely track cross-container drop targets during fast browser events
    const crossColumnTargetRef = useRef(null);
    const dragItemRef = useRef(null);
    const activeTypeRef = useRef(null);

    const { setNodeRef: setDraftsNodeRef } = useDroppable({
        id: 'drafts-container',
        data: {
            type: 'DraftsContainer'
        }
    });

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [paramsRes, draftsRes, categoriesRes] = await Promise.all([
                axios.get('http://localhost:4005/api/search-params'),
                axios.get('http://localhost:4005/api/draft-ideas'),
                axios.get('http://localhost:4005/api/search-categories')
            ]);
            setParams(paramsRes.data);
            setDrafts(draftsRes.data);
            setCategories(categoriesRes.data);
            
            // Initialize dynamic states
            const initialInputs = {};
            const initialAdding = {};
            categoriesRes.data.forEach(cat => {
                initialInputs[cat.id] = '';
                initialAdding[cat.id] = false;
            });
            setNewInputs(initialInputs);
            setIsAdding(initialAdding);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddDraft = async (e) => {
        e.preventDefault();
        const text = newDraftText.trim();
        if (!text) return;

        setIsAddingDraft(true);
        try {
            const response = await axios.post('http://localhost:4005/api/draft-ideas', { text });
            setDrafts(prev => [response.data, ...prev]);
            setNewDraftText('');
        } catch (error) {
            console.error('Failed to add draft:', error);
        } finally {
            setIsAddingDraft(false);
        }
    };

    const handleUpdateDraft = useCallback(async (id, newContent) => {
        const text = newContent ? newContent.trim() : '';
        if (!text) return;

        try {
            // Optimistic update
            setDrafts(prev => prev.map(d => d.id === id ? { ...d, text } : d));
            await axios.put(`http://localhost:4005/api/draft-ideas/${id}`, { text });
        } catch (error) {
            console.error('Failed to update draft:', error);
            fetchData(); // Revert on failure
        }
    }, []); // Hook dependency is empty to perfectly memoize children

    const handleDeleteDraft = useCallback(async (id) => {
        try {
            // Optimistic deletion
            setDrafts(prev => prev.filter(d => d.id !== id));
            await axios.delete(`http://localhost:4005/api/draft-ideas/${id}`);
        } catch (error) {
            console.error('Failed to delete draft:', error);
            fetchData(); // Revert on failure
        }
    }, []);

    const handleAddSubmit = async (e, category) => {
        e.preventDefault();
        const content = newInputs[category]?.trim();
        if (!content) return;

        const colItems = params.filter(p => p.category === category);
        const lastOrder = colItems.length > 0 ? (colItems[colItems.length - 1].order_index || 0) : 0;
        const newOrderIndex = lastOrder + 1000;

        setIsAdding(prev => ({ ...prev, [category]: true }));
        try {
            const response = await axios.post('http://localhost:4005/api/search-params', {
                category,
                content,
                order_index: newOrderIndex
            });
            // Update local state without refetching to be snappy
            setParams(prev => [...prev, response.data]);
            setNewInputs(prev => ({ ...prev, [category]: '' }));
        } catch (error) {
            console.error('Failed to add param:', error);
        } finally {
            setIsAdding(prev => ({ ...prev, [category]: false }));
        }
    };

    const handleAddCategory = async (e) => {
        if (e) e.preventDefault();
        const title = newCategoryTitle.trim();
        if (!title) return;

        try {
            const newId = title.replace(/\s+/g, '-').toLowerCase() + '-' + Date.now();
            const order_index = categories.length > 0 ? (categories[categories.length - 1].order_index + 10) : 10;
            
            const reqBody = {
                id: newId,
                title,
                icon: 'List',
                color: 'slate',
                order_index
            };
            
            const res = await axios.post('http://localhost:4005/api/search-categories', reqBody);
            setCategories(prev => [...prev, res.data]);
            
            // Re-init inputs state for new category
            setNewInputs(prev => ({ ...prev, [newId]: '' }));
            setIsAdding(prev => ({ ...prev, [newId]: false }));
            
            setNewCategoryTitle('');
            setIsAddingCategory(false);
        } catch (error) {
            console.error('Failed to create category:', error);
        }
    };

    const handleUpdateCategory = async (id) => {
        const title = editCategoryTitle.trim();
        if (!title) {
            setEditingCategoryId(null);
            return;
        }

        try {
            setCategories(prev => prev.map(c => c.id === id ? { ...c, title } : c));
            setEditingCategoryId(null);
            
            await axios.put(`http://localhost:4005/api/search-categories/${id}`, { title });
        } catch (error) {
            console.error('Failed to update category:', error);
            fetchData();
        }
    };

    const handleDeleteCategory = async (id) => {
        try {
            setCategories(prev => prev.filter(c => c.id !== id));
            // Also optimistically remove the items that were in this category
            setParams(prev => prev.filter(p => p.category !== id));
            await axios.delete(`http://localhost:4005/api/search-categories/${id}`);
            setColumnToDelete(null);
        } catch (error) {
            console.error('Failed to delete category:', error);
            fetchData();
        }
    };

    const handleUpdateCategoryStyle = async (updates) => {
        if (!pickingIconCategoryId) return;
        const id = pickingIconCategoryId;
        
        try {
            // Optimistic update
            setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
            
            await axios.put(`http://localhost:4005/api/search-categories/${id}`, updates);
        } catch (error) {
            console.error('Failed to update category style:', error);
            fetchData();
        }
    };

    const handleDelete = useCallback(async (id) => {
        try {
            // Optimistic deletion
            setParams(prev => prev.filter(p => p.id !== id));
            await axios.delete(`http://localhost:4005/api/search-params/${id}`);
        } catch (error) {
            console.error('Failed to delete param:', error);
            fetchData(); // Revert on failure
        }
    }, []);

    const handleUpdate = useCallback(async (id, newContent) => {
        try {
            // Optimistic sync
            setParams(prev => prev.map(p => p.id === id ? { ...p, content: newContent } : p));
            await axios.put(`http://localhost:4005/api/search-params/${id}`, { content: newContent });
        } catch (error) {
            console.error('Failed to update param:', error);
            fetchData();
        }
    }, []);

    const handleDragStart = (event) => {
        setCrossPollinationProps(null);
        const { active } = event;
        setActiveId(active.id); // e.g., 'draft_1' or 'param_5' or 'col_1'
        const type = active.data.current?.type;
        setActiveType(type);
        activeTypeRef.current = type;
        crossColumnTargetRef.current = null; // Reset
        
        if (type === 'Param') {
            const item = params.find(p => `param_${p.id}` === active.id);
            setActiveDragItem(item);
            dragItemRef.current = item;
        } else if (type === 'Draft') {
            const draft = drafts.find(d => `draft_${d.id}` === active.id);
            setActiveDragItem(draft);
            dragItemRef.current = draft;
        }
    };

    const handleDragOver = (event) => {
        const { active, over } = event;
        if (!over) return;

        const activeType = active.data.current?.type;
        const overType = over.data.current?.type;

        // Columns don't jump containers during DragOver
        if (activeType === 'Column') return;

        const activeId = active.id;
        const overId = over.id;

        if (activeId === overId) return;

        // SCENARIO 1: Intentionally dragging an Item or Draft into a Kanban Column
        // Find the conceptual containers:
        let activeContainer = null;
        if (activeType === 'Param') activeContainer = params.find(p => `param_${p.id}` === activeId)?.category;
        else if (activeType === 'Draft') activeContainer = 'DRAFTS_INBOX';

        let overContainer = null;
        if (overType === 'Param') overContainer = params.find(p => `param_${p.id}` === overId)?.category;
        else if (overType === 'Column') overContainer = over.id; // overId is literally the Category ID strings
        else if (overType === 'Draft' || overId === 'drafts-container') overContainer = 'DRAFTS_INBOX';

        if (!activeContainer || !overContainer || activeContainer === overContainer) {
            return; // No cross-boundary jump occurring *right now*
        }

        // Track the boundary hop synchronously
        crossColumnTargetRef.current = overContainer;

        // Tracking dynamic gap location for visual displacement across Column <-> Draft boundaries
        if (activeContainer === 'DRAFTS_INBOX' || overContainer === 'DRAFTS_INBOX') {
            if (overType === 'Param' || overType === 'Draft') {
                let position = 'after';
                if (active.rect.current?.translated && over.rect) {
                    if (overType === 'Param') {
                        const isBelow = active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
                        position = isBelow ? 'after' : 'before';
                    } else if (overType === 'Draft') {
                        const isAfter = active.rect.current.translated.left > over.rect.left + over.rect.width / 2;
                        position = isAfter ? 'after' : 'before';
                    }
                }
                setCrossPollinationProps(prev => {
                    if (prev?.overId === over.id && prev?.position === position && prev?.activeType === activeType) {
                        return prev; // Break the infinite React render loop for performance
                    }
                    return {
                        overId: over.id,
                        position,
                        activeType: activeType
                    };
                });
            } else if (overType === 'Column' || overId === 'drafts-container') {
                setCrossPollinationProps(prev => {
                    if (prev?.overId === over.id && prev?.position === 'append') return prev;
                    return {
                        overId: over.id,
                        position: 'append',
                        activeType: activeType
                    };
                });
            }
            return; // We block optimistic update here!
        }
        
        // If NOT crossing boundary, clear cross-pollination hover styles
        setCrossPollinationProps(prev => prev === null ? null : null);

        // Execute Optimistic Cross-Pollination strictly for Column <-> Column
        if (activeType === 'Param' && overType === 'Param') {
            setParams(prev => {
                const activeIndex = prev.findIndex(t => `param_${t.id}` === activeId);
                const overIndex = prev.findIndex(t => `param_${t.id}` === overId);

                const newParams = [...prev];
                const [removed] = newParams.splice(activeIndex, 1);
                
                removed.category = overContainer;

                const isBelowOverItem = over && active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height;
                const modifier = isBelowOverItem ? 1 : 0;
                newParams.splice(overIndex >= 0 ? overIndex + modifier : newParams.length, 0, removed);

                return newParams;
            });
        }
        
        // Note: We don't optimistically remove Drafts mutating downwards into Columns during handleDragOver because
        // they require full PostgreSQL transformations (Draft -> Param) to render correctly as Param UI cards. 
        // We let the DragOverlay ride it out, and process the true conversion strictly inside handleDragEnd.
    };

    const handleDragEnd = async (event) => {
        const currentActiveItem = dragItemRef.current;

        setActiveId(null);
        setActiveType(null);
        setActiveDragItem(null);
        setCrossPollinationProps(null);

        const { active, over } = event;
        
        if (!over) return;

        const localActiveType = activeTypeRef.current;
        const overType = over.data.current?.type;

        // ==========================================
        // 1. COLUMN LATERAL REORDERING
        // ==========================================
        if (localActiveType === 'Column') {
            if (active.id === over.id) return;
            const oldIndex = categories.findIndex(c => c.id === active.id);
            const newIndex = categories.findIndex(c => c.id === over.id);
            if (oldIndex === -1 || newIndex === -1) return;

            let newOrderIndex = 0;
            if (newIndex === 0) newOrderIndex = (categories[0].order_index || 0) - 1000; 
            else if (newIndex === categories.length - 1) newOrderIndex = (categories[categories.length - 1].order_index || 0) + 1000;
            else {
                const prevOrder = (newIndex > oldIndex ? categories[newIndex] : categories[newIndex - 1]).order_index || 0;
                const nextOrder = (newIndex > oldIndex ? categories[newIndex + 1] : categories[newIndex]).order_index || (prevOrder + 2000);
                newOrderIndex = (prevOrder + nextOrder) / 2;
            }

            const updatedCategories = categories.map(c => c.id === active.id ? { ...c, order_index: newOrderIndex } : c)
                .sort((a, b) => (a.order_index ?? Number.MAX_SAFE_INTEGER) - (b.order_index ?? Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id));

            setCategories(updatedCategories);

            try {
                await axios.put(`http://localhost:4005/api/search-categories/${active.id}`, { order_index: newOrderIndex });
            } catch (error) {
                fetchData();
            }
            return;
        }

        // ==========================================
        // 2. DRAFTS INTERNAL HORIZONTAL REORDERING
        // ==========================================
        if (localActiveType === 'Draft' && (overType === 'Draft' || over.id === 'drafts-container')) {
            const oldIndex = drafts.findIndex(d => `draft_${d.id}` === active.id);
            const newIndex = drafts.findIndex(d => `draft_${d.id}` === over.id);
            if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

            let newOrderIndex = 0;
            if (newIndex === 0) newOrderIndex = (drafts[0].order_index || 0) - 1000; 
            else if (newIndex === drafts.length - 1) newOrderIndex = (drafts[drafts.length - 1].order_index || 0) + 1000;
            else {
                const prevOrder = (newIndex > oldIndex ? drafts[newIndex] : drafts[newIndex - 1]).order_index || 0;
                const nextOrder = (newIndex > oldIndex ? drafts[newIndex + 1] : drafts[newIndex]).order_index || (prevOrder + 2000);
                newOrderIndex = (prevOrder + nextOrder) / 2;
            }

            const newDrafts = arrayMove(drafts, oldIndex, newIndex);
            const activeDraft = newDrafts.find(d => `draft_${d.id}` === active.id);
            activeDraft.order_index = newOrderIndex;
            
            setDrafts(newDrafts.sort((a, b) => (a.order_index ?? Number.MAX_SAFE_INTEGER) - (b.order_index ?? Number.MAX_SAFE_INTEGER) || String(a.id).localeCompare(String(b.id))));

            try {
                await axios.put(`http://localhost:4005/api/draft-ideas/${activeDraft.id}`, { 
                    order_index: newOrderIndex, text: activeDraft.text
                });
            } catch (error) {
                fetchData();
            }
            return;
        }

        // ==========================================
        // 3. PARAM INTERNAL INTRA-COLUMN REORDERING
        // ==========================================
        const activeItem = localActiveType === 'Param' ? currentActiveItem : null;
        
        let targetCategory = null;
        if (overType === 'Column') targetCategory = over.id;
        else if (overType === 'Param') targetCategory = params.find(p => `param_${p.id}` === over.id)?.category;
        
        if (!targetCategory) {
            targetCategory = crossColumnTargetRef.current || (localActiveType === 'Param' ? activeItem?.category : null);
        }
        
        // Clean up ref
        crossColumnTargetRef.current = null;

        if (localActiveType === 'Param' && targetCategory && targetCategory !== 'DRAFTS_INBOX') {
            let columnItems = params.filter(p => p.category === targetCategory);
            const activeIndexInCol = columnItems.findIndex(p => `param_${p.id}` === active.id);
            
            if (activeIndexInCol === -1) {
                 let insertIndex = columnItems.length;
                 if (overType === 'Param') {
                     insertIndex = columnItems.findIndex(p => `param_${p.id}` === over.id);
                     if (insertIndex === -1) insertIndex = columnItems.length;
                 }
                 columnItems.splice(insertIndex, 0, activeItem);
            } else {
                 const overIndexInCol = columnItems.findIndex(p => `param_${p.id}` === over.id);
                 if (overIndexInCol !== -1 && activeIndexInCol !== overIndexInCol) {
                     columnItems = arrayMove(columnItems, activeIndexInCol, overIndexInCol);
                 }
            }

            const newIndexInColumn = columnItems.findIndex(p => `param_${p.id}` === active.id);
            let newOrderIndex = 0;
            
            if (columnItems.length <= 1) newOrderIndex = 0;
            else if (newIndexInColumn === 0) newOrderIndex = (columnItems[1].order_index || 0) - 1000; 
            else if (newIndexInColumn === columnItems.length - 1) newOrderIndex = (columnItems[columnItems.length - 2].order_index || 0) + 1000;
            else {
                const prevOrder = columnItems[newIndexInColumn - 1].order_index || 0;
                let nextOrder = columnItems[newIndexInColumn + 1].order_index;
                if (nextOrder === undefined || nextOrder <= prevOrder) nextOrder = prevOrder + 2000;
                newOrderIndex = (prevOrder + nextOrder) / 2;
            }

            setParams(prev => prev.map(p => `param_${p.id}` === active.id ? { ...p, order_index: newOrderIndex, category: targetCategory } : p)
                .sort((a, b) => (a.order_index ?? Number.MAX_SAFE_INTEGER) - (b.order_index ?? Number.MAX_SAFE_INTEGER) || String(a.id).localeCompare(String(b.id))));

            try {
                await axios.put(`http://localhost:4005/api/search-params/${activeItem.id}`, { 
                    order_index: newOrderIndex, category: targetCategory 
                });
            } catch (error) {
                fetchParams();
            }
            return;
        }

        // ==========================================
        // 4. CROSS-POLLINATION: DRAFT DOWN TO COLUMN
        // ==========================================
        if (localActiveType === 'Draft' && targetCategory && targetCategory !== 'DRAFTS_INBOX') {
            const rawDraft = currentActiveItem;
            if (!rawDraft) return;

            // Dynamically calculate order index based on vertical drop position
            const colItems = params.filter(p => p.category === targetCategory)
                                   .sort((a,b) => (a.order_index ?? 0) - (b.order_index ?? 0));
            let newOrderIndex = 0;

            if (overType === 'Param') {
                const overIndex = colItems.findIndex(p => `param_${p.id}` === over.id);
                if (overIndex !== -1) {
                    const isBelow = active.rect.current.translated && over.rect && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
                    const insertIndex = overIndex + (isBelow ? 1 : 0);
                    
                    if (insertIndex === 0) newOrderIndex = (colItems[0].order_index || 0) - 1000;
                    else if (insertIndex >= colItems.length) newOrderIndex = (colItems[colItems.length - 1].order_index || 0) + 1000;
                    else {
                        const prevOrder = colItems[insertIndex - 1].order_index || 0;
                        const nextOrder = colItems[insertIndex].order_index || 0;
                        newOrderIndex = (prevOrder + nextOrder) / 2;
                    }
                } else {
                    newOrderIndex = colItems.length > 0 ? (colItems[colItems.length - 1].order_index || 0) + 1000 : 0;
                }
            } else {
                newOrderIndex = colItems.length > 0 ? (colItems[colItems.length - 1].order_index || 0) + 1000 : 0;
            }

            // Optmistic Update UI instantly
            setDrafts(prev => prev.filter(d => d.id !== rawDraft.id));
            const optimisticParam = {
                id: `temp_${Date.now()}`,
                content: rawDraft.text,
                category: targetCategory,
                order_index: newOrderIndex
            };
            setParams(prev => [...prev, optimisticParam].sort((a, b) => (a.order_index ?? Number.MAX_SAFE_INTEGER) - (b.order_index ?? Number.MAX_SAFE_INTEGER) || String(a.id).localeCompare(String(b.id))));

            try {
                // Dual API Call
                await axios.post('http://localhost:4005/api/search-params', {
                    category: targetCategory, content: rawDraft.text, order_index: newOrderIndex
                });
                await axios.delete(`http://localhost:4005/api/draft-ideas/${rawDraft.id}`);
                fetchData(); // Hard sync to secure the real IDs
            } catch (error) {
                console.error("Draft to Column cross-pollination failed:", error);
                fetchData();
            }
            return;
        }

        // ==========================================
        // 5. CROSS-POLLINATION: COLUMN UP TO DRAFT
        // ==========================================
        if (localActiveType === 'Param' && (!targetCategory || overType === 'Draft' || over.id === 'drafts-container')) {
            if (!activeItem) return;

            // Dynamically calculate order index based on horizontal drop position
            let newOrderIndex = 0;
            const sortedDrafts = [...drafts].sort((a,b) => (a.order_index ?? 0) - (b.order_index ?? 0));

            if (overType === 'Draft') {
                const overIndex = sortedDrafts.findIndex(d => `draft_${d.id}` === over.id);
                if (overIndex !== -1) {
                    // Drafts are horizontal
                    const isAfter = active.rect.current.translated && over.rect && active.rect.current.translated.left > over.rect.left + over.rect.width / 2;
                    const insertIndex = overIndex + (isAfter ? 1 : 0);

                    if (insertIndex === 0) newOrderIndex = (sortedDrafts[0].order_index || 0) - 1000;
                    else if (insertIndex >= sortedDrafts.length) newOrderIndex = (sortedDrafts[sortedDrafts.length - 1].order_index || 0) + 1000;
                    else {
                        const prevOrder = sortedDrafts[insertIndex - 1].order_index || 0;
                        const nextOrder = sortedDrafts[insertIndex].order_index || 0;
                        newOrderIndex = (prevOrder + nextOrder) / 2;
                    }
                } else {
                    newOrderIndex = sortedDrafts.length > 0 ? (sortedDrafts[sortedDrafts.length - 1].order_index || 0) + 1000 : 0;
                }
            } else {
                newOrderIndex = sortedDrafts.length > 0 ? (sortedDrafts[sortedDrafts.length - 1].order_index || 0) + 1000 : 0;
            }

            // Optimistic UI instantly
            setParams(prev => prev.filter(p => p.id !== activeItem.id));
            const optimisticDraft = {
                id: `temp_${Date.now()}`,
                text: activeItem.content,
                order_index: newOrderIndex
            };
            setDrafts(prev => [...prev, optimisticDraft].sort((a, b) => (a.order_index ?? Number.MAX_SAFE_INTEGER) - (b.order_index ?? Number.MAX_SAFE_INTEGER) || String(a.id).localeCompare(String(b.id))));

            try {
                // Dual API Call
                await axios.post('http://localhost:4005/api/draft-ideas', {
                    text: activeItem.content, order_index: newOrderIndex
                });
                await axios.delete(`http://localhost:4005/api/search-params/${activeItem.id}`);
                fetchData(); // Hard sync to secure real IDs
            } catch (error) {
                console.error("Column to Draft cross-pollination failed:", error);
                fetchData();
            }
            return;
        }
    };

    const renderColumn = (col) => {
        const items = params.filter(p => p.category === col.id);
        const Icon = ICON_MAP[col.icon] || List;
        
        // Dynamic colors mapped from tailwind classes
        const colorStyles = {
            blue: 'bg-blue-50 text-blue-600 border-blue-200 focus:ring-blue-500',
            emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200 focus:ring-emerald-500',
            amber: 'bg-amber-50 text-amber-600 border-amber-200 focus:ring-amber-500',
            purple: 'bg-purple-50 text-purple-600 border-purple-200 focus:ring-purple-500',
            slate: 'bg-slate-50 text-slate-600 border-slate-200 focus:ring-slate-500',
            rose: 'bg-rose-50 text-rose-600 border-rose-200 focus:ring-rose-500',
            indigo: 'bg-indigo-50 text-indigo-600 border-indigo-200 focus:ring-indigo-500',
            cyan: 'bg-cyan-50 text-cyan-600 border-cyan-200 focus:ring-cyan-500',
        };
        const currentStyle = colorStyles[col.color] || colorStyles.slate;

        return (
            <SortableColumn key={col.id} id={col.id}>
                {(dragAttributes, dragListeners) => (
                    <div className="flex flex-col bg-slate-50 border border-slate-200 rounded-2xl p-4 w-[320px] flex-shrink-0 h-full max-h-[calc(100vh-12rem)] shadow-sm">
                        
                        {/* Column Header */}
                        <div className="flex items-center gap-2 mb-4 px-2 group/header min-h-[2.5rem]">
                            {/* Explicit Drag Handle */}
                            <div 
                                {...dragAttributes} 
                                {...dragListeners}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 cursor-grab active:cursor-grabbing transition-colors flex-shrink-0"
                                title="Drag to reorder column"
                            >
                                <GripHorizontal size={16} />
                            </div>
                            
                            <button 
                                onPointerDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setPickingIconCategoryId(col.id);
                                }}
                                className={`p-2 rounded-lg ${currentStyle.split(' ')[0]} ${currentStyle.split(' ')[1]} flex-shrink-0 hover:opacity-80 transition-opacity cursor-pointer`}
                                title="Change Icon"
                            >
                                <Icon size={18} />
                            </button>
                    
                            {editingCategoryId === col.id ? (
                                <form 
                                    className="flex-1"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        handleUpdateCategory(col.id);
                                    }}
                                >
                                    <input
                                        type="text"
                                        value={editCategoryTitle}
                                        onChange={(e) => setEditCategoryTitle(e.target.value)}
                                        className="w-full text-sm font-semibold text-slate-800 bg-white border border-blue-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Escape') setEditingCategoryId(null);
                                        }}
                                        onBlur={() => handleUpdateCategory(col.id)}
                                    />
                                </form>
                            ) : (
                                <h3 
                                    className="font-semibold text-slate-800 text-sm md:text-base cursor-pointer truncate flex-1" 
                                    onDoubleClick={() => {
                                        setEditingCategoryId(col.id);
                                        setEditCategoryTitle(col.title);
                                    }}
                                    title="Double click to edit"
                                >
                                    {col.title}
                                </h3>
                            )}
                            
                            <div className="ml-auto relative flex items-center justify-end w-[60px] h-6 flex-shrink-0">
                                {editingCategoryId !== col.id && (
                                    <span className="absolute right-0 text-xs font-medium text-slate-400 bg-slate-200 px-2.5 py-1 rounded-full group-hover/header:opacity-0 transition-opacity pointer-events-auto group-hover/header:pointer-events-none">
                                        {items.length}
                                    </span>
                                )}
                                
                                <div className="absolute right-0 flex items-center gap-1 opacity-0 group-hover/header:opacity-100 transition-opacity pointer-events-none group-hover/header:pointer-events-auto bg-slate-50 pl-1 rounded-l-md">
                                    <button 
                                        onPointerDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setEditingCategoryId(col.id);
                                            setEditCategoryTitle(col.title);
                                            setColumnToDelete(null);
                                        }}
                                        className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                        title="Edit Category Name"
                                    >
                                        <Edit2 size={14} />
                                    </button>
                                    <button 
                                        onPointerDown={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setColumnToDelete(col);
                                        }}
                                        className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                        title="Delete Category"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>

                {/* Quick Add Form */}
                <form onSubmit={(e) => handleAddSubmit(e, col.id)} className="mb-4 relative">
                    <input
                        type="text"
                        placeholder="Type and press Enter..."
                        value={newInputs[col.id]}
                        onChange={(e) => setNewInputs(prev => ({ ...prev, [col.id]: e.target.value }))}
                        disabled={isAdding[col.id]}
                        className={`w-full text-sm rounded-xl border border-slate-200 py-3 pl-4 pr-10 shadow-sm transition-all focus:outline-none focus:ring-2 focus:border-transparent ${currentStyle.split(' ')[3]} ${isAdding[col.id] ? 'opacity-50' : ''}`}
                    />
                    <button 
                        type="submit" 
                        disabled={!newInputs[col.id].trim() || isAdding[col.id]}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-50 transition-colors"
                    >
                        {isAdding[col.id] ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                    </button>
                </form>

                {/* Card List */}
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5 pr-1 pb-4">
                    <SortableContext 
                        id={col.id}
                        items={items.map(i => `param_${i.id}`)}
                        strategy={verticalListSortingStrategy}
                    >
                        {items.map(item => (
                            <SortableItem 
                                key={item.id} 
                                item={item} 
                                onDelete={handleDelete}
                                onUpdate={handleUpdate}
                                simulatedGap={crossPollinationProps?.overId === `param_${item.id}` ? crossPollinationProps.position : null}
                            />
                        ))}
                    </SortableContext>
                    
                    {items.length === 0 && !loading && (
                        <div className="py-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
                            <p className="text-sm text-slate-400">Список пуст</p>
                        </div>
                    )}
                </div>
            </div>
                )}
            </SortableColumn>
        );
    };

    return (
        <PageLayout>
        <>
        <DndContext 
            sensors={sensors}
            collisionDetection={rectIntersection}
            layoutMeasuring={{ strategy: MeasuringStrategy.Always }}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="flex flex-col h-full bg-slate-50/50">
                <header className="px-8 py-6 bg-white/60 backdrop-blur-md border-b border-slate-200 sticky top-0 z-20 flex-shrink-0 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0 shadow-sm border border-orange-100">
                        <Search size={22} className="stroke-[2.5]" />
                    </div>
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 leading-tight">Поиск Бизнес Моделей</h1>
                        <p className="text-sm md:text-base text-slate-500 mt-0.5">Brainstorm and research foundational parameters before comparing models.</p>
                    </div>
                </header>

                {/* Draft Business Models Horizon */}
                <div className="flex-shrink-0 border-b border-slate-200 bg-white px-6 py-5">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-slate-800">Драфты Бизнес-Моделей</h2>
                            <span className="text-xs font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{drafts.length}</span>
                        </div>
                        
                        <form onSubmit={handleAddDraft} className="relative w-full max-w-md">
                            <input
                                type="text"
                                placeholder="Набросать новую идею бизнес-модели..."
                                value={newDraftText}
                                onChange={(e) => setNewDraftText(e.target.value)}
                                disabled={isAddingDraft}
                                className={`w-full text-sm rounded-full border border-slate-200 py-2.5 pl-4 pr-12 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${isAddingDraft ? 'opacity-50' : ''}`}
                            />
                            <button 
                                type="submit" 
                                disabled={!newDraftText.trim() || isAddingDraft}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 disabled:opacity-50 disabled:bg-slate-50 disabled:text-slate-400 transition-colors"
                            >
                                {isAddingDraft ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                            </button>
                        </form>
                    </div>

                    <div ref={setDraftsNodeRef} className="flex gap-4 overflow-x-auto custom-scrollbar pb-3" id="drafts-container">
                        {drafts.length === 0 && !loading && (
                            <div className="text-sm text-slate-400 italic py-2 min-h-[100px] flex items-center">
                                Нет черновиков. Создайте первый набросок выше.
                            </div>
                        )}
                        
                        <SortableContext 
                            items={drafts.map(d => `draft_${d.id}`)}
                            strategy={horizontalListSortingStrategy}
                        >
                            {drafts.map(draft => (
                                <SortableDraftItem
                                    key={`draft_${draft.id}`}
                                    draft={draft}
                                    onUpdate={handleUpdateDraft}
                                    onDelete={handleDeleteDraft}
                                    onConvert={setConvertingIdea}
                                    simulatedGap={crossPollinationProps?.overId === `draft_${draft.id}` ? crossPollinationProps.position : null}
                                />
                            ))}
                        </SortableContext>
                    </div>
                </div>

                {/* Main 4-Column Board */}
                <div className="flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-opacity-20 flex p-6 gap-6 items-start">
                    {loading && params.length === 0 && drafts.length === 0 ? (
                        <div className="w-full h-full flex items-center justify-center text-slate-500">
                            <Loader2 className="animate-spin mr-2" size={24} />
                            Loading your parameters...
                        </div>
                    ) : (
                        <>
                            <SortableContext 
                                items={categories.map(c => c.id)} 
                                strategy={horizontalListSortingStrategy}
                            >
                                {categories.map(col => (
                                    <SortableColumn key={col.id} id={col.id}>
                                        {renderColumn(col)}
                                    </SortableColumn>
                                ))}
                            </SortableContext>
                            
                            {/* Add New Column Button / Form */}
                            {isAddingCategory ? (
                                <div className="flex flex-col flex-shrink-0 w-full max-w-sm h-min bg-slate-50 border border-slate-200 rounded-2xl p-4 shadow-sm">
                                    <form onSubmit={handleAddCategory}>
                                        <input
                                            type="text"
                                            value={newCategoryTitle}
                                            onChange={(e) => setNewCategoryTitle(e.target.value)}
                                            placeholder="Column title..."
                                            className="w-full text-sm rounded-lg border border-blue-300 p-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white mb-3"
                                            autoFocus
                                            onKeyDown={(e) => {
                                                if (e.key === 'Escape') setIsAddingCategory(false);
                                            }}
                                        />
                                        <div className="flex items-center gap-2 justify-end">
                                            <button 
                                                type="button"
                                                onClick={() => setIsAddingCategory(false)}
                                                className="p-1 px-3 text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors"
                                            >
                                                Cancel
                                            </button>
                                            <button 
                                                type="submit"
                                                className="p-1 px-3 text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors flex items-center gap-1 shadow-sm"
                                            >
                                                Create
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            ) : (
                                <div 
                                    onClick={() => setIsAddingCategory(true)}
                                    className="flex flex-col flex-shrink-0 w-full max-w-sm h-[120px] bg-slate-100/50 border-2 border-dashed border-slate-300 rounded-2xl p-4 hover:bg-slate-100 transition-colors cursor-pointer group flex items-center justify-center"
                                >
                                    <p className="text-slate-500 font-medium flex items-center gap-2 group-hover:text-blue-600 transition-colors">
                                        <Plus size={20} /> Add Column
                                    </p>
                                </div>
                            )}

                            <DragOverlay dropAnimation={{
                                sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }),
                            }}>
                                {activeId && activeType !== 'Column' && activeDragItem ? (
                                    <div className="opacity-80 scale-105 transition-transform duration-200 cursor-grabbing">
                                    {activeType === 'Draft' ? (
                                        <div className="w-80 bg-slate-50 border-2 border-blue-400 shadow-xl rounded-xl p-4 flex flex-col">
                                            <p className="text-sm text-slate-700 flex-1 whitespace-pre-wrap line-clamp-3 mb-4">{activeDragItem.text}</p>
                                        </div>
                                    ) : (
                                        <div className="bg-white border-2 border-blue-400 shadow-xl ring-2 ring-blue-400/20 rounded-xl p-3 sm:p-4 flex items-start gap-2">
                                            <div className="mt-0.5 -ml-1.5 p-1 text-slate-300">
                                                <GripVertical size={16} />
                                            </div>
                                            <p className="text-sm text-slate-700 leading-relaxed font-medium flex-1 whitespace-pre-wrap break-words py-0.5">
                                                {activeDragItem.content}
                                            </p>
                                        </div>
                                    )}
                                    </div>
                                ) : activeId && activeType === 'Column' ? (
                                    <div className="w-[300px] h-[600px] bg-slate-100/80 backdrop-blur-sm rounded-2xl border-2 border-blue-400 shadow-2xl" />
                                ) : null}
                            </DragOverlay>
                        </>
                    )}
                </div>

                <style dangerouslySetInnerHTML={{
                    __html: `
            .custom-scrollbar::-webkit-scrollbar {
              width: 6px;
              height: 6px;
            }
            .custom-scrollbar::-webkit-scrollbar-track {
              background: transparent;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb {
              background-color: rgba(148, 163, 184, 0.4); 
              border-radius: 20px;
            }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover {
              background-color: rgba(148, 163, 184, 0.6);
            }
          `}} />
            </div>
        </DndContext>

        <ConvertBMModal 
            isOpen={!!convertingIdea}
            onClose={() => setConvertingIdea(null)}
            idea={convertingIdea}
            onSuccess={() => fetchData()} 
        />
        
        <ConfirmDeleteModal 
            isOpen={!!columnToDelete}
            onClose={() => setColumnToDelete(null)}
            onConfirm={() => {
                if (columnToDelete) handleDeleteCategory(columnToDelete.id);
            }}
        />

        <IconPickerModal
            isOpen={!!pickingIconCategoryId}
            onClose={() => setPickingIconCategoryId(null)}
            onIconSelect={(iconName) => handleUpdateCategoryStyle({ icon: iconName })}
            onColorSelect={(colorName) => handleUpdateCategoryStyle({ color: colorName })}
            currentIcon={categories.find(c => c.id === pickingIconCategoryId)?.icon}
            currentColor={categories.find(c => c.id === pickingIconCategoryId)?.color}
        />
        
        </>
        </PageLayout>
    );
};

export default SearchBM;