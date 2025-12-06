import React, { useCallback, useRef, useEffect, useState, useMemo, Suspense, useLayoutEffect } from 'react';
import {
    ArrowLeft, Search, BarChart3, Moon, Sun, Download,
    Users, Calendar, MessageCircle, X, ChevronRight
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import ChatBubble from '../ChatBubble/ChatBubble';
import SearchBar from '../Search/SearchBar';
import './ChatView.css';

// Lazy load Components to prevent startup crashes
const Analytics = React.lazy(() => import('../Analytics/ChatAnalytics'));
const ExportModal = React.lazy(() => import('../Export/ExportModal'));


export default function ChatView() {
    const { state, actions } = useChat();
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const [showSearch, setShowSearch] = useState(false);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [showExport, setShowExport] = useState(false);
    const [showSidebar, setShowSidebar] = useState(true);
    const [currentSearchIndex, setCurrentSearchIndex] = useState(0);

    // Pagination for large chats - Windowed Infinite Scroll
    const [messagesPerPage] = useState(50);
    const [currentPage, setCurrentPage] = useState(1);
    const [startPage, setStartPage] = useState(0); // For windowing from the top

    // Observers
    const bottomObserverTarget = useRef(null);
    const topObserverTarget = useRef(null);

    // Scroll Preservation Refs
    const scrollState = useRef({ height: 0, top: 0 });

    // Jump to Date State
    const [jumpDate, setJumpDate] = useState('');

    // Capture scroll before update if we are loading previous messages
    useLayoutEffect(() => {
        if (messagesContainerRef.current) {
            scrollState.current = {
                height: messagesContainerRef.current.scrollHeight,
                top: messagesContainerRef.current.scrollTop
            };
        }
    }, [startPage]); // Trigger BEFORE new items render? No, this runs after.

    // Wait, useLayoutEffect runs after render but before paint.
    // If I want to preserve scroll, I need to know the OLD height.
    // So I need to capture it BEFORE the state change triggers a render? 
    // Actually, `startPage` changes -> Render -> useLayoutEffect.
    // So I need to capture it *before* `setStartPage` is called?

    // Modified approach: Capture scroll in the `loadPreviousMessages` function?
    // No, state updates are async.

    // Standard Pattern:
    // 1. Capture previous scrollHeight in a snapshot (using a ref that updates before render? or useEffect with prev value?)
    //    Actually, useLayoutEffect with a ref that stored the *previous* scrollHeight.
    const prevScrollHeightRef = useRef(0);
    const isPrependingRef = useRef(false);

    // Filter messages based on active filters (but NOT search query, to keep context)
    const filteredMessages = useMemo(() => {
        let messages = state.messages;

        // Filter by participants
        if (state.activeFilters.participants.length > 0) {
            messages = messages.filter(m =>
                m.isSystem || state.activeFilters.participants.includes(m.sender)
            );
        }

        // Filter by date range
        if (state.activeFilters.dateRange.start || state.activeFilters.dateRange.end) {
            messages = messages.filter(m => {
                if (!m.timestamp) return true;
                const msgDate = new Date(m.timestamp);
                if (state.activeFilters.dateRange.start && msgDate < new Date(state.activeFilters.dateRange.start)) {
                    return false;
                }
                if (state.activeFilters.dateRange.end && msgDate > new Date(state.activeFilters.dateRange.end)) {
                    return false;
                }
                return true;
            });
        }

        // NOTE: We do NOT filter by search query here anymore, to preserve context.
        return messages;
    }, [state.messages, state.activeFilters]);

    // Group messages by date
    const messagesWithDateSeparators = useMemo(() => {
        const result = [];
        let currentDate = null;

        for (const message of filteredMessages) {
            if (message.timestamp) {
                const messageDate = new Date(message.timestamp).toDateString();
                if (messageDate !== currentDate) {
                    currentDate = messageDate;
                    result.push({
                        id: `date-${currentDate}`,
                        type: 'date-separator',
                        date: message.timestamp,
                    });
                }
            }
            result.push({ ...message, type: 'message' });
        }

        return result;
    }, [filteredMessages]);

    // Calculate search matches (only indices/IDs) for navigation
    const searchMatches = useMemo(() => {
        if (!state.searchQuery || !state.searchQuery.trim()) return [];
        const query = state.searchQuery.toLowerCase();

        return messagesWithDateSeparators
            .map((m, index) => ({ m, index, id: m.id }))
            .filter(({ m }) => m.type === 'message' && (
                (m.content && m.content.toLowerCase().includes(query)) ||
                (m.sender && m.sender.toLowerCase().includes(query))
            ));
    }, [messagesWithDateSeparators, state.searchQuery]);

    // Paginate messages for performance (Windowed)
    const paginatedMessages = useMemo(() => {
        const startIndex = startPage * messagesPerPage;
        const endIndex = currentPage * messagesPerPage;
        return messagesWithDateSeparators.slice(startIndex, endIndex);
    }, [messagesWithDateSeparators, startPage, currentPage, messagesPerPage]);

    const hasMoreMessages = (currentPage * messagesPerPage) < messagesWithDateSeparators.length;
    const hasPreviousMessages = startPage > 0;

    // Bottom Observer (Load Newer)
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasMoreMessages) {
                    setCurrentPage(prev => prev + 1);
                }
            },
            { threshold: 0.1 }
        );

        if (bottomObserverTarget.current) {
            observer.observe(bottomObserverTarget.current);
        }

        return () => {
            if (bottomObserverTarget.current) observer.disconnect(); // Use disconnect for cleaner cleanup
        };
    }, [hasMoreMessages]);

    // Top Observer (Load Older)
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasPreviousMessages) {
                    // Capture scroll height BEFORE updating state
                    if (messagesContainerRef.current) {
                        prevScrollHeightRef.current = messagesContainerRef.current.scrollHeight;
                        isPrependingRef.current = true;
                    }
                    setStartPage(prev => Math.max(0, prev - 1));
                }
            },
            { threshold: 0.1 }
        );

        if (topObserverTarget.current) {
            observer.observe(topObserverTarget.current);
        }

        return () => {
            if (topObserverTarget.current) observer.disconnect();
        };
    }, [hasPreviousMessages]);

    // Restore Scroll Position after Prepending
    useLayoutEffect(() => {
        if (isPrependingRef.current && messagesContainerRef.current) {
            const newHeight = messagesContainerRef.current.scrollHeight;
            const diff = newHeight - prevScrollHeightRef.current;

            if (diff > 0) {
                messagesContainerRef.current.scrollTop += diff;
            }
            isPrependingRef.current = false;
        }
    }, [paginatedMessages]); // Trigger when messages update


    // Handle back to landing
    const handleBack = () => {
        actions.resetChat();
        actions.setView('landing');
    };

    // Toggle participant filter
    const toggleParticipantFilter = (participant) => {
        const current = state.activeFilters.participants;
        const updated = current.includes(participant)
            ? current.filter(p => p !== participant)
            : [...current, participant];
        actions.setFilters({ participants: updated });
    };

    // Clear all filters
    const clearFilters = () => {
        actions.setFilters({ participants: [], dateRange: { start: null, end: null } });
        actions.setSearchQuery('');
    };

    // Jump to search result
    const jumpToSearchResult = (direction) => {
        if (searchMatches.length === 0) return;

        let newIndex = currentSearchIndex + direction;
        if (newIndex < 0) newIndex = searchMatches.length - 1;
        if (newIndex >= searchMatches.length) newIndex = 0;

        setCurrentSearchIndex(newIndex);

        const match = searchMatches[newIndex];
        const absoluteIndex = match.index; // Index in messagesWithDateSeparators

        // Calculate required page window
        const targetPage = Math.floor(absoluteIndex / messagesPerPage) + 1;

        // Window size: 1 page back, target page, 1 page forward (approx)
        let newStartPage = Math.max(0, targetPage - 1);

        let newEndPage = targetPage + 1;

        if (newStartPage >= newEndPage) newStartPage = Math.max(0, newEndPage - 1);

        setStartPage(newStartPage);
        setCurrentPage(newEndPage);

        // Scroll to the element after a brief delay
        setTimeout(() => {
            const element = document.getElementById(`msg-${match.id}`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                element.classList.add('pulse-highlight');
                setTimeout(() => element.classList.remove('pulse-highlight'), 2000);
            }
        }, 100);
    };

    // Handle Jump to Date
    const handleJumpToDate = () => {
        if (!jumpDate) return;
        const targetDate = new Date(jumpDate);

        // Find first message after or on this date
        const index = messagesWithDateSeparators.findIndex(m => {
            if (!m.date && !m.timestamp) return false;
            const msgDate = new Date(m.date || m.timestamp);
            return msgDate >= targetDate;
        });

        if (index !== -1) {
            // Windowing Logic
            const targetPage = Math.floor(index / messagesPerPage) + 1;
            let newStartPage = Math.max(0, targetPage - 1);
            let newEndPage = targetPage + 1;

            setStartPage(newStartPage);
            setCurrentPage(newEndPage);

            setTimeout(() => {
                const target = messagesWithDateSeparators[index];
                const elementId = target.type === 'message' ? `msg-${target.id}` : null;

                let el = null;
                if (elementId) {
                    el = document.getElementById(elementId);
                } else {
                    const nextMsg = messagesWithDateSeparators[index + 1];
                    if (nextMsg && nextMsg.type === 'message') {
                        el = document.getElementById(`msg-${nextMsg.id}`);
                    }
                }

                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    el.classList.add('pulse-highlight');
                    setTimeout(() => el.classList.remove('pulse-highlight'), 2000);
                }
            }, 100);
        }
    };

    const loadPreviousMessages = () => {
        if (messagesContainerRef.current) {
            prevScrollHeightRef.current = messagesContainerRef.current.scrollHeight;
            isPrependingRef.current = true;
        }
        setStartPage(prev => Math.max(0, prev - 1));
    };

    // Format date
    const formatDate = (date) => {
        if (!date) return '';
        const d = new Date(date);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (d.toDateString() === today.toDateString()) {
            return 'Today';
        } else if (d.toDateString() === yesterday.toDateString()) {
            return 'Yesterday';
        } else {
            return d.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
    };

    const hasActiveFilters = state.activeFilters.participants.length > 0 ||
        state.searchQuery.trim() !== '' ||
        state.activeFilters.dateRange.start ||
        state.activeFilters.dateRange.end;

    return (
        <div className="chat-view">
            {/* Header */}
            <header className="chat-header">
                <button className="header-btn back-btn" onClick={handleBack}>
                    <ArrowLeft size={20} />
                </button>

                <div className="chat-info">
                    <h1 className="chat-title">
                        {state.chatInfo.title || 'Chat History'}
                    </h1>
                    <span className="chat-subtitle">
                        {state.chatInfo.totalMessages.toLocaleString()} messages
                        {state.participants.length > 0 && ` · ${state.participants.length} participants`}
                    </span>
                </div>

                <div className="header-actions">
                    <button
                        className={`header-btn ${showSearch ? 'active' : ''}`}
                        onClick={() => setShowSearch(!showSearch)}
                        title="Search"
                    >
                        <Search size={20} />
                    </button>
                    <button
                        className="header-btn"
                        onClick={() => setShowAnalytics(true)}
                        title="Analytics"
                    >
                        <BarChart3 size={20} />
                    </button>
                    <button
                        className="header-btn"
                        onClick={() => setShowExport(true)}
                        title="Export Chat"
                    >
                        <Download size={20} />
                    </button>
                    <button
                        className="header-btn"
                        onClick={actions.toggleTheme}
                        title="Toggle theme"
                    >
                        {state.theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                    </button>
                    <button
                        className={`header-btn ${showSidebar ? 'active' : ''}`}
                        onClick={() => setShowSidebar(!showSidebar)}
                        title="Toggle sidebar"
                    >
                        <Users size={20} />
                    </button>
                </div>
            </header>

            {/* Search Bar */}
            {showSearch && (
                <SearchBar
                    onClose={() => setShowSearch(false)}
                    onNavigate={jumpToSearchResult}
                    currentIndex={currentSearchIndex}
                    totalResults={searchMatches.length}
                />
            )}

            {/* Active Filters Bar */}
            {hasActiveFilters && (
                <div className="active-filters-bar">
                    <span className="filter-label">Filters:</span>
                    {state.activeFilters.participants.map(p => (
                        <button
                            key={p}
                            className="filter-tag"
                            onClick={() => toggleParticipantFilter(p)}
                        >
                            {p} <X size={12} />
                        </button>
                    ))}
                    {state.searchQuery && (
                        <span className="filter-tag search-tag">
                            "{state.searchQuery}"
                        </span>
                    )}
                    <button className="clear-filters" onClick={clearFilters}>
                        Clear all
                    </button>
                    <span className="filter-count">
                        {filteredMessages.length} of {state.messages.length} messages
                    </span>
                </div>
            )}

            {/* Main Content */}
            <div className="chat-content">
                {/* Chat Messages */}
                <div className="chat-messages" ref={messagesContainerRef}>
                    <div className="message-list">

                        {/* Top Sentinel for Infinite Scroll Up */}
                        <div ref={topObserverTarget} style={{ height: '20px', margin: '10px 0' }}>
                            {hasPreviousMessages && (
                                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                    Loading older messages...
                                </div>
                            )}
                        </div>

                        {paginatedMessages.map((item, index) => {
                            if (item.type === 'date-separator') {
                                return (
                                    <div key={item.id} className="date-separator-wrapper">
                                        <div className="date-separator">
                                            <span>{formatDate(item.date)}</span>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div key={item.id} id={`msg-${item.id}`}>
                                    <ChatBubble
                                        message={item}
                                        searchQuery={state.searchQuery}
                                        isOutgoing={state.participants.length > 0 && item.sender !== state.participants[0].name}
                                    />
                                </div>
                            );
                        })}
                        {/* Sentinel for Infinite Scroll Down */}
                        <div ref={bottomObserverTarget} style={{ height: '20px', margin: '10px 0' }}>
                            {hasMoreMessages && (
                                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                    Loading more messages...
                                </div>
                            )}
                        </div>
                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Sidebar */}
                {
                    showSidebar && (
                        <aside className="chat-sidebar">

                            {/* Jump to Date Section */}
                            <div className="sidebar-section">
                                <h3 className="sidebar-title">
                                    <Calendar size={16} /> Jump to Date
                                </h3>
                                <div className="date-filter jump-to-date">
                                    <input
                                        type="date"
                                        value={jumpDate}
                                        onChange={(e) => setJumpDate(e.target.value)}
                                        style={{ marginBottom: '8px' }}
                                    />
                                    <button
                                        onClick={handleJumpToDate}
                                        className="btn-primary"
                                        style={{ width: '100%', padding: '8px', borderRadius: '6px', cursor: 'pointer', border: 'none', background: 'var(--primary-500)', color: 'white' }}
                                    >
                                        Go to Date
                                    </button>
                                </div>
                            </div>

                            <div className="sidebar-section">
                                <h3 className="sidebar-title">
                                    <Users size={16} /> Participants
                                </h3>
                                <div className="participant-list">
                                    {state.participants.map((participant) => (
                                        <button
                                            key={participant.name}
                                            className={`participant-item ${state.activeFilters.participants.includes(participant.name) ? 'active' : ''
                                                }`}
                                            onClick={() => toggleParticipantFilter(participant.name)}
                                        >
                                            <div
                                                className="participant-avatar"
                                                style={{ backgroundColor: participant.color }}
                                            >
                                                {participant.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div className="participant-info">
                                                <span className="participant-name">{participant.name}</span>
                                                <span className="participant-count">
                                                    {participant.messageCount.toLocaleString()} messages
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="sidebar-section">
                                <h3 className="sidebar-title">
                                    <Calendar size={16} /> Filter Date Range
                                </h3>
                                <div className="date-filter">
                                    <input
                                        type="date"
                                        placeholder="Start date"
                                        value={state.activeFilters.dateRange.start || ''}
                                        onChange={(e) => actions.setFilters({
                                            dateRange: { ...state.activeFilters.dateRange, start: e.target.value }
                                        })}
                                    />
                                    <span>to</span>
                                    <input
                                        type="date"
                                        placeholder="End date"
                                        value={state.activeFilters.dateRange.end || ''}
                                        onChange={(e) => actions.setFilters({
                                            dateRange: { ...state.activeFilters.dateRange, end: e.target.value }
                                        })}
                                    />
                                </div>
                            </div>

                            <div className="sidebar-section">
                                <h3 className="sidebar-title">
                                    <MessageCircle size={16} /> Quick Stats
                                </h3>
                                <div className="quick-stats">
                                    <div className="stat-item">
                                        <span className="stat-value">{state.chatInfo.totalMessages.toLocaleString()}</span>
                                        <span className="stat-label">Total Messages</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-value">{state.participants.length}</span>
                                        <span className="stat-label">Participants</span>
                                    </div>
                                    {state.chatInfo.startDate && (
                                        <div className="stat-item">
                                            <span className="stat-value">
                                                {new Date(state.chatInfo.startDate).toLocaleDateString()}
                                            </span>
                                            <span className="stat-label">First Message</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </aside>
                    )
                }
            </div>

            {/* Analytics Modal */}
            {showAnalytics && (
                <Suspense fallback={<div className="modal-backdrop"><div className="loading-spinner"></div></div>}>
                    <Analytics onClose={() => setShowAnalytics(false)} />
                </Suspense>
            )}

            {/* Export Modal */}
            {showExport && (
                <Suspense fallback={<div className="modal-backdrop"><div className="loading-spinner"></div></div>}>
                    <ExportModal onClose={() => setShowExport(false)} />
                </Suspense>
            )}
        </div>
    );
}
