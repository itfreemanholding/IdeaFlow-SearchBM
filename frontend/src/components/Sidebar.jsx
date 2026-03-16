import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Zap, Inbox, Briefcase, Activity, CheckSquare, Sparkles, Filter, X, Layers } from 'lucide-react';

const Sidebar = ({ stats, filter, setFilter, isOpen, setIsOpen }) => {
    const location = useLocation();

    const categories = ['All', 'Business Ideas', 'Links', 'Thoughts'];

    const navItems = [
        { path: '/action-plan', label: 'План действий (Задачи)', icon: CheckSquare },
        { path: '/current-bm', label: 'Текущие БМ', icon: Briefcase },
        { path: '/search', label: 'Поиск БМ', icon: Sparkles },
        { path: '/compare', label: 'Сравнение БМ', icon: Layers },
        { path: '/analysis', label: 'Анализ БМ', icon: Activity },
        { path: '/', label: 'Входящие (Inbox)', icon: Inbox }
    ];

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div 
                    className="md:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 transition-opacity"
                    onClick={() => setIsOpen(false)}
                />
            )}
            
            {/* Sidebar Wrapper */}
            <aside className={`
                fixed md:static inset-y-0 left-0 z-50
                w-72 glass bg-white/95 md:bg-white/50 backdrop-blur-xl border-r border-slate-200 flex flex-col h-full
                transform transition-transform duration-300 ease-in-out
                ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
            `}>
                <div className="p-6 md:p-8 border-b border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3 text-slate-900">
                            <Zap className="text-blue-500 fill-blue-500" size={28} />
                            <h1 className="text-2xl font-bold tracking-tight">Idea Flow</h1>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="md:hidden p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg">
                            <X size={20} />
                        </button>
                    </div>
                    <p className="text-slate-500 text-sm">Your personal Telegram brain</p>
                </div>

            <div className="p-6 flex-grow overflow-y-auto custom-scrollbar">
                <nav className="space-y-2">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 flex items-center gap-3 ${
                                    isActive
                                        ? 'bg-blue-50 text-blue-700 border border-blue-100 shadow-sm'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                                }`}
                            >
                                <Icon size={18} className={isActive ? "text-blue-600" : "text-slate-400"} />
                                {item.label}
                            </NavLink>
                        );
                    })}
                </nav>

                {/* Optional Categories Filter -> Only shows on the Inbox / Dashboard view */}
                {stats && setFilter && (
                    <div className="mt-8">
                        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Filter size={14} /> Categories
                        </h2>
                        <div className="space-y-2">
                            {categories.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setFilter(cat)}
                                    className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 flex justify-between items-center ${filter === cat
                                        ? 'bg-blue-50 text-blue-600 border border-blue-100'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                                        }`}
                                >
                                    {cat}
                                    {cat !== 'All' && stats.byCategory && stats.byCategory[cat] !== undefined && (
                                        <span className={`px-2 py-0.5 rounded-full text-xs ${filter === cat ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                                            }`}>
                                            {stats.byCategory[cat]}
                                        </span>
                                    )}
                                    {cat === 'All' && (
                                        <span className={`px-2 py-0.5 rounded-full text-xs ${filter === cat ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                                            }`}>
                                            {stats.total || 0}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <div className="p-6 border-t border-slate-200 bg-white/50">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
                        BM
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-slate-900">Business Models</div>
                        <div className="text-xs text-emerald-500 flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 border border-emerald-200 animate-pulse" /> Bot Active
                        </div>
                    </div>
                </div>
            </div>
            </aside>
        </>
    );
};

export default Sidebar;
