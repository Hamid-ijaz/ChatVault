import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import './SearchBar.css';

export default function SearchBar({ onClose, onNavigate, currentIndex, totalResults }) {
    const { state, actions } = useChat();
    const [localQuery, setLocalQuery] = useState(state.searchQuery);
    const inputRef = useRef(null);
    const debounceRef = useRef(null);

    // Focus input on mount
    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    // Debounced search
    useEffect(() => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }

        debounceRef.current = setTimeout(() => {
            actions.setSearchQuery(localQuery);
        }, 300);

        return () => {
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, [localQuery, actions]);

    const handleClear = () => {
        setLocalQuery('');
        actions.setSearchQuery('');
        inputRef.current?.focus();
    };

    const handleClose = () => {
        setLocalQuery('');
        actions.setSearchQuery('');
        onClose();
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            handleClose();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (e.shiftKey) {
                onNavigate(-1); // Previous
            } else {
                onNavigate(1); // Next
            }
        }
    };

    return (
        <div className="search-bar">
            <div className="search-input-wrapper">
                <Search size={18} className="search-icon" />
                <input
                    ref={inputRef}
                    type="text"
                    className="search-input"
                    placeholder="Search messages..."
                    value={localQuery}
                    onChange={(e) => setLocalQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                {localQuery && (
                    <button className="clear-btn" onClick={handleClear}>
                        <X size={16} />
                    </button>
                )}
            </div>

            {localQuery && totalResults > 0 && (
                <div className="search-results-info">
                    <span className="results-count">
                        {currentIndex + 1} of {totalResults}
                    </span>
                    <div className="nav-buttons">
                        <button
                            className="nav-btn"
                            onClick={() => onNavigate(-1)}
                            title="Previous (Shift+Enter)"
                        >
                            <ChevronUp size={16} />
                        </button>
                        <button
                            className="nav-btn"
                            onClick={() => onNavigate(1)}
                            title="Next (Enter)"
                        >
                            <ChevronDown size={16} />
                        </button>
                    </div>
                </div>
            )}

            {localQuery && totalResults === 0 && (
                <div className="no-results">
                    No messages found
                </div>
            )}

            <button className="close-btn" onClick={handleClose}>
                <X size={20} />
            </button>
        </div>
    );
}
