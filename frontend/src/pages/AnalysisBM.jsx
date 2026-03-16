import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Loader2, Briefcase, Activity } from 'lucide-react';
import PageLayout from '../components/PageLayout';

import UmbrellyCloudAnalysis from '../components/analysis/UmbrellyCloudAnalysis';
import RWAAnalysis from '../components/analysis/RWAAnalysis';
import GenericAnalysis from '../components/analysis/GenericAnalysis';

const AnalysisBM = () => {
    const { bmId } = useParams();
    const navigate = useNavigate();
    
    const [bms, setBms] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAvailableBMs = async () => {
            try {
                const res = await axios.get('http://localhost:4005/api/current-bms');
                setBms(res.data);
                
                // If there's no id in URL but we have BMs, navigate to the first one
                if (res.data.length > 0 && !bmId) {
                    navigate(`/analysis/${res.data[0].id}`, { replace: true });
                }
            } catch (error) {
                console.error('Failed to fetch BMs for routing:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAvailableBMs();
    }, [bmId, navigate]);

    if (loading) {
        return (
            <PageLayout>
                <div className="flex-1 flex flex-col items-center justify-center bg-slate-50">
                    <Loader2 className="animate-spin text-purple-500" size={40} />
                </div>
            </PageLayout>
        );
    }

    if (bms.length === 0) {
        return (
            <PageLayout>
                <main className="flex-1 flex flex-col h-full overflow-hidden z-10">
                    <header className="glass bg-white/50 border-b border-slate-200 p-4 md:p-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
                        <div className="flex items-center gap-3">
                            <Activity className="text-slate-400" size={24} />
                            <h2 className="text-xl font-semibold text-slate-900">
                                Deep Unit Economics Analysis (Анализ БМ)
                            </h2>
                        </div>
                    </header>
                    <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                        <div className="text-center p-12 bg-white rounded-2xl shadow-sm border border-slate-200">
                            <Briefcase className="mx-auto text-slate-300 mb-4" size={48} />
                            <h3 className="text-xl font-bold text-slate-900 mb-2">No Business Models Found</h3>
                            <p className="text-slate-500">Go to "Текущие БМ" to create your first model before analyzing it.</p>
                        </div>
                    </div>
                </main>
            </PageLayout>
        );
    }

    // Determine the active model
    const activeId = bmId || bms[0].id.toString();
    const activeModel = bms.find(bm => bm.id.toString() === activeId.toString());

    if (!activeModel) {
        return (
            <PageLayout>
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
                    <p>Business model not found.</p>
                </div>
            </PageLayout>
        );
    }

    const title = activeModel.title.toLowerCase();

    // Strategy Pattern: Route to the correct specialized calculator
    if (title.includes('umbrelly') || title.includes('cloud')) {
        return <UmbrellyCloudAnalysis passedBms={bms} />;
    } else if (title.includes('rwa') || title.includes('token')) {
        return <RWAAnalysis passedBms={bms} />;
    } else {
        return <GenericAnalysis passedBms={bms} />;
    }
};

export default AnalysisBM;
