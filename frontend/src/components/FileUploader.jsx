import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileJson, Image as ImageIcon, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

const FileUploader = ({ onUploadSuccess }) => {
    const [files, setFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string }

    const onDrop = useCallback((acceptedFiles) => {
        setStatus(null);
        setFiles(prev => [...prev, ...acceptedFiles]);
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/json': ['.json'],
            'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'],
            'video/*': ['.mp4', '.mov', '.avi']
        }
    });

    const removeFile = (e, index) => {
        e.stopPropagation();
        setFiles(files.filter((_, i) => i !== index));
    };

    const handleUpload = async () => {
        if (files.length === 0) return;
        
        // Ensure there is at least a json file
        const hasJson = files.some(f => f.name.endsWith('.json'));
        if (!hasJson) {
            setStatus({ type: 'error', message: 'Please include the result.json file from your Telegram export.' });
            return;
        }

        setUploading(true);
        setStatus(null);

        const formData = new FormData();
        files.forEach(file => {
            formData.append('files', file);
        });

        try {
            const response = await axios.post('http://localhost:4005/api/upload-history', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            setStatus({ 
                type: 'success', 
                message: `Upload successful! ${response.data.totalFound} messages are now processing in the background.` 
            });
            setFiles([]); // Clear queue
            if (onUploadSuccess) onUploadSuccess();
        } catch (err) {
            console.error(err);
            setStatus({ 
                type: 'error', 
                message: err.response?.data?.error || 'Failed to upload files. Please check the server.' 
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="glass rounded-2xl p-6 mb-8 border border-slate-200 bg-white/60">
            <h2 className="text-xl font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <UploadCloud className="text-blue-500" />
                Import History
            </h2>
            <p className="text-slate-500 text-sm mb-6">
                Drag and drop your Telegram exported `result.json` along with any `photos/` or `video/` directories here to bulk import historical data.
            </p>

            <div 
                {...getRootProps()} 
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
                    isDragActive ? 'border-blue-500 bg-blue-50/50' : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
                }`}
            >
                <input {...getInputProps()} />
                <UploadCloud size={48} className={`mx-auto mb-4 ${isDragActive ? 'text-blue-500' : 'text-slate-400'}`} />
                {
                    isDragActive ?
                        <p className="text-blue-600 font-medium">Drop the files here ...</p> :
                        <p className="text-slate-600">Drag & drop files here, or click to select files</p>
                }
                <p className="text-slate-400 text-xs mt-2">Supports .json, .jpg, .png, .mp4</p>
            </div>

            {files.length > 0 && (
                <div className="mt-6">
                    <h3 className="text-sm font-medium text-slate-700 mb-3">Selected Files ({files.length})</h3>
                    <div className="max-h-48 overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                        {files.map((file, idx) => (
                            <div key={idx} className="flex items-center justify-between bg-white border border-slate-200 shadow-sm rounded-lg p-2.5 text-sm">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    {file.name.endsWith('.json') ? 
                                        <FileJson size={16} className="text-blue-500 shrink-0" /> : 
                                        <ImageIcon size={16} className="text-pink-500 shrink-0" />
                                    }
                                    <span className="text-slate-700 truncate">{file.name}</span>
                                </div>
                                <button 
                                    onClick={(e) => removeFile(e, idx)}
                                    className="text-slate-400 hover:text-red-500 mx-2 shrink-0 transition-colors"
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="mt-4 flex justify-end">
                        <button
                            onClick={handleUpload}
                            disabled={uploading}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-blue-500/20"
                        >
                            {uploading ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    Uploading...
                                </>
                            ) : (
                                <>
                                    <UploadCloud size={18} />
                                    Start Import
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {status && (
                <div className={`mt-4 p-4 rounded-xl flex items-start gap-3 ${
                    status.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 
                    'bg-red-50 text-red-600 border border-red-200'
                }`}>
                    {status.type === 'success' ? <CheckCircle size={20} className="shrink-0 mt-0.5" /> : <AlertCircle size={20} className="shrink-0 mt-0.5" />}
                    <p className="text-sm font-medium leading-relaxed">{status.message}</p>
                </div>
            )}
        </div>
    );
};

export default FileUploader;
