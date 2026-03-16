import React from 'react';
import { ExternalLink, Lightbulb, MessageSquare, Calendar, User, Trash2, Briefcase, CheckCircle2, ArrowRight } from 'lucide-react';
import { format, parseISO } from 'date-fns';

const IdeaCard = ({ idea, onDelete, onConvertFull, onConvertDraft }) => {
    const isLink = idea.category === 'Links';
    const isBusinessIdea = idea.category === 'Business Ideas';

    // Format date safely
    const formattedDate = idea.date_added
        ? format(parseISO(idea.date_added), 'MMM d, yyyy h:mm a')
        : 'Unknown date';

    return (
        <div className="glass rounded-xl p-6 transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:shadow-blue-500/10 hover:-translate-y-1 group relative overflow-hidden bg-white/60">
            {/* Glow effect on hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            <div className="flex justify-between items-start mb-4 relative z-10">
                <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl ${isLink ? 'bg-blue-50 text-blue-600' :
                            isBusinessIdea ? 'bg-amber-50 text-amber-600' :
                                'bg-purple-50 text-purple-600'
                        }`}>
                        {isLink ? <ExternalLink size={20} /> :
                            isBusinessIdea ? <Lightbulb size={20} /> :
                                <MessageSquare size={20} />}
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg text-slate-900 capitalize">{idea.category}</h3>
                        <div className="flex items-center text-xs text-slate-500 gap-3 mt-1">
                            <span className="flex items-center gap-1"><User size={12} /> {idea.author}</span>
                            <span className="flex items-center gap-1"><Calendar size={12} /> {formattedDate}</span>
                        </div>
                    </div>
                </div>
                {onDelete && (
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log("Delete clicked for ID:", idea.id, "Full Idea Object:", idea);
                            onDelete(idea.id);
                        }}
                        className="p-2 -mr-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Idea"
                    >
                        <Trash2 size={16} />
                    </button>
                )}
            </div>

            <div className="mt-4 text-slate-700 whitespace-pre-wrap leading-relaxed relative z-10 flex-grow font-light">
                {idea.text}
            </div>

            {idea.media_path && (
                <div className="mt-4 relative z-10 w-full overflow-hidden rounded-lg border border-slate-200">
                    <img 
                        src={`http://localhost:4005${idea.media_path}`} 
                        alt="Attached media" 
                        className="w-full h-auto max-h-64 object-cover"
                        loading="lazy"
                    />
                </div>
            )}

            {/* Business Model Conversion / Status */}
            {idea.bm_id ? (
                <div className="mt-6 flex items-center justify-center gap-2 py-2.5 px-4 bg-purple-50 text-purple-700 text-sm font-medium rounded-lg border border-purple-100">
                    <CheckCircle2 size={16} className="text-purple-500" />
                    Linked to: {idea.bm_title || 'Business Model'}
                </div>
            ) : (
                <div className="mt-6 flex flex-col gap-2">
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if(onConvertFull) onConvertFull(idea);
                        }}
                        className="w-full py-2.5 px-4 bg-white border-2 border-purple-100 hover:border-purple-300 hover:bg-purple-50 text-purple-600 text-sm font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2 group-hover:border-purple-200"
                    >
                        <Briefcase size={16} /> Convert to Business Model
                    </button>
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if(onConvertDraft) onConvertDraft(idea);
                        }}
                        className="w-full py-2.5 px-4 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-600 hover:text-blue-600 text-sm font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
                    >
                        Поиск БМ Драфты <ArrowRight size={14} />
                    </button>
                </div>
            )}

            {isLink && (
                <div className="mt-3 relative z-10 w-full">
                    <button
                        onClick={() => {
                            const urlRegex = /(https?:\/\/[^\s]+)/g;
                            const urls = idea.text.match(urlRegex);
                            if (urls && urls[0]) {
                                window.open(urls[0], '_blank');
                            }
                        }}
                        className="w-full py-2.5 px-4 bg-blue-50 hover:bg-blue-100 text-blue-600 text-sm font-medium rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
                    >
                        Open Primary Link <ExternalLink size={14} />
                    </button>
                </div>
            )}
        </div>
    );
};

export default IdeaCard;
