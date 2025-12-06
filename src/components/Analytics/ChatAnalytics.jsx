import React, { useMemo } from 'react';
import { X, MessageCircle, Users, Calendar, Clock, Smile, TrendingUp, Award, Hash } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { useChat } from '../../context/ChatContext';
import './Analytics.css';

// Calculate comprehensive analytics
function calculateAnalytics(messages, participants) {
    const analytics = {
        // Basic stats
        totalMessages: messages.length,
        totalWords: 0,
        totalCharacters: 0,
        averageWordsPerMessage: 0,

        // Participant breakdown
        participantStats: {},

        // Time analysis
        hourlyActivity: Array(24).fill(0),
        dailyActivity: {}, // Date string -> count
        weekdayActivity: Array(7).fill(0), // 0 = Sunday

        // Emoji analysis
        emojiStats: {},
        topEmojis: [],

        // Word analysis
        wordFrequency: {},
        topWords: [],

        // Other
        longestMessage: null,
        mostActiveDay: null,

        // Conversation patterns
        conversationStarters: {},
        mediaCount: 0,
    };

    // Initialize participant stats
    participants.forEach(p => {
        analytics.participantStats[p.name] = {
            messages: 0,
            words: 0,
            characters: 0,
            emojis: 0,
            media: 0,
            avgLength: 0,
        };
        analytics.conversationStarters[p.name] = 0;
    });

    // Emoji regex
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]/gu;

    // Common words to exclude
    const stopWords = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare', 'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or', 'because', 'until', 'while', 'this', 'that', 'these', 'those', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'you', 'your', 'yours', 'he', 'him', 'his', 'she', 'her', 'hers', 'it', 'its', 'they', 'them', 'their', 'what', 'which', 'who', 'whom', 'ap', 'ha', 'ni', 'ma', 'ko', 'ka', 'ki', 'ke', 'na', 'ya', 'g', 'ji', 'bhi', 'hai', 'ho', 'hu', 'tha', 'thi', 'sy', 'sa', 'sa', 'pr', 'kr', 'lg', 'kar', 'ek', 'ab', 'phir', 'to', 'toh', 'kya', 'kuch', 'aur']);

    // Media patterns
    const mediaPattern = /<Media omitted>|image omitted|video omitted|audio omitted|sticker omitted|GIF omitted|document omitted/i;

    let lastSender = null;
    let lastTimestamp = null;

    messages.forEach((msg, index) => {
        if (msg.isSystem) return;

        const content = msg.content || '';
        const sender = msg.sender;
        const timestamp = msg.timestamp ? new Date(msg.timestamp) : null;

        // Conversation starters (new conversation = gap > 4 hours)
        if (timestamp && lastTimestamp) {
            const gap = timestamp - lastTimestamp;
            if (gap > 4 * 60 * 60 * 1000 && analytics.conversationStarters[sender] !== undefined) {
                analytics.conversationStarters[sender]++;
            }
        }
        lastSender = sender;
        lastTimestamp = timestamp;

        // Check for media
        if (mediaPattern.test(content)) {
            analytics.mediaCount++;
            if (analytics.participantStats[sender]) {
                analytics.participantStats[sender].media++;
            }
            return; // Don't count media as words
        }

        // Word count
        const words = content.split(/\s+/).filter(w => w.length > 0);
        const wordCount = words.length;
        analytics.totalWords += wordCount;

        // Character count
        const charCount = content.length;
        analytics.totalCharacters += charCount;

        // Track longest message
        if (!analytics.longestMessage || content.length > analytics.longestMessage.content.length) {
            analytics.longestMessage = msg;
        }

        // Participant stats
        if (analytics.participantStats[sender]) {
            analytics.participantStats[sender].messages++;
            analytics.participantStats[sender].words += wordCount;
            analytics.participantStats[sender].characters += charCount;
        }

        // Time analysis
        if (timestamp) {
            const hour = timestamp.getHours();
            const weekday = timestamp.getDay();
            const dateKey = timestamp.toISOString().split('T')[0];

            analytics.hourlyActivity[hour]++;
            analytics.weekdayActivity[weekday]++;

            analytics.dailyActivity[dateKey] = (analytics.dailyActivity[dateKey] || 0) + 1;
        }

        // Emoji analysis
        const emojis = content.match(emojiRegex) || [];
        if (analytics.participantStats[sender]) {
            analytics.participantStats[sender].emojis += emojis.length;
        }
        emojis.forEach(emoji => {
            analytics.emojiStats[emoji] = (analytics.emojiStats[emoji] || 0) + 1;
        });

        // Word frequency
        words.forEach(word => {
            const cleanWord = word.toLowerCase().replace(/[^a-zA-Z\u0600-\u06FF]/g, '');
            if (cleanWord.length > 2 && !stopWords.has(cleanWord)) {
                analytics.wordFrequency[cleanWord] = (analytics.wordFrequency[cleanWord] || 0) + 1;
            }
        });
    });

    // Calculate averages
    const regularMessages = messages.filter(m => !m.isSystem).length;
    analytics.averageWordsPerMessage = regularMessages > 0
        ? (analytics.totalWords / regularMessages).toFixed(1)
        : 0;

    // Calculate participant averages
    Object.keys(analytics.participantStats).forEach(name => {
        const stats = analytics.participantStats[name];
        stats.avgLength = stats.messages > 0
            ? (stats.words / stats.messages).toFixed(1)
            : 0;
    });

    // Top emojis
    analytics.topEmojis = Object.entries(analytics.emojiStats)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([emoji, count]) => ({ emoji, count }));

    // Top words
    analytics.topWords = Object.entries(analytics.wordFrequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([word, count]) => ({ word, count }));

    // Most active day
    const dailyEntries = Object.entries(analytics.dailyActivity);
    if (dailyEntries.length > 0) {
        const [date, count] = dailyEntries.sort((a, b) => b[1] - a[1])[0];
        analytics.mostActiveDay = { date, count };
    }

    return analytics;
}

