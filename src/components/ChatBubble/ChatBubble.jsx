import React, { useMemo } from 'react';
import './ChatBubble.css';

// Highlight search matches in text
function highlightText(text, query) {
    if (!query || !query.trim()) {
        return text;
    }

    const parts = text.split(new RegExp(`(${escapeRegex(query)})`, 'gi'));

    return parts.map((part, index) => {
        if (part.toLowerCase() === query.toLowerCase()) {
            return <mark key={index} className="search-highlight">{part}</mark>;
        }
        return part;
    });
}

function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Format time
function formatTime(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

// Detect URLs in text
function linkifyText(text) {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);

    return parts.map((part, index) => {
        if (urlRegex.test(part)) {
            return (
                <a
                    key={index}
                    href={part}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="message-link"
                >
                    {part}
                </a>
            );
        }
        return part;
    });
}

// Detect media mentions
function detectMedia(content) {
    const mediaPatterns = [
        { pattern: /<Media omitted>/i, type: 'media', label: '📷 Media' },
        { pattern: /image omitted/i, type: 'image', label: '📷 Image' },
        { pattern: /video omitted/i, type: 'video', label: '🎬 Video' },
        { pattern: /audio omitted/i, type: 'audio', label: '🎵 Audio' },
        { pattern: /sticker omitted/i, type: 'sticker', label: '🎨 Sticker' },
        { pattern: /GIF omitted/i, type: 'gif', label: '🎭 GIF' },
        { pattern: /document omitted/i, type: 'document', label: '📄 Document' },
        { pattern: /Contact card omitted/i, type: 'contact', label: '👤 Contact' },
        { pattern: /location:/i, type: 'location', label: '📍 Location' },
    ];

    for (const { pattern, type, label } of mediaPatterns) {
        if (pattern.test(content)) {
            return { type, label };
        }
    }
    return null;
}

const ChatBubble = ({ message, searchQuery, isOutgoing = false }) => {
    const { isSystem, sender, content, timestamp, color } = message;

    const media = useMemo(() => detectMedia(content), [content]);

    // Render content with highlights and links
    const renderedContent = useMemo(() => {
        if (media) {
            return (
                <div className="media-placeholder">
                    <span className="media-icon">{media.label}</span>
                </div>
            );
        }

        // Split content by newlines and render
        const lines = content.split('\n');
        return lines.map((line, index) => (
            <React.Fragment key={index}>
                {linkifyText(
                    searchQuery
                        ? highlightText(line, searchQuery)
                        : line
                )}
                {index < lines.length - 1 && <br />}
            </React.Fragment>
        ));
    }, [content, media, searchQuery]);

    // System message
    if (isSystem) {
        return (
            <div className="bubble-wrapper system">
                <div className="bubble system-bubble">
                    <span className="system-content">{content}</span>
                </div>
            </div>
        );
    }

    return (
        <div className={`bubble-wrapper ${isOutgoing ? 'outgoing' : 'incoming'}`}>
            <div
                className={`bubble ${isOutgoing ? 'bubble-outgoing' : 'bubble-incoming'}`}
                style={{ '--sender-color': color }}
            >
                {!isOutgoing && (
                    <div className="bubble-header">
                        <span
                            className="sender-name"
                            style={{ color: color }}
                        >
                            {sender}
                        </span>
                    </div>
                )}
                <div className="bubble-content">
                    {renderedContent}
                </div>
                <div className="bubble-footer">
                    <span className="timestamp">{formatTime(timestamp)}</span>
                </div>
            </div>
        </div>
    );
};

// Memoize to prevent unnecessary re-renders
export default React.memo(ChatBubble, (prevProps, nextProps) => {
    return (
        prevProps.message.id === nextProps.message.id &&
        prevProps.searchQuery === nextProps.searchQuery &&
        prevProps.isOutgoing === nextProps.isOutgoing
    );
});
