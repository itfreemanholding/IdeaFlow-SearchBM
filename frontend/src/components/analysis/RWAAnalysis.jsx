import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Loader2, Activity, Save, CheckCircle2, XCircle, Check, ChevronDown, Store, Plus, Trash2 } from 'lucide-react';
import PageLayout from '../PageLayout';

const INITIAL_FORM_STATE = {
    products: [],
    distribution_channels_list: [],
    cac: '',
    tokens_issued: '',
    token_price: '',
    tvl_management_fee_pct: '',
    secondary_market_fee_pct: '',
    idea_notes: '',
};

const RWAAnalysis = ({ passedBms = [] }) => {
    const { bmId } = useParams();
    const navigate = useNavigate();
    
    // Fallback to internal fetch if passedBms is not provided or empty
    const [bms, setBms] = useState(passedBms);
    const [selectedBM, setSelectedBM] = useState(bmId || (passedBms.length > 0 ? passedBms[0].id.toString() : ''));
    
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [loading, setLoading] = useState(!passedBms.length);
    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const dropdownRef = React.useRef(null);

    useEffect(() => {
        if (!passedBms || passedBms.length === 0) {
            fetchAvailableBMs();
        } else {
            setBms(passedBms);
            setSelectedBM(bmId || passedBms[0].id.toString());
        }
    }, [passedBms, bmId]);

    const fetchAvailableBMs = async () => {
        try {
            const res = await axios.get('http://localhost:4005/api/current-bms');
            setBms(res.data);
            if (res.data.length > 0) {
                const matchedId = bmId ? res.data.find(bm => bm.id.toString() === bmId)?.id?.toString() : null;
                const defaultId = matchedId || res.data[0].id.toString();
                setSelectedBM(defaultId);
            }
        } catch (error) {
            console.error('Failed to fetch BMs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (selectedBM) {
            fetchAnalysisData(selectedBM);
        }
    }, [selectedBM]);

    const fetchAnalysisData = async (modelId) => {
        try {
            const res = await axios.get(`http://localhost:4005/api/analysis/${modelId}`);
            if (res.data) {
                const loaded = { ...INITIAL_FORM_STATE };
                Object.keys(INITIAL_FORM_STATE).forEach(key => {
                    if (res.data[key] !== null && res.data[key] !== undefined) {
                        loaded[key] = res.data[key];
                    }
                });
                setFormData(loaded);
            }
        } catch (error) {
            console.error('Failed to load RWA analysis:', error);
        }
    };

    const handleModelSelect = (newId) => {
        setSelectedBM(newId);
        navigate(`/analysis/${newId}`);
        setIsDropdownOpen(false);
    };

    const handleSave = async () => {
        if (!selectedBM) return;
        setSaving(true);
        try {
            const payload = {};
            Object.keys(formData).forEach(key => {
                let val = formData[key];
                if (val === '') val = null;
                if (val !== null && !['products', 'distribution_channels_list', 'idea_notes'].includes(key)) {
                    val = parseFloat(val);
                }
                payload[key] = val;
            });

            await axios.post(`http://localhost:4005/api/analysis/${selectedBM}`, payload);
            setSaveSuccess(true);
            setToast({ show: true, message: 'RWA Parameters saved!', type: 'success' });
            setTimeout(() => {
                setSaveSuccess(false);
                setToast(prev => ({ ...prev, show: false }));
            }, 2500);
        } catch (error) {
            console.error('Failed to save analysis:', error);
            setToast({ show: true, message: 'Failed to save RWA parameters.', type: 'error' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
        } finally {
            setSaving(false);
        }
    };

    return (
        <PageLayout>
            {/* Toast Notification */}
            {toast.show && (
                <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border animate-in slide-in-from-bottom-5 fade-in ${toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                    {toast.type === 'success' ? <CheckCircle2 size={20} className="text-emerald-500" /> : <XCircle size={20} className="text-red-500" />}
                    <span className="font-semibold text-sm">{toast.message}</span>
                </div>
            )}

            <main className="flex-1 flex flex-col h-full overflow-hidden z-10">
                <header className="glass bg-white/50 border-b border-slate-200 p-4 md:p-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
                    <div className="flex items-center gap-3">
                        <Activity className="text-slate-400" size={24} />
                        <h2 className="text-xl font-semibold text-slate-900">
                            Real World Asset (RWA) Analysis
                        </h2>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                    {loading ? (
                        <div className="flex justify-center items-center h-full"><Loader2 className="animate-spin text-blue-500" size={40} /></div>
                    ) : (
                        <div className="max-w-7xl mx-auto space-y-6">
                            
                            {/* Toolbar */}
                            <div className="relative z-30 flex flex-col md:flex-row items-stretch md:items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm gap-4">
                                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 flex-1">
                                    <label className="text-sm font-semibold text-slate-700 whitespace-nowrap">Select Model:</label>
                                    <div className="relative w-full max-w-sm" ref={dropdownRef}>
                                        <button 
                                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                            className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 font-medium hover:bg-slate-50 hover:border-blue-200 transition-all shadow-sm"
                                        >
                                            <span className="truncate pr-4">
                                                {selectedBM ? bms.find(bm => bm.id.toString() === selectedBM.toString())?.title || 'Select...' : 'Select...'}
                                            </span>
                                            <ChevronDown size={18} className={`text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>
                                        {isDropdownOpen && (
                                            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden py-1 max-h-60 overflow-y-auto">
                                                {bms.map((bm) => (
                                                    <button
                                                        key={bm.id}
                                                        onClick={() => handleModelSelect(bm.id.toString())}
                                                        className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 text-slate-700 font-medium"
                                                    >
                                                        {bm.title}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={handleSave}
                                    disabled={saving || saveSuccess}
                                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20"
                                >
                                    {saving ? <Loader2 size={16} className="animate-spin" /> : saveSuccess ? <Check size={16} /> : <Save size={16} />}
                                    Save Parameters
                                </button>
                            </div>

                            {/* RWA Inputs */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {/* Tokenization Engine Box */}
                                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                    <div className="flex items-center gap-2 mb-4">
                                        <Store className="text-slate-400" size={18} />
                                        <h3 className="font-bold text-slate-900">RWA Tokenization Engine</h3>
                                    </div>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Total Value Locked (TVL) Target</label>
                                            <div className="relative">
                                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">$</span>
                                                <input
                                                    type="number"
                                                    value={formData.tokens_issued || ''}
                                                    onChange={(e) => setFormData({...formData, tokens_issued: e.target.value})}
                                                    placeholder="0.00"
                                                    className="w-full bg-white border border-slate-300 rounded-xl py-2 pl-8 px-3 text-sm text-slate-900 focus:outline-none focus:border-blue-500 transition-all shadow-sm"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Management Fee (AUM)</label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    value={formData.tvl_management_fee_pct || ''}
                                                    onChange={(e) => setFormData({...formData, tvl_management_fee_pct: e.target.value})}
                                                    placeholder="0.00"
                                                    className="w-full bg-white border border-slate-300 rounded-xl py-2 px-3 pr-8 text-sm text-slate-900 focus:outline-none focus:border-blue-500 transition-all shadow-sm"
                                                />
                                                <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400">%</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Idea Cards Notes */}
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <div className="flex items-center gap-2 mb-4">
                                    <Activity className="text-slate-400" size={18} />
                                    <h3 className="font-bold text-slate-900">Idea Cards & General Notes</h3>
                                </div>
                                <div className="animate-in fade-in slide-in-from-bottom-2">
                                    <textarea
                                        value={formData.idea_notes || ''}
                                        onChange={(e) => setFormData({...formData, idea_notes: e.target.value})}
                                        placeholder="Type any thoughts, specific assumptions, or idea derivations here..."
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-4 px-5 text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white transition-all shadow-inner min-h-[160px] resize-y"
                                    />
                                </div>
                            </div>

                        </div>
                    )}
                </div>
            </main>
        </PageLayout>
    );
};

export default RWAAnalysis;
