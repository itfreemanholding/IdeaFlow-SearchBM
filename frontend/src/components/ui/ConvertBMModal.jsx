import React, { useState, useEffect } from 'react';
import { Briefcase, X, Loader2 } from 'lucide-react';
import axios from 'axios';

const ConvertBMModal = ({ isOpen, onClose, onSuccess, idea }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const generateSuggestedTitle = (text) => {
        if (!text) return '';
        // Take the first line
        let firstLine = text.split('\n')[0].trim();
        
        // Limit to first 5 words if too long
        const words = firstLine.split(/\s+/);
        if (words.length > 5) {
            firstLine = words.slice(0, 5).join(' ') + '...';
        }
        
        // Capitalize first letter of each word
        return firstLine.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    useEffect(() => {
        if (isOpen && idea) {
            setDescription(idea.text || '');
            setTitle(generateSuggestedTitle(idea.text)); 
        }
    }, [isOpen, idea]);

    if (!isOpen || !idea) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await axios.post(`http://localhost:4005/api/business-ideas/${idea.id}/convert-to-bm`, {
                title,
                description
            });
            onSuccess(); // Triggers a re-fetch of the inbox
            handleClose();
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || 'Failed to convert idea to matching business model.');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setTitle('');
        setDescription('');
        setError(null);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
                onClick={handleClose}
            />
            
            {/* Modal Content */}
            <div className="relative bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg p-6 animate-in fade-in zoom-in-95 duration-200">
                <button 
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-slate-400 hover:text-slate-900 transition-colors"
                >
                    <X size={20} />
                </button>

                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
                        <Briefcase className="text-purple-600" size={20} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">Convert to Business Model</h3>
                </div>

                <p className="text-sm text-slate-500 mb-6">
                    Link this Telegram message to a new Business Model for deeper analysis. The message text has been copied to the description below.
                </p>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. AI Video Editor"
                            required
                            autoFocus
                            className="w-full bg-white border border-slate-300 rounded-xl py-2 px-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all shadow-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Description (From Telegram Message)</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={6}
                            className="w-full bg-white border border-slate-300 rounded-xl py-2 px-3 text-sm text-slate-900 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all shadow-sm resize-none custom-scrollbar"
                        />
                    </div>

                    <div className="flex justify-end gap-3 mt-6 pt-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="py-2.5 px-4 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || !title.trim()}
                            className="py-2.5 px-6 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium shadow-md shadow-purple-500/20 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading && <Loader2 size={16} className="animate-spin" />}
                            Convert to Model
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ConvertBMModal;
