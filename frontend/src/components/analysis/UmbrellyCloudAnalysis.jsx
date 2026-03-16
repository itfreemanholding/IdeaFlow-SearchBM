import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Activity, Briefcase, TrendingUp, Users, DollarSign, Store, Save, Loader2, Plus, Trash2, CheckCircle2, XCircle, Check, ChevronDown } from 'lucide-react';
import PageLayout from '../PageLayout';
import axios from 'axios';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart
} from 'recharts';
import { FaAws } from 'react-icons/fa';
import { SiGooglecloud } from 'react-icons/si';
import { VscAzure } from 'react-icons/vsc';
import { BiCloud } from 'react-icons/bi';

const INITIAL_FORM_STATE = {
    products: [],
    distribution_channels_list: [],
    distribution: '', channels_of_distribution: '',
    cac: '',
    ltv_1_month: '', ltv_3_months: '', ltv_6_months: '',
    ltv_1_year: '', ltv_2_years: '', ltv_3_years: '',
    revenue_churn_per_year: '',
    idea_notes: ''
};

const UmbrellyCloudAnalysis = ({ passedBms = [] }) => {
    const { bmId } = useParams();
    const navigate = useNavigate();
    
    const [bms, setBms] = useState([]);
    const [selectedBM, setSelectedBM] = useState(bmId || '');
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
    
    const dropdownRef = React.useRef(null);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Fetch the list of available business models on mount
    useEffect(() => {
        fetchAvailableBMs();
    }, []);

    // When a specific model is selected, fetch its saved analysis data
    useEffect(() => {
        if (selectedBM) {
            fetchAnalysisData(selectedBM);
        } else {
            setFormData(INITIAL_FORM_STATE);
        }
    }, [selectedBM]);

    const fetchAvailableBMs = async () => {
        try {
            const res = await axios.get('http://localhost:4005/api/current-bms');
            setBms(res.data);
            if (res.data.length > 0) {
                // If there's an ID in the URL, try to match it, else default to the first model
                const matchedId = bmId ? res.data.find(bm => bm.id.toString() === bmId)?.id?.toString() : null;
                const defaultId = matchedId || res.data[0].id.toString();
                setSelectedBM(defaultId);
                
                // Sync the URL if we defaulted to the first item (and bmId was missing or invalid)
                if (!bmId || defaultId !== bmId) {
                    navigate(`/analysis/${defaultId}`, { replace: true });
                }
            }
        } catch (error) {
            console.error('Failed to fetch BMs:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleModelSelect = (newId) => {
        setSelectedBM(newId);
        navigate(`/analysis/${newId}`);
    };

    const fetchAnalysisData = async (modelId) => {
        if (!modelId) return;
        try {
            const res = await axios.get(`http://localhost:4005/api/analysis/${modelId}`);
            // Overwrite form state but keep empty strings if null
            if (res.data) {
                const loaded = { ...INITIAL_FORM_STATE };
                Object.keys(INITIAL_FORM_STATE).forEach(key => {
                    if (res.data[key] !== null && res.data[key] !== undefined) {
                        loaded[key] = res.data[key];
                    }
                });
                
                // Add fallback mapping to heavily nested "products" arrays
                if (loaded.products && Array.isArray(loaded.products)) {
                    loaded.products = loaded.products.map(p => ({
                        id: p.id || Date.now() + Math.random(),
                        name: p.name || '',
                        isExpanded: p.isExpanded !== false,
                        reselling: p.reselling || { type: 'Direct', distributor_name: '', regions_allowed: '', vendor_margin_pct: '', client_margin_pct: '', net_terms_vendor: '', net_terms_client: '', funnel_pct: '' },
                        finops: p.finops || { funnel_pct: '', performance_fee_pct: '15', projected_months: '6', cost_of_service: '' },
                        perfectscale: p.perfectscale || { funnel_pct: '', vcpu_cost_umbrelly: '', vcpu_cost_perfectscale: '' },
                        commitments: p.commitments || { funnel_pct: '', performance_fee_pct: '10' },
                        aws_apn_poc_credits: p.aws_apn_poc_credits || ''
                    }));
                }

                setFormData(loaded);
            }
        } catch (error) {
            console.error('Failed to load analysis:', error);
        }
    };

    const handleSave = async () => {
        if (!selectedBM) return;
        setSaving(true);
        try {
            // Clean empty strings to nulls for Numeric DB columns
            const payload = {};
            Object.keys(formData).forEach(key => {
                let val = formData[key];
                if (val === '') val = null;
                // Parse strings to floats if they look like numbers and are not text fields or arrays
                if (val !== null && !['distribution', 'channels_of_distribution', 'products', 'distribution_channels_list', 'idea_notes'].includes(key)) {
                    val = parseFloat(val);
                }
                payload[key] = val;
            });

            await axios.post(`http://localhost:4005/api/analysis/${selectedBM}`, payload);
            
            // Show Success Notification & Button FX
            setSaveSuccess(true);
            setToast({ show: true, message: 'Parameters saved successfully!', type: 'success' });
            
            setTimeout(() => {
                setSaveSuccess(false);
                setToast(prev => ({ ...prev, show: false }));
            }, 2500);

        } catch (error) {
            console.error('Failed to save analysis:', error);
            setToast({ show: true, message: 'Failed to save parameters.', type: 'error' });
            setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
        } finally {
            setSaving(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // --- Dynamic Array Handlers ---
    const addProduct = () => {
        setFormData(prev => ({
            ...prev,
            products: [...prev.products, { 
                id: Date.now(), 
                name: '', 
                isExpanded: true,
                reselling: { type: 'Direct', distributor_name: '', regions_allowed: '', vendor_margin_pct: '', client_margin_pct: '', net_terms_vendor: '', net_terms_client: '', funnel_pct: '' },
                finops: { funnel_pct: '', performance_fee_pct: '15', projected_months: '6', cost_of_service: '' },
                perfectscale: { funnel_pct: '', vcpu_cost_umbrelly: '', vcpu_cost_perfectscale: '' },
                commitments: { funnel_pct: '', performance_fee_pct: '10' },
                aws_apn_poc_credits: ''
            }]
        }));
    };

    const removeProduct = (idx) => {
        setFormData(prev => {
            const newProducts = [...prev.products];
            newProducts.splice(idx, 1);
            return { ...prev, products: newProducts };
        });
    };

    const handleProductChange = (idx, field, value) => {
        setFormData(prev => {
            const newProducts = [...prev.products];
            newProducts[idx][field] = value;
            return { ...prev, products: newProducts };
        });
    };

    const toggleProductExpanded = async (idx) => {
        const isCurrentlyExpanded = formData.products[idx].isExpanded !== false;
        const newExpandedState = !isCurrentlyExpanded;

        // 1. Optimistically update UI instantly
        setFormData(prev => {
            const newProducts = [...prev.products];
            newProducts[idx] = { ...newProducts[idx], isExpanded: newExpandedState };
            return { ...prev, products: newProducts };
        });

        // 2. Silently auto-save to database to persist state across reloads without toast spam
        if (!selectedBM) return;
        try {
            const updatedProducts = [...formData.products];
            updatedProducts[idx] = { ...updatedProducts[idx], isExpanded: newExpandedState };

            const payload = {};
            Object.keys(formData).forEach(key => {
                let val = formData[key];
                if (key === 'products') {
                    val = updatedProducts; 
                }
                if (val === '') val = null;
                if (val !== null && !['distribution', 'channels_of_distribution', 'products', 'distribution_channels_list', 'idea_notes'].includes(key)) {
                    val = parseFloat(val);
                }
                payload[key] = val;
            });

            await axios.post(`http://localhost:4005/api/analysis/${selectedBM}`, payload);
        } catch (error) {
            console.error('Failed to auto-save expanded state:', error);
        }
    };

    const handleNestedProductChange = (idx, category, field, value) => {
        setFormData(prev => {
            const newProducts = [...prev.products];
            newProducts[idx] = {
                ...newProducts[idx],
                [category]: {
                    ...newProducts[idx][category],
                    [field]: value
                }
            };
            return { ...prev, products: newProducts };
        });
    };

    const addChannel = () => {
        setFormData(prev => ({
            ...prev,
            distribution_channels_list: [...prev.distribution_channels_list, { id: Date.now(), name: '', cac: '' }]
        }));
    };

    const removeChannel = (idx) => {
        setFormData(prev => {
            const newChannels = [...prev.distribution_channels_list];
            newChannels.splice(idx, 1);
            return { ...prev, distribution_channels_list: newChannels };
        });
    };

    const handleChannelChange = (idx, field, value) => {
        setFormData(prev => {
            const newChannels = [...prev.distribution_channels_list];
            newChannels[idx][field] = value;
            return { ...prev, distribution_channels_list: newChannels };
        });
    };

    // Calculate projection data exclusively for the Recharts graph
    const generateProjectionData = () => {
        // Calculate blended CAC from dynamic channels
        let avgCac = 0;
        if (formData.distribution_channels_list.length > 0) {
            const totalCac = formData.distribution_channels_list.reduce((sum, ch) => sum + (parseFloat(ch.cac) || 0), 0);
            avgCac = totalCac / formData.distribution_channels_list.length;
        } else {
            avgCac = parseFloat(formData.cac) || 0; // Fallback to classic
        }

        const cac = avgCac;
        
        // Use manual LTV overrides, but if products exist, you might optionally calculate LTV based on Blended Average Check / Churn. 
        // For now, we will prefer manual LTV curve input from the user.
        const ltv1m = parseFloat(formData.ltv_1_month) || 0;
        const ltv3m = parseFloat(formData.ltv_3_months) || 0;
        const ltv6m = parseFloat(formData.ltv_6_months) || 0;
        const ltv1y = parseFloat(formData.ltv_1_year) || 0;
        const ltv2y = parseFloat(formData.ltv_2_years) || 0;
        const ltv3y = parseFloat(formData.ltv_3_years) || 0;

        // Churn applies a decay logic
        let churn = parseFloat(formData.revenue_churn_per_year) || 0;
        let retentionY1 = 1 - (churn / 100);
        let retentionY2 = retentionY1 * retentionY1;
        let retentionY3 = retentionY2 * retentionY1;

        return [
            { 
                time: 'Day 0', 
                CAC: cac, 
                LTV: 0, 
                NetProfit: -cac
            },
            { 
                time: '1 Mo', 
                CAC: cac, 
                LTV: ltv1m, 
                NetProfit: ltv1m - cac
            },
            { 
                time: '3 Mo', 
                CAC: cac, 
                LTV: ltv3m, 
                NetProfit: ltv3m - cac
            },
            { 
                time: '6 Mo', 
                CAC: cac, 
                LTV: ltv6m, 
                NetProfit: ltv6m - cac
            },
            { 
                time: '1 Yr', 
                CAC: cac, 
                LTV: ltv1y * retentionY1, 
                NetProfit: (ltv1y * retentionY1) - cac 
            },
            { 
                time: '2 Yr', 
                CAC: cac, 
                LTV: ltv2y * retentionY2, 
                NetProfit: (ltv2y * retentionY2) - cac 
            },
            { 
                time: '3 Yr', 
                CAC: cac, 
                LTV: ltv3y * retentionY3, 
                NetProfit: (ltv3y * retentionY3) - cac 
            }
        ];
    };

    // --- Helper for Product Icons ---
    const getProductIcon = (name) => {
        const lowerName = name.toLowerCase();
        if (lowerName.includes('aws') || lowerName.includes('amazon')) return <FaAws className="text-[#FF9900]" size={20} />;
        if (lowerName.includes('gcp') || lowerName.includes('google')) return <SiGooglecloud className="text-[#4285F4]" size={20} />;
        if (lowerName.includes('azure') || lowerName.includes('microsoft')) return <VscAzure className="text-[#0089D6]" size={20} />;
        return <BiCloud className="text-slate-400" size={20} />;
    };

    const InputField = ({ label, name, type = 'number', placeholder="0.00", prefix=null, suffix=null }) => (
        <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">{label}</label>
            <div className="relative">
                {prefix && <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">{prefix}</div>}
                <input
                    type={type}
                    name={name}
                    value={formData[name]}
                    onChange={handleInputChange}
                    placeholder={placeholder}
                    className={`w-full bg-white border border-slate-300 rounded-xl py-2 ${prefix ? 'pl-8' : 'px-3'} ${suffix ? 'pr-8' : 'px-3'} text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all shadow-sm`}
                />
                {suffix && <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400 text-sm">{suffix}</div>}
            </div>
        </div>
    );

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
                            Deep Unit Economics Analysis (Анализ БМ)
                        </h2>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                            <Loader2 className="animate-spin text-purple-500" size={40} />
                        </div>
                    ) : bms.length === 0 ? (
                        <div className="text-center p-12 bg-white rounded-2xl shadow-sm border border-slate-200">
                            <Briefcase className="mx-auto text-slate-300 mb-4" size={48} />
                            <h3 className="text-xl font-bold text-slate-900 mb-2">No Business Models Found</h3>
                            <p className="text-slate-500">Go to "Текущие БМ" to create your first model before analyzing it.</p>
                        </div>
                    ) : (
                        <div className="max-w-7xl mx-auto space-y-6">
                            
                            {/* Toolbar */}
                            <div className="relative z-30 flex flex-col md:flex-row items-stretch md:items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-bottom-4 gap-4 md:gap-0">
                                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 flex-1">
                                    <label className="text-sm font-semibold text-slate-700 whitespace-nowrap">Select Model:</label>
                                    
                                    {/* Custom Dropdown UI */}
                                    <div className="relative w-full max-w-sm" ref={dropdownRef}>
                                        <button 
                                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                            className="w-full flex items-center justify-between bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-sm text-slate-900 font-medium hover:bg-slate-50 hover:border-purple-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all shadow-sm"
                                        >
                                            <span className="truncate pr-4">
                                                {selectedBM 
                                                    ? bms.find(bm => bm.id.toString() === selectedBM.toString())?.title || 'Select a model...'
                                                    : 'Select a model...'
                                                }
                                                {selectedBM && bms.find(bm => bm.id.toString() === selectedBM.toString()) && (
                                                    <span className="ml-2 text-slate-400 font-normal">
                                                        ({bms.find(bm => bm.id.toString() === selectedBM.toString()).status})
                                                    </span>
                                                )}
                                            </span>
                                            <ChevronDown size={18} className={`text-slate-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        {isDropdownOpen && (
                                            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 py-1 max-h-60 overflow-y-auto">
                                                {bms.map((bm) => {
                                                    const isSelected = selectedBM.toString() === bm.id.toString();
                                                    return (
                                                        <button
                                                            key={bm.id}
                                                            onClick={() => {
                                                                handleModelSelect(bm.id.toString());
                                                                setIsDropdownOpen(false);
                                                            }}
                                                            className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center justify-between group
                                                                ${isSelected 
                                                                    ? 'bg-purple-50 text-purple-700 font-semibold' 
                                                                    : 'text-slate-700 hover:bg-slate-50 hover:text-purple-600 font-medium'
                                                                }`}
                                                        >
                                                            <span className="truncate">{bm.title} <span className="text-xs font-normal opacity-60 ml-2">({bm.status})</span></span>
                                                            {isSelected && <Check size={16} className="text-purple-600 animate-in zoom-in" />}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                </div>
                                <button
                                    onClick={handleSave}
                                    disabled={saving || saveSuccess}
                                    className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md disabled:opacity-80
                                        ${saveSuccess 
                                            ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20' 
                                            : 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-500/20'
                                        }`}
                                >
                                    {saving ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : saveSuccess ? (
                                        <Check size={16} className="animate-in zoom-in-50" />
                                    ) : (
                                        <Save size={16} />
                                    )}
                                    {saving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Parameters'}
                                </button>
                            </div>

                            {/* Main Content Area */}
                            <div className="flex flex-col gap-6">
                                
                                {/* Top Section: Inputs Side by Side */}
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-5">
                                    
                                    {/* Cost Metrics & Multi-Product */}
                                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-2">
                                                <Store className="text-slate-400" size={18} />
                                                <h3 className="font-bold text-slate-900">Products & Engine Core</h3>
                                            </div>
                                            <button onClick={addProduct} className="p-1 hover:bg-slate-100 rounded text-purple-600 transition-colors tooltip" title="Add Product Stream">
                                                <Plus size={16} />
                                            </button>
                                        </div>

                                        {formData.products.length > 0 && (
                                            <div className="space-y-6 mb-4">
                                                {formData.products.map((product, idx) => {
                                                    const isAWS = product.name.toLowerCase().includes('aws');
                                                    
                                                    return (
                                                    <div key={product.id || idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 relative group">
                                                        <button onClick={() => removeProduct(idx)} className="absolute -top-2 -right-2 bg-white border border-slate-200 rounded-full p-1 text-slate-400 hover:text-red-500 hover:border-red-200 opacity-0 group-hover:opacity-100 transition-all shadow-sm z-10">
                                                            <Trash2 size={12} />
                                                        </button>
                                                        
                                                        {/* Header: Provider Name */}
                                                        <div className={`flex items-center gap-3 ${product.isExpanded !== false ? 'mb-4' : ''}`}>
                                                            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm shrink-0">
                                                                {getProductIcon(product.name)}
                                                            </div>
                                                            <input type="text" value={product.name} onChange={(e) => handleProductChange(idx, 'name', e.target.value)} placeholder="Cloud Provider Name (e.g. AWS)" className="flex-1 bg-white border border-slate-300 rounded-lg py-2 px-3 text-sm text-slate-900 focus:outline-none focus:border-purple-500 font-bold transition-colors shadow-sm" />
                                                            <button 
                                                                type="button" 
                                                                onClick={() => toggleProductExpanded(idx)}
                                                                className="p-2 bg-white border border-slate-200 rounded-lg shadow-sm text-slate-400 hover:text-purple-600 hover:border-purple-200 transition-all"
                                                                title={product.isExpanded !== false ? "Collapse" : "Expand"}
                                                            >
                                                                <ChevronDown size={18} className={`transition-transform duration-300 ${product.isExpanded !== false ? 'rotate-180 text-purple-600' : ''}`} />
                                                            </button>
                                                        </div>

                                                        {product.isExpanded !== false && (
                                                        <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200 origin-top">
                                                            {/* Reselling Section */}
                                                            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                                                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center justify-between">
                                                                    <span>Reselling (Recurring)</span>
                                                                    <div className="relative w-24">
                                                                        <input type="number" value={product.reselling?.funnel_pct} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'funnel_pct', e.target.value)} placeholder="Funnel %" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1 pl-2 pr-5 text-[10px] text-slate-700 focus:outline-none focus:border-purple-500 font-normal" />
                                                                        <span className="absolute inset-y-0 right-1.5 flex items-center pointer-events-none text-slate-400 text-[10px]">%</span>
                                                                    </div>
                                                                </h4>
                                                                <div className="grid grid-cols-2 gap-3 mb-3">
                                                                    <select value={product.reselling.type} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'type', e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 px-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500">
                                                                        <option value="Direct">Direct</option>
                                                                        <option value="Distributor">Distributor</option>
                                                                    </select>
                                                                    {product.reselling.type === 'Distributor' && (
                                                                        <input type="text" value={product.reselling.distributor_name} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'distributor_name', e.target.value)} placeholder="Distributor Name" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 px-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                    )}
                                                                </div>
                                                                <div className="mb-3">
                                                                    <input type="text" value={product.reselling.regions_allowed} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'regions_allowed', e.target.value)} placeholder="Regions Allowed (e.g. US, EU)" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 px-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                </div>
                                                                
                                                                <div className="grid grid-cols-2 gap-3 mb-3">
                                                                    <div>
                                                                        <label className="block text-[10px] text-slate-400 uppercase mb-1">Vendor Margin %</label>
                                                                        <div className="relative">
                                                                            <input type="number" value={product.reselling.vendor_margin_pct} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'vendor_margin_pct', e.target.value)} placeholder="0" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 pl-2 pr-6 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                            <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none text-slate-400 text-xs">%</span>
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <label className="block text-[10px] text-slate-400 uppercase mb-1">Client Margin %</label>
                                                                        <div className="relative">
                                                                            <input type="number" value={product.reselling.client_margin_pct} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'client_margin_pct', e.target.value)} placeholder="0" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 pl-2 pr-6 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                            <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none text-slate-400 text-xs">%</span>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Margin Calculator FX */}
                                                                {(product.reselling.vendor_margin_pct !== '' && product.reselling.client_margin_pct !== '') && (
                                                                    <div className="mb-4 px-2 py-1 bg-emerald-50 rounded text-[11px] font-medium text-emerald-700 flex justify-between border border-emerald-100">
                                                                        <span>Margin Delta:</span>
                                                                        <span>{((parseFloat(product.reselling.vendor_margin_pct) || 0) - (parseFloat(product.reselling.client_margin_pct) || 0)).toFixed(1)}%</span>
                                                                    </div>
                                                                )}

                                                                <div className="grid grid-cols-2 gap-3 mb-1">
                                                                    <div>
                                                                        <label className="block text-[10px] text-slate-400 uppercase mb-1">Net Terms (Vendor)</label>
                                                                        <div className="relative">
                                                                            <input type="number" value={product.reselling.net_terms_vendor} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'net_terms_vendor', e.target.value)} placeholder="Days" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 px-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                            <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none text-slate-400 text-[10px]">days</span>
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <label className="block text-[10px] text-slate-400 uppercase mb-1">Net Terms (Client)</label>
                                                                        <div className="relative">
                                                                            <input type="number" value={product.reselling.net_terms_client} onChange={(e) => handleNestedProductChange(idx, 'reselling', 'net_terms_client', e.target.value)} placeholder="Days" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 px-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                            <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none text-slate-400 text-[10px]">days</span>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Cashflow Gap FX */}
                                                                {(product.reselling.net_terms_vendor !== '' && product.reselling.net_terms_client !== '') && (
                                                                    <div className={`mt-2 px-2 py-1 rounded text-[11px] font-medium flex justify-between border ${((parseFloat(product.reselling.net_terms_client) || 0) - (parseFloat(product.reselling.net_terms_vendor) || 0)) > 0 ? 'bg-red-50 text-red-700 border-red-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100'}`}>
                                                                        <span>Cashflow Gap:</span>
                                                                        <span>{((parseFloat(product.reselling.net_terms_client) || 0) - (parseFloat(product.reselling.net_terms_vendor) || 0))} Days</span>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* FinOps & Commitments Row */}
                                                            <div className="grid grid-cols-1 gap-3">
                                                                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                                                    <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex justify-between items-center">
                                                                        <span>FinOps (One-time payment)</span>
                                                                        <div className="relative w-24">
                                                                            <input type="number" value={product.finops?.funnel_pct} onChange={(e) => handleNestedProductChange(idx, 'finops', 'funnel_pct', e.target.value)} placeholder="Funnel %" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1 pl-2 pr-5 text-[10px] text-slate-700 focus:outline-none focus:border-purple-500 font-normal" />
                                                                            <span className="absolute inset-y-0 right-1.5 flex items-center pointer-events-none text-slate-400 text-[10px]">%</span>
                                                                        </div>
                                                                    </h4>
                                                                    <div className="grid grid-cols-2 gap-3 mb-2">
                                                                        <div>
                                                                            <label className="block text-[10px] text-slate-400 mb-1">Cost of Service</label>
                                                                            <div className="relative">
                                                                                <span className="absolute inset-y-0 left-2 flex items-center pointer-events-none text-slate-400 text-xs">$</span>
                                                                                <input type="number" value={product.finops?.cost_of_service} onChange={(e) => handleNestedProductChange(idx, 'finops', 'cost_of_service', e.target.value)} placeholder="0.00" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 pl-5 pr-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                            </div>
                                                                        </div>
                                                                        <div>
                                                                            <label className="block text-[10px] text-slate-400 mb-1">Performance Fee</label>
                                                                            <div className="relative flex items-center gap-1">
                                                                                <input type="number" value={product.finops?.performance_fee_pct} onChange={(e) => handleNestedProductChange(idx, 'finops', 'performance_fee_pct', e.target.value)} placeholder="15" className="w-14 bg-slate-50 border border-slate-200 rounded-md py-1.5 px-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                                <span className="text-[10px] text-slate-500 font-bold">% * </span>
                                                                                <input type="number" value={product.finops?.projected_months} onChange={(e) => handleNestedProductChange(idx, 'finops', 'projected_months', e.target.value)} placeholder="mo" className="flex-1 bg-slate-50 border border-slate-200 rounded-md py-1.5 px-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500" title="Projected Months" />
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    {(product.finops?.performance_fee_pct !== '' && product.finops?.performance_fee_pct !== undefined && product.finops?.projected_months !== '') && (
                                                                        <div className="px-2 py-1 bg-emerald-50 rounded text-[11px] font-medium text-emerald-700 flex justify-between border border-emerald-100">
                                                                            <span>Total Fee (from 1st mo savings):</span>
                                                                            <span>{((parseFloat(product.finops.performance_fee_pct) || 0) * (parseFloat(product.finops.projected_months) || 0)).toFixed(1)}%</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                
                                                                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                                                    <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex justify-between items-center">
                                                                        <span>Commitments (EDP) (Recurring)</span>
                                                                        <div className="relative w-24">
                                                                            <input type="number" value={product.commitments?.funnel_pct} onChange={(e) => handleNestedProductChange(idx, 'commitments', 'funnel_pct', e.target.value)} placeholder="Funnel %" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1 pl-2 pr-5 text-[10px] text-slate-700 focus:outline-none focus:border-purple-500 font-normal" />
                                                                            <span className="absolute inset-y-0 right-1.5 flex items-center pointer-events-none text-slate-400 text-[10px]">%</span>
                                                                        </div>
                                                                    </h4>
                                                                    <div className="relative w-1/2">
                                                                        <label className="block text-[10px] text-slate-400 mb-1">Performance Fee</label>
                                                                        <input type="number" value={product.commitments?.performance_fee_pct} onChange={(e) => handleNestedProductChange(idx, 'commitments', 'performance_fee_pct', e.target.value)} placeholder="Fee %" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 pl-2 pr-6 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                        <span className="absolute inset-y-0 right-2 bottom-0 flex items-center h-[28px] pointer-events-none text-slate-400 text-xs">%</span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Perfectscale / Kubernetes Section */}
                                                            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                                                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center justify-between">
                                                                    <span>Kubernetes (Perfectscale) (Recurring)</span>
                                                                    <div className="relative w-24">
                                                                        <input type="number" value={product.perfectscale?.funnel_pct} onChange={(e) => handleNestedProductChange(idx, 'perfectscale', 'funnel_pct', e.target.value)} placeholder="Funnel %" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1 pl-2 pr-5 text-[10px] text-slate-700 focus:outline-none focus:border-purple-500 font-normal" />
                                                                        <span className="absolute inset-y-0 right-1.5 flex items-center pointer-events-none text-slate-400 text-[10px]">%</span>
                                                                    </div>
                                                                </h4>
                                                                <div className="grid grid-cols-2 gap-3 mb-1">
                                                                    <div>
                                                                        <label className="block text-[10px] text-slate-400 mb-1">Client vCPU Charge</label>
                                                                        <div className="relative">
                                                                            <span className="absolute inset-y-0 left-2 flex items-center pointer-events-none text-slate-400 text-xs">$</span>
                                                                            <input type="number" value={product.perfectscale?.vcpu_cost_umbrelly} onChange={(e) => handleNestedProductChange(idx, 'perfectscale', 'vcpu_cost_umbrelly', e.target.value)} placeholder="0.00" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 pl-5 pr-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                        </div>
                                                                    </div>
                                                                    <div>
                                                                        <label className="block text-[10px] text-slate-400 mb-1">Our vCPU Cost</label>
                                                                        <div className="relative">
                                                                            <span className="absolute inset-y-0 left-2 flex items-center pointer-events-none text-slate-400 text-xs">$</span>
                                                                            <input type="number" value={product.perfectscale?.vcpu_cost_perfectscale} onChange={(e) => handleNestedProductChange(idx, 'perfectscale', 'vcpu_cost_perfectscale', e.target.value)} placeholder="0.00" className="w-full bg-slate-50 border border-slate-200 rounded-md py-1.5 pl-5 pr-2 text-xs text-slate-700 focus:outline-none focus:border-purple-500" />
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Perfectscale FX */}
                                                                {(product.perfectscale?.vcpu_cost_umbrelly != null && product.perfectscale?.vcpu_cost_umbrelly !== '' && product.perfectscale?.vcpu_cost_perfectscale != null && product.perfectscale?.vcpu_cost_perfectscale !== '') && (
                                                                    <div className="mt-3 px-2 py-1.5 bg-emerald-50 rounded text-[11px] font-medium text-emerald-700 flex flex-col gap-1 border border-emerald-100">
                                                                        <div className="flex justify-between">
                                                                            <span>vCPU Margin ($):</span>
                                                                            <span>${(parseFloat(product.perfectscale.vcpu_cost_umbrelly) - parseFloat(product.perfectscale.vcpu_cost_perfectscale)).toFixed(2)}</span>
                                                                        </div>
                                                                        <div className="flex justify-between mt-1 pt-1 border-t border-emerald-100/50">
                                                                            <span>vCPU Margin (%):</span>
                                                                            <span>{(((parseFloat(product.perfectscale.vcpu_cost_umbrelly) - parseFloat(product.perfectscale.vcpu_cost_perfectscale)) / parseFloat(product.perfectscale.vcpu_cost_umbrelly)) * 100).toFixed(1)}%</span>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Conditional AWS APN POC Credits */}
                                                            {isAWS && (
                                                                <div className="bg-[#FF9900]/10 p-3 rounded-lg border border-[#FF9900]/20 shadow-sm transition-all duration-300 animate-in fade-in slide-in-from-top-2">
                                                                    <label className="block text-xs font-bold text-[#FF9900] uppercase tracking-wider mb-2 flex items-center gap-2">
                                                                        <FaAws size={14} /> AWS APN POC Credits
                                                                    </label>
                                                                    <div className="relative">
                                                                        <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-[#FF9900] text-sm font-bold">$</span>
                                                                        <input type="number" value={product.aws_apn_poc_credits} onChange={(e) => handleProductChange(idx, 'aws_apn_poc_credits', e.target.value)} placeholder="0.00" className="w-full bg-white border border-[#FF9900]/30 rounded-md py-2 pl-7 pr-3 text-sm text-slate-900 focus:outline-none focus:border-[#FF9900] focus:ring-1 focus:ring-[#FF9900]" />
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        )}
                                                    </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Acquisition & Channels */}
                                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-2">
                                                <Users className="text-slate-400" size={18} />
                                                <h3 className="font-bold text-slate-900">Acquisition Engine</h3>
                                            </div>
                                            <button onClick={addChannel} className="p-1 hover:bg-slate-100 rounded text-purple-600 transition-colors tooltip" title="Add Distribution Channel">
                                                <Plus size={16} />
                                            </button>
                                        </div>
                                        <div className="space-y-4">

                                            {formData.distribution_channels_list.length > 0 && (
                                                <div className="space-y-3 mb-4">
                                                    {formData.distribution_channels_list.map((channel, idx) => (
                                                        <div key={channel.id || idx} className="flex items-center gap-2 group">
                                                            <div className="bg-white p-1.5 rounded-lg border border-slate-200 shadow-sm shrink-0">
                                                                {getProductIcon(channel.name)}
                                                            </div>
                                                            <input type="text" value={channel.name} onChange={(e) => handleChannelChange(idx, 'name', e.target.value)} placeholder="Channel (e.g. SEO)" className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 text-sm focus:outline-none focus:border-purple-500 focus:bg-white transition-colors" />
                                                            <div className="relative w-24">
                                                                <span className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-slate-400 text-xs">$</span>
                                                                <input type="number" value={channel.cac} onChange={(e) => handleChannelChange(idx, 'cac', e.target.value)} placeholder="CAC" className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 pl-5 pr-2 text-sm focus:outline-none focus:border-purple-500 focus:bg-white transition-colors" />
                                                            </div>
                                                            <button onClick={() => removeChannel(idx)} className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="border-t border-slate-100 pt-4">
                                                <InputField label="Blended Cost (CAC)" name="cac" prefix="$" />
                                            </div>
                                            
                                        </div>
                                    </div>

                                    {/* LTV Curve */}
                                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                        <div className="flex items-center gap-2 mb-4">
                                            <TrendingUp className="text-slate-400" size={18} />
                                            <h3 className="font-bold text-slate-900">Lifetime Value (LTV) Timeline</h3>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            <InputField label="LTV: 1 Mo" name="ltv_1_month" prefix="$" />
                                            <InputField label="LTV: 3 Mo" name="ltv_3_months" prefix="$" />
                                            <InputField label="LTV: 6 Mo" name="ltv_6_months" prefix="$" />
                                            <InputField label="LTV: 1 Yr" name="ltv_1_year" prefix="$" />
                                            <InputField label="LTV: 2 Yr" name="ltv_2_years" prefix="$" />
                                            <InputField label="LTV: 3 Yr" name="ltv_3_years" prefix="$" />
                                        </div>
                                        <InputField label="Annual Revenue Churn" name="revenue_churn_per_year" suffix="%" />
                                    </div>

                                </div>

                                {/* Bottom Section: The Simulation Box */}
                                <div className="animate-in fade-in slide-in-from-bottom-5" style={{ animationDelay: '100ms' }}>
                                    
                                    {/* Simulation Box */}
                                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-full min-h-[500px] flex flex-col">
                                        
                                        {/* Chart Header */}                 <div className="flex items-center justify-between mb-8">
                                            <div>
                                                <h3 className="text-xl font-bold text-slate-900">3-Year Profitability Simulation</h3>
                                                <p className="text-sm text-slate-500 mt-1">LTV vs CAC crossover factoring in churn decay over time.</p>
                                            </div>
                                            <div className="px-4 py-2 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center gap-2">
                                                <DollarSign size={18} className="text-emerald-500" />
                                                <span className="font-semibold text-emerald-700">Net: ${generateProjectionData()[6].NetProfit.toFixed(2)}</span>
                                            </div>
                                        </div>

                                        <div className="flex-1 w-full min-h-[400px]">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={generateProjectionData()} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                                    <defs>
                                                        <linearGradient id="colorLTV" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                                        </linearGradient>
                                                        <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                                                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                                                        </linearGradient>
                                                    </defs>
                                                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                                                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(val) => `$${val}`} />
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                    <Tooltip 
                                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                                                    />
                                                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                                                    
                                                    {/* The static CAC line cost */}
                                                    <Line type="monotone" dataKey="CAC" stroke="#ef4444" strokeWidth={2} dot={false} strokeDasharray="5 5" name="Acq. Cost (CAC)" />
                                                    
                                                    {/* Pure LTV Curve */}
                                                    <Area type="monotone" dataKey="LTV" stroke="#10b981" fillOpacity={1} fill="url(#colorLTV)" strokeWidth={2} name="Lifetime Value" />
                                                    
                                                    {/* Net Profit Curve Subtracting CAC */}
                                                    <Area type="monotone" dataKey="NetProfit" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorNet)" strokeWidth={2} name="Net Profit (LTV-CAC)" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                </div>

                                {/* Idea Cards Notes */}
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-bottom-6" style={{ animationDelay: '200ms' }}>
                                    <div className="flex items-center gap-2 mb-4">
                                        <Activity className="text-slate-400" size={18} />
                                        <h3 className="font-bold text-slate-900">Idea Cards & General Notes</h3>
                                    </div>
                                    <textarea
                                        value={formData.idea_notes || ''}
                                        onChange={(e) => setFormData({...formData, idea_notes: e.target.value})}
                                        placeholder="Type any thoughts, specific assumptions, or idea derivations here..."
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-4 px-5 text-sm text-slate-800 focus:outline-none focus:border-purple-500 focus:bg-white transition-all shadow-inner min-h-[160px] resize-y custom-scrollbar"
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

export default UmbrellyCloudAnalysis;
