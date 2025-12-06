import React, { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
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

// Format time for display (11:10 PM)
function formatTime(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
}

// Format date for media file (YYYY-MM-DD-HH-mm-ss)
function formatMediaDate(timestamp) {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    const pad = (n) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

// Detect URLs in text
function linkifyText(text) {
    if (typeof text !== 'string') {
        console.warn('linkifyText received non-string:', text);
        return [text];
    }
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

// Detect if content is only emojis
function isOnlyEmojis(text) {
    if (!text) return false;
    // Remove whitespace
    const clean = text.replace(/\s/g, '');
    if (clean.length === 0) return false;

    // Emoji regex (approximate but robust enough for common use)
    const emojiRegex = /^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)+$/u;
    return emojiRegex.test(clean) && clean.length < 10; // Only scale if reasonable length
}

const ChatBubble = ({ message, searchQuery, isOutgoing = false }) => {
    const { isSystem, sender, content, timestamp, color } = message;
    const [copied, setCopied] = useState(false);

    const media = useMemo(() => detectMedia(content), [content]);
    const isBigEmoji = useMemo(() => !media && isOnlyEmojis(content), [content, media]);

    const handleCopyDate = (e, dateStr) => {
        e.stopPropagation(); // Prevent bubbling if necessary
        navigator.clipboard.writeText(dateStr);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Render content with highlights and links
    const renderedContent = useMemo(() => {
        if (media) {
            const formattedDate = formatMediaDate(timestamp);
            return (
                <div className="media-placeholder">
                    <span className="media-icon">{media.label}</span>
                    <div className="media-date-container" style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: isOutgoing ? 'rgba(255,255,255,0.9)' : 'var(--text-secondary)' }}>
                        <span className="media-date-code" style={{ fontFamily: 'monospace', background: 'rgba(0,0,0,0.1)', padding: '2px 6px', borderRadius: '4px' }}>
                            {formattedDate}
                        </span>
                        <button
                            onClick={(e) => handleCopyDate(e, formattedDate)}
                            className="media-copy-btn"
                            title="Copy formatted date"
                            style={{
                                background: 'transparent',
                                border: 'none',
                                cursor: 'pointer',
                                padding: '4px',
                                display: 'flex',
                                alignItems: 'center',
                                color: 'inherit',
                                opacity: 0.8
                            }}
                        >
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                    </div>
                </div>
            );
        }

        // Split content by newlines and render
        const lines = content.split('\n');
        return lines.map((line, index) => {
            // First linkify the text
            const linkifiedParts = linkifyText(line);

            // Then apply highlighting to string parts
            const processedParts = linkifiedParts.map((part, i) => {
                if (typeof part === 'string' && searchQuery && searchQuery.trim()) {
                    // highlightText returns an array of elements
                    return <React.Fragment key={i}>{highlightText(part, searchQuery)}</React.Fragment>;
                }
                // It's already an element (link) or no search query
                return <React.Fragment key={i}>{part}</React.Fragment>;
            });

            return (
                <React.Fragment key={index}>
                    {processedParts}
                    {index < lines.length - 1 && <br />}
                </React.Fragment>
            );
        });
    }, [content, media, searchQuery, timestamp, isOutgoing, copied]);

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
                <div className={`bubble-content ${isBigEmoji ? 'big-emoji' : ''}`}>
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
