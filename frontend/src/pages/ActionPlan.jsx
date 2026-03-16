import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import PageLayout from '../components/PageLayout';
import { Plus, Trash2, CheckSquare, MessageSquare, BriefcaseBusiness, ChevronDown, Check, Edit2, X, Save, ChevronUp } from 'lucide-react';

/* Sub-components for localized React states */

const QuestionCard = ({ q, index, onUpdateField, onDelete, onStartTask }) => {
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [editDraft, setEditDraft] = useState(q.question);
    
    const [answerDraft, setAnswerDraft] = useState(q.answer || '');
    const [isSavingAnswer, setIsSavingAnswer] = useState(false);
    const [showSavedMsg, setShowSavedMsg] = useState(false);

    const handleSaveTitle = () => {
        if(editDraft.trim() !== q.question) {
            onUpdateField(q.id, 'question', editDraft);
        }
        setIsEditingTitle(false);
    };

    const handleSaveAnswer = async () => {
        setIsSavingAnswer(true);
        await onUpdateField(q.id, 'answer', answerDraft);
        setIsSavingAnswer(false);
        setShowSavedMsg(true);
        setTimeout(() => setShowSavedMsg(false), 2000);
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-4 relative group transition-all hover:border-purple-200 shadow-sm">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                    {isEditingTitle ? (
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-400 text-lg">{index + 1})</span>
                            <input 
                                value={editDraft} 
                                onChange={e => setEditDraft(e.target.value)}
                                className="flex-1 border border-slate-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-slate-800 text-lg"
                                autoFocus
                                onKeyDown={e => e.key === 'Enter' && handleSaveTitle()}
                            />
                            <button onClick={handleSaveTitle} className="p-1.5 bg-purple-100 text-purple-600 rounded-md hover:bg-purple-200"><Check size={16}/></button>
                            <button onClick={() => { setIsEditingTitle(false); setEditDraft(q.question); }} className="p-1.5 bg-slate-100 text-slate-500 rounded-md hover:bg-slate-200"><X size={16}/></button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 group/title">
                            <span className="font-bold text-slate-800 text-lg leading-snug break-words">
                                {index + 1}) {q.question}
                            </span>
                            <button title="Редактировать вопрос" onClick={() => setIsEditingTitle(true)} className="opacity-60 hover:opacity-100 text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-md transition-all p-1.5 ml-1">
                                <Edit2 size={15} />
                            </button>
                        </div>
                    )}
                </div>
                {/* Chevron Collapse */}
                <button 
                    onClick={() => onUpdateField(q.id, 'is_expanded', !q.is_expanded)} 
                    className="p-1.5 text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
                >
                    {q.is_expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
            </div>

            {/* Collapsible Body */}
            {q.is_expanded && (
                <div className="flex flex-col gap-4 mt-2 animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* Answer Textarea */}
                    <div className="relative">
                        <textarea
                            value={answerDraft}
                            onChange={(e) => setAnswerDraft(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:bg-white resize-y min-h-[100px] text-slate-700 placeholder:text-slate-400"
                            placeholder="Type your strategic answer / discoveries here..."
                        />
                        <div className="flex items-center justify-end mt-2 gap-3">
                            {showSavedMsg && <span className="text-xs font-medium text-emerald-500 flex items-center gap-1"><Check size={14}/> Saved!</span>}
                            <button 
                                onClick={handleSaveAnswer}
                                disabled={isSavingAnswer || answerDraft === (q.answer || '')}
                                className="text-xs font-semibold px-4 py-2 bg-slate-100 text-slate-600 hover:bg-purple-100 hover:text-purple-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
                            >
                                <Save size={14} /> {isSavingAnswer ? 'Saving...' : 'Save Answer'}
                            </button>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between items-center border-t border-slate-100 pt-4">
                        <button 
                            onClick={() => onDelete(q.id)}
                            className="text-xs font-medium text-slate-400 hover:text-red-500 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-1.5"
                        >
                            <Trash2 size={14} /> Delete
                        </button>
                        <button 
                            onClick={() => onStartTask(q.id)}
                            className="text-xs font-semibold text-purple-600 hover:text-white bg-purple-50 hover:bg-purple-600 px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5"
                        >
                            <Plus size={14} /> Действие (Add Task)
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

const TaskCard = ({ task, questions, onUpdateField, onDelete }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editDraft, setEditDraft] = useState(task.task);

    const handleSave = () => {
        if(editDraft.trim() !== task.task) {
            onUpdateField(task.id, 'task', editDraft);
        }
        setIsEditing(false);
    };

    return (
        <div className={`bg-white rounded-xl shadow-sm border p-4 flex flex-col gap-3 transition-all group ${
            task.is_completed ? 'border-emerald-100 bg-emerald-50/30 opacity-75' : 'border-slate-200 hover:border-emerald-300'
        }`}>
            <div className="flex items-start gap-3">
                <button 
                    onClick={() => onUpdateField(task.id, 'is_completed', !task.is_completed)}
                    className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-md border flex items-center justify-center transition-colors ${
                        task.is_completed 
                            ? 'bg-emerald-500 border-emerald-500 text-white' 
                            : 'bg-white border-slate-300 text-transparent hover:border-emerald-400'
                    }`}
                >
                    <Check size={14} className={task.is_completed ? "opacity-100" : "opacity-0"} strokeWidth={3} />
                </button>
                
                <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                    {isEditing ? (
                        <div className="flex items-center gap-2">
                            <input 
                                value={editDraft} 
                                onChange={e => setEditDraft(e.target.value)}
                                className="flex-1 border border-slate-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                                autoFocus
                                onKeyDown={e => e.key === 'Enter' && handleSave()}
                            />
                            <button onClick={handleSave} className="p-1 bg-emerald-100 text-emerald-600 rounded-md hover:bg-emerald-200"><Check size={14}/></button>
                            <button onClick={() => { setIsEditing(false); setEditDraft(task.task); }} className="p-1 bg-slate-100 text-slate-500 rounded-md hover:bg-slate-200"><X size={14}/></button>
                        </div>
                    ) : (
                        <div className="flex items-start justify-between min-w-0 gap-2 group/txt">
                            <span className={`text-sm font-medium leading-relaxed break-words flex-1 pt-0.5 ${task.is_completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                                {task.task}
                            </span>
                            <button title="Редактировать задачу" onClick={() => setIsEditing(true)} className="opacity-50 hover:opacity-100 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition-all p-1.5 rounded-md shrink-0">
                                <Edit2 size={14} />
                            </button>
                        </div>
                    )}
                    
                    {task.question_id && (
                        <div className="inline-flex max-w-full">
                            <span className="truncate bg-purple-50 text-purple-600 border border-purple-100 text-[10px] font-semibold px-2 py-0.5 rounded-md mt-1 items-center gap-1.5 flex" title={questions.find(q => q.id === task.question_id)?.question}>
                                <MessageSquare size={10} />
                                {questions.find(q => q.id === task.question_id)?.question || 'Linked Question'}
                            </span>
                        </div>
                    )}
                </div>
                
                <button 
                    onClick={() => onDelete(task.id)}
                    className="text-slate-300 hover:text-red-500 p-1.5 transition-colors shrink-0 opacity-0 group-hover:opacity-100"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        </div>
    );
};

const ActionPlan = () => {
    const { bmId } = useParams();
    const navigate = useNavigate();

    // Data State
    const [bms, setBms] = useState([]);
    const [selectedBM, setSelectedBM] = useState('');
    const [questions, setQuestions] = useState([]);
    const [tasks, setTasks] = useState([]);

    // UI State
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    
    // Draft State
    const [newQuestionText, setNewQuestionText] = useState('');
    const [newTaskText, setNewTaskText] = useState('');
    const [linkedQuestionId, setLinkedQuestionId] = useState(null);

    useEffect(() => {
        fetchBMs();
    }, []);

    useEffect(() => {
        if (selectedBM) {
            fetchActionPlan(selectedBM);
            // Sync URL safely
            if (bmId !== selectedBM.toString()) {
                navigate(`/action-plan/${selectedBM}`, { replace: true });
            }
        } else {
            setQuestions([]);
            setTasks([]);
        }
    }, [selectedBM]);

    const fetchBMs = async () => {
        try {
            const response = await axios.get('http://localhost:4005/api/current-bms');
            setBms(response.data);
            if (response.data.length > 0) {
                if (bmId && response.data.find(bm => bm.id.toString() === bmId)) {
                    setSelectedBM(bmId);
                } else {
                    setSelectedBM(response.data[0].id.toString());
                    navigate(`/action-plan/${response.data[0].id}`, { replace: true });
                }
            }
        } catch (error) {
            console.error('Failed to fetch business models:', error);
        }
    };

    const fetchActionPlan = async (modelId) => {
        try {
            const response = await axios.get(`http://localhost:4005/api/action-plan/${modelId}`);
            setQuestions(response.data.questions || []);
            setTasks(response.data.tasks || []);
        } catch (error) {
            console.error('Failed to fetch action plan:', error);
        }
    };

    // --- QUESTIONS CRUD ---

    const handleAddQuestion = async () => {
        if (!newQuestionText.trim() || !selectedBM) return;
        try {
            await axios.post('http://localhost:4005/api/action-plan/questions', {
                bm_id: selectedBM,
                question: newQuestionText
            });
            setNewQuestionText('');
            fetchActionPlan(selectedBM);
        } catch (error) {
            console.error('Failed to add question:', error);
        }
    };

    const handleUpdateQuestionField = async (id, paramKey, paramValue) => {
        try {
            await axios.put(`http://localhost:4005/api/action-plan/questions/${id}`, {
                [paramKey]: paramValue
            });
            // Update local state smoothly
            setQuestions(questions.map(q => q.id === id ? { ...q, [paramKey]: paramValue } : q));
        } catch (error) {
            console.error(`Failed to update question ${paramKey}:`, error);
        }
    };

    const handleDeleteQuestion = async (id) => {
        try {
            await axios.delete(`http://localhost:4005/api/action-plan/questions/${id}`);
            fetchActionPlan(selectedBM);
        } catch (error) {
            console.error('Failed to delete question:', error);
        }
    };

    // --- TASKS CRUD ---

    const handleAddTask = async (questionId = null) => {
        if (!newTaskText.trim() || !selectedBM) return;
        try {
            await axios.post('http://localhost:4005/api/action-plan/tasks', {
                bm_id: selectedBM,
                question_id: questionId,
                task: newTaskText
            });
            setNewTaskText('');
            setLinkedQuestionId(null);
            fetchActionPlan(selectedBM);
        } catch (error) {
            console.error('Failed to add task:', error);
        }
    };

    const handleUpdateTaskField = async (id, paramKey, paramValue) => {
        try {
            await axios.put(`http://localhost:4005/api/action-plan/tasks/${id}`, {
                [paramKey]: paramValue
            });
            // Update local state smoothly
            setTasks(tasks.map(t => t.id === id ? { ...t, [paramKey]: paramValue } : t));
        } catch (error) {
            console.error(`Failed to update task ${paramKey}:`, error);
        }
    };

    const handleDeleteTask = async (id) => {
        try {
            await axios.delete(`http://localhost:4005/api/action-plan/tasks/${id}`);
            fetchActionPlan(selectedBM);
        } catch (error) {
            console.error('Failed to delete task:', error);
        }
    };

    return (
        <PageLayout>
            <main className="flex-1 flex flex-col h-full overflow-hidden relative">
                {/* Header Section */}
                <div className="bg-white/70 backdrop-blur-xl border-b border-slate-200 px-4 md:px-8 py-4 md:py-5 flex justify-between items-center z-20 shadow-sm sticky top-0">
                    <div className="flex items-center gap-3">
                        <CheckSquare className="text-blue-500" size={24} />
                        <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                            План действий (Action Plan)
                        </h1>
                    </div>
                </div>

                {/* Main Scrollable Content */}
                <div className="p-4 md:p-8 overflow-y-auto flex-1 custom-scrollbar pb-32">
                    
                    {/* Top Select Bar */}
                    <div className="bg-white rounded-2xl p-4 md:p-6 shadow-sm border border-slate-100 mb-8 z-20 relative">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-4 flex-1">
                                <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                                    Select Model:
                                </span>
                                
                                {/* Custom Dropdown Overlay */}
                                <div className="relative flex-1 max-w-md">
                                    <button 
                                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-left flex justify-between items-center focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all hover:bg-slate-100"
                                    >
                                        <div className="flex items-center gap-3 truncate">
                                            <BriefcaseBusiness size={18} className="text-slate-400 flex-shrink-0" />
                                            <span className="font-medium text-slate-700 truncate">
                                                {bms.find(b => b.id.toString() === selectedBM)?.title || "Select a Business Model"}
                                            </span>
                                            {selectedBM && (
                                                <span className="px-2.5 py-1 bg-slate-200/50 text-slate-500 text-xs rounded-full ml-2">
                                                    {bms.find(b => b.id.toString() === selectedBM)?.status || ""}
                                                </span>
                                            )}
                                        </div>
                                        <ChevronDown size={18} className={`text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {/* Dropdown Options */}
                                    {isDropdownOpen && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-slate-100 shadow-xl overflow-hidden z-50 py-2 max-h-64 overflow-y-auto w-[400px]">
                                            {bms.map((bm) => (
                                                <button
                                                    key={bm.id}
                                                    onClick={() => {
                                                        setSelectedBM(bm.id.toString());
                                                        setIsDropdownOpen(false);
                                                    }}
                                                    className={`w-full text-left px-5 py-3 hover:bg-blue-50 transition-colors flex items-center justify-between ${
                                                        selectedBM === bm.id.toString() ? 'bg-blue-50/50' : ''
                                                    }`}
                                                >
                                                    <div className="flex flex-col">
                                                        <span className={`font-medium ${selectedBM === bm.id.toString() ? 'text-blue-700' : 'text-slate-700'}`}>
                                                            {bm.title}
                                                        </span>
                                                        <span className="text-xs text-slate-400 mt-0.5">{bm.status}</span>
                                                    </div>
                                                    {selectedBM === bm.id.toString() && (
                                                        <Check size={16} className="text-blue-600" />
                                                    )}
                                                </button>
                                            ))}
                                            {bms.length === 0 && (
                                                <div className="px-5 py-4 text-slate-400 text-sm text-center">
                                                    No business models found. Create one first!
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start relative pb-10 mt-2">
                        {/* LEFT COLUMN: Questions Container */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-6 w-full h-full">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2 border-b border-transparent pb-1">
                                    <MessageSquare size={18} className="text-purple-500" />
                                    <h3 className="font-bold text-slate-900 text-lg">Ключевые Вопросы</h3>
                                </div>
                            </div>

                            {/* Questions Input Header */}
                            <div className="bg-slate-50 rounded-xl shadow-[inset_0_1px_4px_rgba(0,0,0,0.02)] border border-slate-200 p-5 flex flex-col gap-3">
                                <span className="font-semibold text-slate-700 flex items-center gap-2 text-sm">
                                    <Plus className="text-purple-500" size={18} />
                                    Add New Question
                                </span>
                                <textarea
                                    value={newQuestionText}
                                    onChange={(e) => setNewQuestionText(e.target.value)}
                                    className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/30 resize-y min-h-[70px] placeholder:text-slate-400"
                                    placeholder="e.g. Will clients pay a 1% markup for this?"
                                />
                                <div className="flex justify-end">
                                    <button 
                                        onClick={handleAddQuestion}
                                        disabled={!newQuestionText.trim() || !selectedBM}
                                        className="text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 disabled:cursor-not-allowed px-4 py-2 rounded-lg transition-colors shadow-sm"
                                    >
                                        Save Question
                                    </button>
                                </div>
                            </div>

                            {/* Questions List Module Array */}
                            {questions.map((q, index) => (
                                <QuestionCard 
                                    key={q.id}
                                    q={q} 
                                    index={index}
                                    onUpdateField={handleUpdateQuestionField}
                                    onDelete={handleDeleteQuestion}
                                    onStartTask={(qId) => {
                                        setLinkedQuestionId(qId);
                                        setNewTaskText('');
                                        document.getElementById('task-input')?.focus();
                                    }}
                                />
                            ))}

                        </div>

                        {/* RIGHT COLUMN: Tasks Container */}
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-6 w-full h-full lg:sticky lg:top-4">
                            <div className="flex items-center justify-between mb-2 border-b border-transparent pb-1">
                                <div className="flex items-center gap-2">
                                    <CheckSquare size={18} className="text-emerald-500" />
                                    <h3 className="font-bold text-slate-900 text-lg">Задачи (Action Items)</h3>
                                </div>
                            </div>

                            {/* New Task Input Box */}
                            <div className="bg-slate-50 rounded-xl shadow-[inset_0_1px_4px_rgba(0,0,0,0.02)] border border-slate-200 p-5 flex flex-col gap-3">
                                {linkedQuestionId ? (
                                    <div className="flex items-center justify-between bg-purple-50 text-purple-700 text-xs font-semibold px-3 py-2 rounded-lg mb-2">
                                        <span className="truncate flex-1">
                                            Linking to Q: "{questions.find(q => q.id === linkedQuestionId)?.question}"
                                        </span>
                                        <button onClick={() => setLinkedQuestionId(null)} className="ml-2 hover:bg-purple-200 p-1 rounded">
                                            ✕
                                        </button>
                                    </div>
                                ) : (
                                    <span className="font-semibold text-slate-700 flex items-center gap-2 text-sm">
                                        <Plus className="text-emerald-500" size={18} />
                                        Add New Task
                                    </span>
                                )}
                                
                                <textarea
                                    id="task-input"
                                    value={newTaskText}
                                    onChange={(e) => setNewTaskText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTask(linkedQuestionId)}
                                    className="w-full bg-white border border-slate-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none min-h-[50px] placeholder:text-slate-400"
                                    placeholder="Enter actionable task (Press Enter to save)..."
                                />
                                <div className="flex justify-end mt-1">
                                    <button 
                                        onClick={() => handleAddTask(linkedQuestionId)}
                                        disabled={!newTaskText.trim() || !selectedBM}
                                        className="text-sm font-semibold text-white bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 disabled:cursor-not-allowed px-4 py-2 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                                    >
                                        <Plus size={16} /> Save Task
                                    </button>
                                </div>
                            </div>

                             {/* Tasks List Modular Component */}
                             <div className="flex flex-col gap-3">
                                {tasks.map((task) => (
                                    <TaskCard 
                                        key={task.id}
                                        task={task}
                                        questions={questions}
                                        onUpdateField={handleUpdateTaskField}
                                        onDelete={handleDeleteTask}
                                    />
                                ))}
                                
                                {tasks.length === 0 && (
                                    <div className="bg-transparent border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-3 mt-4">
                                        <CheckSquare className="text-slate-300" size={32} />
                                        <span className="text-sm text-slate-500 font-medium">No tasks mapped out yet.</span>
                                    </div>
                                )}
                             </div>
                        </div>
                    </div>
                </div>
            </main>
        </PageLayout>
    );
};

export default ActionPlan;
