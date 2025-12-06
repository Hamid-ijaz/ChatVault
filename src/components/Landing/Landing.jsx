import React, { useState, useCallback, useRef } from 'react';
import { Upload, FileText, Sparkles, Shield, Search, BarChart3, Download, Moon, Sun } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import './Landing.css';

export default function Landing() {
    const { state, actions } = useChat();
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);
    const workerRef = useRef(null);

    // Initialize web worker
    const getWorker = useCallback(() => {
        if (!workerRef.current) {
            workerRef.current = new Worker(
                new URL('../../workers/parser.worker.js', import.meta.url),
                { type: 'module' }
            );

            workerRef.current.onmessage = (e) => {
                const { type, percent, messages, participants, chatInfo, message } = e.data;

                if (type === 'progress') {
                    actions.setProgress(percent);
                } else if (type === 'complete') {
                    // Show rendering state before saving (which might take a moment for large files)
                    actions.setProgress(100);

                    // Use timeout to allow UI to update with "Rendering..."
                    setTimeout(() => {
                        actions.setChatSession({
                            messages,
                            participants,
                            chatInfo
                        });
                        actions.setLoading(false);
                    }, 100);
                } else if (type === 'error') {
                    actions.setError(message);
                }
            };
        }
        return workerRef.current;
    }, [actions]);

    // Handle file processing
    const processFile = useCallback(async (file) => {
        if (!file) return;

        if (!file.name.endsWith('.txt')) {
            actions.setError('Please upload a .txt file exported from WhatsApp');
            return;
        }

        actions.setLoading(true);
        actions.setProgress(0);
        actions.setError(null);

        try {
            const content = await file.text();
            const worker = getWorker();
            worker.postMessage({ type: 'parse', content });
        } catch (error) {
            actions.setError('Failed to read the file. Please try again.');
            actions.setLoading(false);
        }
    }, [actions, getWorker]);

    // Drag and drop handlers
    const handleDragEnter = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processFile(files[0]);
        }
    }, [processFile]);

    // File input handler
    const handleFileSelect = useCallback((e) => {
        const file = e.target.files?.[0];
        if (file) {
            processFile(file);
        }
    }, [processFile]);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const features = [
        { icon: Search, title: 'Smart Search', desc: 'Find any message instantly' },
        { icon: BarChart3, title: 'Analytics', desc: 'Visualize chat statistics' },
        { icon: Download, title: 'Export', desc: 'Save as PDF or image' },
        { icon: Shield, title: 'Private', desc: '100% client-side processing' },
    ];

    return (
        <div className="landing">
            {/* Background Effects */}
            <div className="landing-bg">
                <div className="bg-gradient"></div>
                <div className="bg-pattern"></div>
                <div className="bg-glow bg-glow-1"></div>
                <div className="bg-glow bg-glow-2"></div>
            </div>

            {/* Theme Toggle */}
            <button
                className="theme-toggle"
                onClick={actions.toggleTheme}
                aria-label="Toggle theme"
            >
                {state.theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>

            {/* Main Content */}
            <div className="landing-content">
                {/* Hero Section */}
                <header className="landing-hero animate-fadeInUp">
                    <div className="logo">
                        <div className="logo-icon">
                            <Sparkles size={32} />
                        </div>
                        <h1 className="logo-text">ChatVault</h1>
                    </div>
                    <p className="tagline">Unlock Your Conversation Memories</p>
                </header>

                {/* Upload Zone */}
                <div
                    className={`upload-zone ${isDragging ? 'dragging' : ''} ${state.isLoading ? 'loading' : ''} animate-fadeInUp stagger-2`}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={state.isLoading ? undefined : handleUploadClick}
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        accept=".txt"
                        onChange={handleFileSelect}
                        style={{ display: 'none' }}
                    />

                    {state.isLoading ? (
                        <div className="upload-loading">
                            <div className="loading-spinner"></div>
                            <p className="loading-text">
                                {state.parseProgress === 100 ? 'Rendering chat...' : 'Processing your chat...'}
                            </p>
                            <div className="progress-bar">
                                <div
                                    className="progress-fill"
                                    style={{ width: `${state.parseProgress}%` }}
                                ></div>
                            </div>
                            <span className="progress-text">{state.parseProgress}%</span>
                        </div>
                    ) : (
                        <>
                            <div className="upload-icon">
                                {isDragging ? <FileText size={48} /> : <Upload size={48} />}
                            </div>
                            <h2 className="upload-title">
                                {isDragging ? 'Drop your file here' : 'Drop your WhatsApp export'}
                            </h2>
                            <p className="upload-subtitle">or click to browse</p>
                            <span className="upload-hint">Supports .txt files from WhatsApp</span>
                        </>
                    )}

                    {state.error && (
                        <div className="upload-error">
                            <p>{state.error}</p>
                        </div>
                    )}
                </div>

                {/* Features */}
                <div className="features animate-fadeInUp stagger-3">
                    {features.map((feature, index) => (
                        <div key={index} className="feature-card">
                            <feature.icon size={24} className="feature-icon" />
                            <h3>{feature.title}</h3>
                            <p>{feature.desc}</p>
                        </div>
                    ))}
                </div>

                {/* How to Export */}
                <div className="how-to animate-fadeInUp stagger-4">
                    <h3>How to export WhatsApp chat:</h3>
                    <ol>
                        <li>Open the WhatsApp chat you want to export</li>
                        <li>Tap the three dots menu → More → Export chat</li>
                        <li>Choose "Without media" for faster processing</li>
                        <li>Upload the .txt file here</li>
                    </ol>
                </div>

                {/* Footer */}
                <footer className="landing-footer animate-fadeInUp stagger-5">
                    <p>
                        <Shield size={14} /> Your data never leaves your browser
                    </p>
                </footer>
            </div>
        </div>
    );
}
