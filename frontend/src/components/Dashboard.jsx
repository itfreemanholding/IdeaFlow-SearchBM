import React, { useState, useEffect } from 'react';
import { BarChart3, Search, Layers, Loader2 } from 'lucide-react';
import IdeaCard from './IdeaCard';
import FileUploader from './FileUploader';
import ConfirmDeleteModal from './ui/ConfirmDeleteModal';
import ConvertBMModal from './ui/ConvertBMModal';
import PageLayout from './PageLayout';

const Dashboard = () => {
    const [ideas, setIdeas] = useState([]);
    const [stats, setStats] = useState({ total: 0, byCategory: {} });
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');
    const [deleteModalObj, setDeleteModalObj] = useState({ isOpen: false, id: null });
    const [convertingIdea, setConvertingIdea] = useState(null);

    const categories = ['All', 'Business Ideas', 'Links', 'Thoughts'];

    useEffect(() => {
        fetchData();
    }, [filter]);

    const fetchData = async () => {
        setLoading(true);
        try {
            // First fetch stats
            const statsRes = await fetch('http://localhost:4005/api/stats');
            if (statsRes.ok) {
                const statsData = await statsRes.json();
                setStats(statsData);
            }

            // Build query URL
            let url = 'http://localhost:4005/api/ideas';
            if (filter !== 'All') {
                url += `?category=${encodeURIComponent(filter)}`;
            }

            const ideasRes = await fetch(url);
            if (ideasRes.ok) {
                const ideasData = await ideasRes.json();
                setIdeas(ideasData);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };

    const confirmDelete = (id) => {
        setDeleteModalObj({ isOpen: true, id });
    };

    const handleDelete = async () => {
        const id = deleteModalObj.id;
        if (!id) return;

        try {
            const res = await fetch(`http://localhost:4005/api/ideas/${id}`, {
                method: 'DELETE',
            });
            if (res.ok) {
                // Remove from state or refetch
                fetchData();
            } else {
                console.error('Failed to delete idea');
            }
        } catch (error) {
            console.error('Error deleting idea:', error);
        }
    };

    const handleConvertToDraft = async (idea) => {
        try {
            // Optimistic UI update
            setIdeas(prev => prev.filter(i => i.id !== idea.id));
            
            const res = await fetch(`http://localhost:4005/api/ideas/${idea.id}/to-draft`, {
                method: 'PUT',
            });
            
            if (res.ok) {
                // Fetch fresh stats to update sidebar counters
                fetchData();
            } else {
                console.error('Failed to convert to draft');
                fetchData(); // Rollback on failure
            }
        } catch (error) {
            console.error('Error converting idea to draft:', error);
            fetchData(); // Rollback on failure
        }
    };

    const filteredIdeas = ideas.filter(idea =>
        idea.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        idea.author.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <PageLayout stats={stats} filter={filter} setFilter={setFilter}>

            {/* Main Content */}
            <main className="flex-1 flex flex-col h-full overflow-hidden z-10">
                {/* Header */}
                <header className="glass bg-white/50 border-b border-slate-200 p-6 flex items-center justify-between sticky top-0 z-20">
                    <div className="flex items-center gap-3">
                        <Layers className="text-slate-400" size={24} />
                        <h2 className="text-xl font-semibold text-slate-900">
                            {filter === 'All' ? 'All Items' : filter}
                        </h2>
                    </div>

                    <div className="relative w-80">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="text-slate-400" size={18} />
                        </div>
                        <input
                            type="text"
                            placeholder="Search ideas, authors..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 shadow-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-all"
                        />
                    </div>
                </header>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    {/* Add Uploader Here */}
                    <FileUploader onUploadSuccess={fetchData} />

                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                            <Loader2 className="animate-spin text-blue-500" size={40} />
                            <p>Loading your ideas...</p>
                        </div>
                    ) : filteredIdeas.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
                            {filteredIdeas.map((idea) => (
                                <IdeaCard 
                                    key={idea.id} 
                                    idea={idea} 
                                    onDelete={confirmDelete} 
                                    onConvertFull={setConvertingIdea} 
                                    onConvertDraft={handleConvertToDraft} 
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
                            <BarChart3 className="text-slate-300 mb-2" size={60} strokeWidth={1} />
                            <p className="text-lg font-medium text-slate-600">No ideas found</p>
                            <p className="text-sm text-slate-500">Try adjusting your filters or search term</p>
                        </div>
                    )}
                </div>
            </main>

            <ConfirmDeleteModal 
                isOpen={deleteModalObj.isOpen}
                onClose={() => setDeleteModalObj({ isOpen: false, id: null })}
                onConfirm={handleDelete}
            />

            <ConvertBMModal
                isOpen={!!convertingIdea}
                onClose={() => setConvertingIdea(null)}
                onSuccess={fetchData}
                idea={convertingIdea}
            />

            <style dangerouslySetInnerHTML={{
                __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(148, 163, 184, 0.4); /* slate-400 with opacity */
          border-radius: 20px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(148, 163, 184, 0.6);
        }
      `}} />
        </PageLayout>
    );
};

export default Dashboard;
