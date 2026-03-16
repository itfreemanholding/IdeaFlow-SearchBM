import React from 'react';
import PageLayout from '../PageLayout';
import { Activity } from 'lucide-react';

const GenericAnalysis = ({ passedBms }) => {
    return (
        <PageLayout>
            <main className="flex-1 flex flex-col h-full overflow-hidden z-10">
                <header className="glass bg-white/50 border-b border-slate-200 p-4 md:p-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
                    <div className="flex items-center gap-3">
                        <Activity className="text-slate-400" size={24} />
                        <h2 className="text-xl font-semibold text-slate-900">
                            Generic Business Model Analysis
                        </h2>
                    </div>
                </header>
                <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                    <div className="text-center p-12 bg-white rounded-2xl shadow-sm border border-slate-200">
                        <Activity className="mx-auto text-slate-300 mb-4" size={48} />
                        <h3 className="text-xl font-bold text-slate-900 mb-2">Standard SaaS Calculator</h3>
                        <p className="text-slate-500">This generic calculator is under construction.</p>
                    </div>
                </div>
            </main>
        </PageLayout>
    );
};

export default GenericAnalysis;
