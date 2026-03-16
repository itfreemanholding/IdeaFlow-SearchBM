import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { Menu, Zap } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const PageLayout = ({ children, stats, filter, setFilter }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const location = useLocation();

    // Close mobile menu automatically on route change
    useEffect(() => {
        setIsMobileMenuOpen(false);
    }, [location.pathname]);

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden relative text-slate-900 font-sans w-full">
            {/* Background glowing orbs */}
            <div className="absolute top-[-100px] left-[-100px] w-96 h-96 bg-blue-300/30 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 bg-purple-300/30 rounded-full blur-[120px] pointer-events-none" />

            {/* Mobile Header (Shows only on small screens) */}
            <div className="md:hidden absolute top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 z-30 flex items-center justify-between px-4">
                <div className="flex items-center gap-2 text-slate-900">
                    <Zap className="text-blue-500 fill-blue-500" size={24} />
                    <span className="text-lg font-bold tracking-tight">Idea Flow</span>
                </div>
                <button
                    onClick={() => setIsMobileMenuOpen(true)}
                    className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors shadow-sm bg-white border border-slate-100"
                >
                    <Menu size={22} className="text-slate-700" />
                </button>
            </div>

            {/* Global Sidebar instance */}
            <Sidebar stats={stats} filter={filter} setFilter={setFilter} isOpen={isMobileMenuOpen} setIsOpen={setIsMobileMenuOpen} />

            {/* Page Content: Mobile pushes content down strictly, Desktop leaves it as is */}
            <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative pt-16 md:pt-0">
                {children}
            </div>
        </div>
    );
};

export default PageLayout;
