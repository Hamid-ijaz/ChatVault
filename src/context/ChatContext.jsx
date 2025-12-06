import React, { createContext, useContext, useReducer, useCallback } from 'react';

// Initial State
const initialState = {
    // Chat Data
    messages: [],
    participants: [],
    chatInfo: {
        title: '',
        startDate: null,
        endDate: null,
        totalMessages: 0,
    },

    // UI State
    isLoading: false,
    parseProgress: 0,
    error: null,

    // View State
    currentView: 'landing', // 'landing' | 'chat' | 'analytics'
    theme: 'light',

    // Search & Filter
    searchQuery: '',
    searchResults: [],
    activeFilters: {
        participants: [],
        dateRange: { start: null, end: null },
    },

    // Settings
    settings: {
        bubbleStyle: 'whatsapp', // 'whatsapp' | 'messenger' | 'modern'
        fontSize: 'medium', // 'small' | 'medium' | 'large'
        showTimestamps: true,
        compactMode: false,
    },
};

// Action Types
const ActionTypes = {
    SET_LOADING: 'SET_LOADING',
    SET_PROGRESS: 'SET_PROGRESS',
    SET_ERROR: 'SET_ERROR',
    SET_MESSAGES: 'SET_MESSAGES',
    SET_PARTICIPANTS: 'SET_PARTICIPANTS',
    SET_CHAT_INFO: 'SET_CHAT_INFO',
    SET_VIEW: 'SET_VIEW',
    SET_THEME: 'SET_THEME',
    SET_SEARCH_QUERY: 'SET_SEARCH_QUERY',
    SET_SEARCH_RESULTS: 'SET_SEARCH_RESULTS',
    SET_FILTERS: 'SET_FILTERS',
    UPDATE_SETTINGS: 'UPDATE_SETTINGS',
    RESET_CHAT: 'RESET_CHAT',
};

// Reducer
function chatReducer(state, action) {
    switch (action.type) {
        case ActionTypes.SET_LOADING:
            return { ...state, isLoading: action.payload };

        case ActionTypes.SET_PROGRESS:
            return { ...state, parseProgress: action.payload };

        case ActionTypes.SET_ERROR:
            return { ...state, error: action.payload, isLoading: false };

        case ActionTypes.SET_MESSAGES:
            return { ...state, messages: action.payload };

        case ActionTypes.SET_PARTICIPANTS:
            return { ...state, participants: action.payload };

        case ActionTypes.SET_CHAT_INFO:
            return { ...state, chatInfo: { ...state.chatInfo, ...action.payload } };

        case ActionTypes.SET_VIEW:
            return { ...state, currentView: action.payload };

        case ActionTypes.SET_THEME:
            document.documentElement.setAttribute('data-theme', action.payload);
            localStorage.setItem('chatvault-theme', action.payload);
            return { ...state, theme: action.payload };

        case ActionTypes.SET_SEARCH_QUERY:
            return { ...state, searchQuery: action.payload };

        case ActionTypes.SET_SEARCH_RESULTS:
            return { ...state, searchResults: action.payload };

        case ActionTypes.SET_FILTERS:
            return { ...state, activeFilters: { ...state.activeFilters, ...action.payload } };

        case ActionTypes.UPDATE_SETTINGS:
            return { ...state, settings: { ...state.settings, ...action.payload } };

        case ActionTypes.RESET_CHAT:
            return {
                ...initialState,
                theme: state.theme,
                settings: state.settings,
            };

        default:
            return state;
    }
}

// Context
const ChatContext = createContext(null);

// Provider Component
export function ChatProvider({ children }) {
    const [state, dispatch] = useReducer(chatReducer, initialState);

    // Initialize theme from localStorage
    React.useEffect(() => {
        const savedTheme = localStorage.getItem('chatvault-theme') || 'light';
        dispatch({ type: ActionTypes.SET_THEME, payload: savedTheme });
    }, []);

    // Action Creators
    const actions = {
        setLoading: useCallback((loading) => {
            dispatch({ type: ActionTypes.SET_LOADING, payload: loading });
        }, []),

        setProgress: useCallback((progress) => {
            dispatch({ type: ActionTypes.SET_PROGRESS, payload: progress });
        }, []),

        setError: useCallback((error) => {
            dispatch({ type: ActionTypes.SET_ERROR, payload: error });
        }, []),

        setMessages: useCallback((messages) => {
            dispatch({ type: ActionTypes.SET_MESSAGES, payload: messages });
        }, []),

        setParticipants: useCallback((participants) => {
            dispatch({ type: ActionTypes.SET_PARTICIPANTS, payload: participants });
        }, []),

        setChatInfo: useCallback((info) => {
            dispatch({ type: ActionTypes.SET_CHAT_INFO, payload: info });
        }, []),

        setView: useCallback((view) => {
            dispatch({ type: ActionTypes.SET_VIEW, payload: view });
        }, []),

        toggleTheme: useCallback(() => {
            const newTheme = state.theme === 'light' ? 'dark' : 'light';
            dispatch({ type: ActionTypes.SET_THEME, payload: newTheme });
        }, [state.theme]),

        setSearchQuery: useCallback((query) => {
            dispatch({ type: ActionTypes.SET_SEARCH_QUERY, payload: query });
        }, []),

        setSearchResults: useCallback((results) => {
            dispatch({ type: ActionTypes.SET_SEARCH_RESULTS, payload: results });
        }, []),

        setFilters: useCallback((filters) => {
            dispatch({ type: ActionTypes.SET_FILTERS, payload: filters });
        }, []),

        updateSettings: useCallback((settings) => {
            dispatch({ type: ActionTypes.UPDATE_SETTINGS, payload: settings });
        }, []),

        resetChat: useCallback(() => {
            dispatch({ type: ActionTypes.RESET_CHAT });
        }, []),
    };

    return (
        <ChatContext.Provider value={{ state, actions }}>
            {children}
        </ChatContext.Provider>
    );
}

// Custom Hook
export function useChat() {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
}

export default ChatContext;