export default function ChatAnalytics({ onClose }) {
    const { state } = useChat();

    const analytics = useMemo(() =>
        calculateAnalytics(state.messages, state.participants),
        [state.messages, state.participants]
    );

    // Chart data
    const participantChartData = state.participants.map(p => ({
        name: p.name.length > 10 ? p.name.substring(0, 10) + '...' : p.name,
        value: analytics.participantStats[p.name]?.messages || 0,
        color: p.color,
    }));

    const hourlyChartData = analytics.hourlyActivity.map((count, hour) => ({
        hour: `${hour}:00`,
        messages: count,
    }));

    const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weekdayChartData = analytics.weekdayActivity.map((count, day) => ({
        day: weekdayLabels[day],
        messages: count,
    }));

    // Activity over time
    const activityData = Object.entries(analytics.dailyActivity)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-30) // Last 30 days
        .map(([date, count]) => ({
            date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            messages: count,
        }));

    return (
        <div className="analytics-overlay" onClick={onClose}>
            <div className="analytics-modal" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <header className="analytics-header">
                    <h2>📊 Chat Analytics</h2>
                    <button className="close-btn" onClick={onClose}>
                        <X size={24} />
                    </button>
                </header>

                {/* Content */}
                <div className="analytics-content">
                    {/* Overview Stats */}
                    <section className="stats-grid">
                        <div className="stat-card">
                            <MessageCircle className="stat-icon" />
                            <div className="stat-info">
                                <span className="stat-value">{analytics.totalMessages.toLocaleString()}</span>
                                <span className="stat-label">Total Messages</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <Hash className="stat-icon" />
                            <div className="stat-info">
                                <span className="stat-value">{analytics.totalWords.toLocaleString()}</span>
                                <span className="stat-label">Total Words</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <Users className="stat-icon" />
                            <div className="stat-info">
                                <span className="stat-value">{state.participants.length}</span>
                                <span className="stat-label">Participants</span>
                            </div>
                        </div>
                        <div className="stat-card">
                            <TrendingUp className="stat-icon" />
                            <div className="stat-info">
                                <span className="stat-value">{analytics.averageWordsPerMessage}</span>
                                <span className="stat-label">Avg Words/Message</span>
                            </div>
                        </div>
                    </section>

                    {/* Message Distribution */}
                    <section className="chart-section">
                        <h3>Message Distribution</h3>
                        <div className="chart-container pie-chart">
                            <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                    <Pie
                                        data={participantChartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={2}
                                        dataKey="value"
                                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                                        labelLine={false}
                                    >
                                        {participantChartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </section>

                    {/* Activity Timeline */}
                    {activityData.length > 0 && (
                        <section className="chart-section">
                            <h3>Activity Over Time</h3>
                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height={200}>
                                    <AreaChart data={activityData}>
                                        <defs>
                                            <linearGradient id="colorMessages" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--primary-500)" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="var(--primary-500)" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                                        <YAxis tick={{ fontSize: 10 }} />
                                        <Tooltip />
                                        <Area
                                            type="monotone"
                                            dataKey="messages"
                                            stroke="var(--primary-500)"
                                            fillOpacity={1}
                                            fill="url(#colorMessages)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </section>
                    )}

                    {/* Hourly Activity */}
                    <section className="chart-section">
                        <h3><Clock size={16} /> Hourly Activity</h3>
                        <div className="chart-container">
                            <ResponsiveContainer width="100%" height={180}>
                                <BarChart data={hourlyChartData}>
                                    <XAxis dataKey="hour" tick={{ fontSize: 9 }} interval={2} />
                                    <YAxis tick={{ fontSize: 10 }} />
                                    <Tooltip />
                                    <Bar dataKey="messages" fill="var(--primary-500)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </section>

                    {/* Weekday Activity */}
                    <section className="chart-section">
                        <h3><Calendar size={16} /> Weekday Activity</h3>
                        <div className="chart-container">
                            <ResponsiveContainer width="100%" height={150}>
                                <BarChart data={weekdayChartData}>
                                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                                    <YAxis tick={{ fontSize: 10 }} />
                                    <Tooltip />
                                    <Bar dataKey="messages" fill="var(--accent-purple)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </section>

                    {/* Top Emojis */}
                    {analytics.topEmojis.length > 0 && (
                        <section className="emoji-section">
                            <h3><Smile size={16} /> Top Emojis</h3>
                            <div className="emoji-grid">
                                {analytics.topEmojis.map(({ emoji, count }, index) => (
                                    <div key={index} className="emoji-item">
                                        <span className="emoji">{emoji}</span>
                                        <span className="emoji-count">{count}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Top Words - FIXED CRASH HERE */}
                    {analytics.topWords.length > 0 && (
                        <section className="words-section">
                            <h3><Award size={16} /> Most Used Words</h3>
                            <div className="word-cloud">
                                {analytics.topWords.map(({ word, count }, index) => (
                                    <span
                                        key={index}
                                        className="word-tag"
                                        style={{
                                            fontSize: `${Math.max(12, Math.min(24, 12 + (count / (analytics.topWords[0]?.count || 1)) * 12))}px`,
                                            opacity: 0.5 + (count / (analytics.topWords[0]?.count || 1)) * 0.5,
                                        }}
                                    >
                                        {word}
                                    </span>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Participant Details */}
                    <section className="participant-details">
                        <h3><Users size={16} /> Participant Stats</h3>
                        <div className="participant-table">
                            <div className="table-header">
                                <span>Name</span>
                                <span>Messages</span>
                                <span>Words</span>
                                <span>Avg Length</span>
                                <span>Emojis</span>
                            </div>
                            {state.participants.map(p => {
                                const stats = analytics.participantStats[p.name] || {};
                                return (
                                    <div key={p.name} className="table-row">
                                        <span className="participant-cell">
                                            <div
                                                className="color-dot"
                                                style={{ backgroundColor: p.color }}
                                            />
                                            {p.name}
                                        </span>
                                        <span>{stats.messages?.toLocaleString() || 0}</span>
                                        <span>{stats.words?.toLocaleString() || 0}</span>
                                        <span>{stats.avgLength || 0}</span>
                                        <span>{stats.emojis?.toLocaleString() || 0}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Fun Facts */}
                    <section className="fun-facts">
                        <h3>🎉 Fun Facts</h3>
                        <div className="facts-grid">
                            {analytics.mostActiveDay && (
                                <div className="fact-card">
                                    <span className="fact-label">Most Active Day</span>
                                    <span className="fact-value">
                                        {new Date(analytics.mostActiveDay.date).toLocaleDateString('en-US', {
                                            weekday: 'long',
                                            month: 'short',
                                            day: 'numeric'
                                        })}
                                    </span>
                                    <span className="fact-detail">{analytics.mostActiveDay.count} messages</span>
                                </div>
                            )}
                            <div className="fact-card">
                                <span className="fact-label">Media Shared</span>
                                <span className="fact-value">{analytics.mediaCount}</span>
                                <span className="fact-detail">photos, videos, docs</span>
                            </div>
                            <div className="fact-card">
                                <span className="fact-label">Total Characters</span>
                                <span className="fact-value">{analytics.totalCharacters.toLocaleString()}</span>
                                <span className="fact-detail">typed by everyone</span>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
