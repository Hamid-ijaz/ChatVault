import React, { useCallback, useRef, useEffect, useState, useMemo } from 'react';
import {
    ArrowLeft, Search, BarChart3, Moon, Sun,
    Users, Calendar, MessageCircle, X
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import ChatBubble from '../ChatBubble/ChatBubble';
// import SearchBar from '../Search/SearchBar';
// import Analytics from '../Analytics/Analytics';
import './ChatView.css';

export default function ChatView() {
    const { state, actions } = useChat();
    const messagesEndRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const [showSearch, setShowSearch] = useState(false);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [showSidebar, setShowSidebar] = useState(true);
    const [currentSearchIndex, setCurrentSearchIndex] = useState(0);

    // Pagination for large chats - Progressive Infinite Scroll
    const [messagesPerPage] = useState(50); // Reduced batch size for smoother loading
    const [currentPage, setCurrentPage] = useState(1);
    const observerTarget = useRef(null);

    // Filter messages based on active filters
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

        // Search filter
        if (state.searchQuery.trim()) {
            const query = state.searchQuery.toLowerCase();
            messages = messages.filter(m =>
                m.content.toLowerCase().includes(query) ||
                m.sender.toLowerCase().includes(query)
            );
        }

        return messages;
    }, [state.messages, state.activeFilters, state.searchQuery]);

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

    // Paginate messages for performance
    const paginatedMessages = useMemo(() => {
        const endIndex = currentPage * messagesPerPage;
        return messagesWithDateSeparators.slice(0, endIndex);
    }, [messagesWithDateSeparators, currentPage, messagesPerPage]);

    const hasMoreMessages = paginatedMessages.length < messagesWithDateSeparators.length;
    const totalMessages = messagesWithDateSeparators.length;

    // Intersection Observer for Infinite Scroll
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasMoreMessages) {
                    setCurrentPage(prev => prev + 1);
                }
            },
            { threshold: 1.0 }
        );

        if (observerTarget.current) {
            observer.observe(observerTarget.current);
        }

        return () => {
            if (observerTarget.current) {
                observer.unobserve(observerTarget.current);
            }
        };
    }, [hasMoreMessages]);

    // Scroll to bottom on initial load only (if filtered messages change drastically)
    // For infinite scroll, we usually want to start at top, so disabling auto-scroll to bottom.
    // useEffect(() => {
    //     if (messagesEndRef.current) {
    //         messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
    //     }
    // }, []);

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
        const searchResults = messagesWithDateSeparators.filter(
            (m) => m.type === 'message' &&
                m.content.toLowerCase().includes(state.searchQuery.toLowerCase())
        );

        if (searchResults.length === 0) return;

        let newIndex = currentSearchIndex + direction;
        if (newIndex < 0) newIndex = searchResults.length - 1;
        if (newIndex >= searchResults.length) newIndex = 0;

        setCurrentSearchIndex(newIndex);

        // Scroll to the element
        const targetMessage = searchResults[newIndex];
        const element = document.getElementById(`msg-${targetMessage.id}`);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    };

    // Format date for display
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
            {/* {showSearch && (
                <SearchBar
                    onClose={() => setShowSearch(false)}
                    onNavigate={jumpToSearchResult}
                    currentIndex={currentSearchIndex}
                    totalResults={filteredMessages.filter(m =>
                        m.content?.toLowerCase().includes(state.searchQuery.toLowerCase())
                    ).length}
                />
            )} */}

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
                        {/* Sentinel for Infinite Scroll */}
                        <div ref={observerTarget} style={{ height: '20px', margin: '10px 0' }}>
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
                                    <Calendar size={16} /> Date Range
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
            {/* {showAnalytics && (
                <Analytics onClose={() => setShowAnalytics(false)} />
            )} */}
        </div>
    );
}
