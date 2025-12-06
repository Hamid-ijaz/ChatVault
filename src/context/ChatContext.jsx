import React, { createContext, useContext, useReducer, useCallback } from 'react';
import { saveChatSession, getChatSession, clearChatSession } from '../utils/indexedDB';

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
    isRestoring: true, // New state for initial load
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
    RESTORE_SESSION: 'RESTORE_SESSION',
    SET_IS_RESTORING: 'SET_IS_RESTORING',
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
                isRestoring: false, // Don't specific restore when resetting
            };

        case ActionTypes.RESTORE_SESSION:
            return {
                ...state,
                messages: action.payload.messages,
                participants: action.payload.participants,
                chatInfo: action.payload.chatInfo,
                currentView: 'chat',
                isLoading: false,
                isRestoring: false,
            };

        case ActionTypes.SET_IS_RESTORING:
            return { ...state, isRestoring: action.payload };

        default:
            return state;
    }
}

// Context
const ChatContext = createContext(null);

// Provider Component
export function ChatProvider({ children }) {
    const [state, dispatch] = useReducer(chatReducer, initialState);

    // Initialize theme and restore session
    React.useEffect(() => {
        const init = async () => {
            // Theme
            const savedTheme = localStorage.getItem('chatvault-theme') || 'light';
            dispatch({ type: ActionTypes.SET_THEME, payload: savedTheme });

            // Restore Session
            try {
                const session = await getChatSession();
                if (session && session.messages && session.messages.length > 0) {
                    dispatch({ type: ActionTypes.RESTORE_SESSION, payload: session });
                } else {
                    dispatch({ type: ActionTypes.SET_IS_RESTORING, payload: false });
                }
            } catch (err) {
                console.error('Failed to restore session:', err);
                dispatch({ type: ActionTypes.SET_IS_RESTORING, payload: false });
            }
        };
        init();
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
            // Save empty progress if failure
            dispatch({ type: ActionTypes.SET_LOADING, payload: false });
        }, []),

        // Helper to set everything at once and save to DB
        setChatSession: useCallback(async (data) => {
            try {
                await saveChatSession({
                    messages: data.messages,
                    participants: data.participants,
                    chatInfo: data.chatInfo
                });

                dispatch({ type: ActionTypes.SET_MESSAGES, payload: data.messages });
                dispatch({ type: ActionTypes.SET_PARTICIPANTS, payload: data.participants });
                dispatch({ type: ActionTypes.SET_CHAT_INFO, payload: data.chatInfo });
                dispatch({ type: ActionTypes.SET_VIEW, payload: 'chat' });
            } catch (err) {
                console.error('Failed to save session:', err);
                // Still update state even if save fails
                dispatch({ type: ActionTypes.SET_MESSAGES, payload: data.messages });
                dispatch({ type: ActionTypes.SET_PARTICIPANTS, payload: data.participants });
                dispatch({ type: ActionTypes.SET_CHAT_INFO, payload: data.chatInfo });
                dispatch({ type: ActionTypes.SET_VIEW, payload: 'chat' });
            }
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

        resetChat: useCallback(async () => {
            await clearChatSession();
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
