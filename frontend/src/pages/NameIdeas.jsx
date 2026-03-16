import React from 'react';
import { Sparkles } from 'lucide-react';
import PageLayout from '../components/PageLayout';

const NameIdeas = () => {
    return (
        <PageLayout>
            <main className="flex-1 flex flex-col h-full overflow-hidden z-10">
                <header className="glass bg-white/50 border-b border-slate-200 p-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
                <div className="flex items-center gap-3">
                    <Sparkles className="text-slate-400" size={24} />
                    <h2 className="text-xl font-semibold text-slate-900">
                        Идеи названий (Name Ideas)
                    </h2>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar flex items-center justify-center">
                <div className="text-center p-12 bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
                    <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-6 transform -rotate-3 hover:rotate-12 transition-transform">
                        <Sparkles size={32} />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-3">Идеи названий</h3>
                    <p className="text-slate-500 max-w-md mx-auto">
                        Your library of generated startup names, domains, and branding ideas will be organized here.
                    </p>
                </div>
            </div>
            </main>
        </PageLayout>
    );
};

export default NameIdeas;
