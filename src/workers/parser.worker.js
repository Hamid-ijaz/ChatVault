// WhatsApp Chat Parser - Web Worker
// This runs in a separate thread to prevent UI blocking

// Message parsing regex patterns
const PATTERNS = {
    // Format: [DD/MM/YYYY, HH:MM:SS AM/PM] Sender: Message
    bracketFormat1: /^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?)\]\s*([^:]+):\s*(.+)$/,

    // Format: DD/MM/YYYY, HH:MM - Sender: Message
    dashFormat: /^(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM|am|pm))?)\s*-\s*([^:]+):\s*(.+)$/,

    // Format: [DD/MM/YYYY, HH:MM:SS] Sender: Message (no AM/PM)
    bracketFormat24h: /^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?)\]\s*([^:]+):\s*(.+)$/,

    // System Message Formats (no sender/colon)
    // Format: [DD/MM/YYYY, HH:MM:SS AM/PM] Message
    bracketSystemFormat: /^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?)\]\s*(.+)$/,

    // Format: DD/MM/YYYY, HH:MM - Message
    dashSystemFormat: /^(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM|am|pm))?)\s*-\s*(.+)$/,

    // System message patterns
    systemPatterns: [
        /Messages and calls are end-to-end encrypted/i,
        /created group/i,
        /added you/i,
        /changed the subject/i,
        /changed this group/i,
        /left$/i,
        /removed/i,
        /joined using this group/i,
        /changed the group description/i,
        /disappearing messages/i,
        /changed their phone number/i,
        /security code changed/i,
        /‎/,  // Special WhatsApp character for system messages
    ],
};

// Sender color palette
const SENDER_COLORS = [
    '#00a86b', '#7c3aed', '#ec4899', '#3b82f6',
    '#14b8a6', '#f97316', '#ef4444', '#8b5cf6',
    '#06b6d4', '#84cc16', '#f59e0b', '#6366f1',
];

// Parse date from various formats
function parseDate(dateStr, timeStr) {
    try {
        // Clean up the strings
        dateStr = dateStr.trim();
        timeStr = timeStr.trim();

        // Parse date parts
        const dateParts = dateStr.split('/');
        let day, month, year;

        if (dateParts.length === 3) {
            // Assume DD/MM/YYYY format
            day = parseInt(dateParts[0], 10);
            month = parseInt(dateParts[1], 10) - 1; // JS months are 0-indexed
            year = parseInt(dateParts[2], 10);

            // Handle 2-digit years
            if (year < 100) {
                year += 2000;
            }
        } else {
            return null;
        }

        // Parse time parts
        let hours = 0, minutes = 0, seconds = 0;
        const isPM = /pm/i.test(timeStr);
        const isAM = /am/i.test(timeStr);

        // Remove AM/PM
        const cleanTime = timeStr.replace(/\s*(am|pm)/i, '');
        const timeParts = cleanTime.split(':');

        if (timeParts.length >= 2) {
            hours = parseInt(timeParts[0], 10);
            minutes = parseInt(timeParts[1], 10);
            if (timeParts.length === 3) {
                seconds = parseInt(timeParts[2], 10);
            }

            // Convert to 24h format if needed
            if (isPM && hours !== 12) {
                hours += 12;
            } else if (isAM && hours === 12) {
                hours = 0;
            }
        }

        return new Date(year, month, day, hours, minutes, seconds);
    } catch (e) {
        return null;
    }
}

// Check if message is a system message
function isSystemMessage(content, sender) {
    // Check for special WhatsApp character
    if (content.startsWith('‎')) {
        return true;
    }

    // Check sender and content patterns
    const fullText = `${sender}: ${content}`;
    return PATTERNS.systemPatterns.some(pattern => pattern.test(fullText) || pattern.test(content));
}

// Parse a single line
function parseLine(line) {
    // Try bracket format first (most common)
    let match = line.match(PATTERNS.bracketFormat1);
    if (match) {
        return {
            dateStr: match[1],
            timeStr: match[2],
            sender: match[3].trim(),
            content: match[4].trim(),
        };
    }

    // Try 24h bracket format
    match = line.match(PATTERNS.bracketFormat24h);
    if (match) {
        return {
            dateStr: match[1],
            timeStr: match[2],
            sender: match[3].trim(),
            content: match[4].trim(),
        };
    }

    // Try dash format
    match = line.match(PATTERNS.dashFormat);
    if (match) {
        return {
            dateStr: match[1],
            timeStr: match[2],
            sender: match[3].trim(),
            content: match[4].trim(),
        };
    }

    // Try bracket system format (fallback)
    match = line.match(PATTERNS.bracketSystemFormat);
    if (match) {
        return {
            dateStr: match[1],
            timeStr: match[2],
            sender: 'System',
            content: match[3].trim(),
        };
    }

    // Try dash system format (fallback)
    match = line.match(PATTERNS.dashSystemFormat);
    if (match) {
        return {
            dateStr: match[1],
            timeStr: match[2],
            sender: 'System',
            content: match[3].trim(),
        };
    }

    return null;
}

// Main parsing function
function parseChat(content) {
    const lines = content.split(/\r?\n/);
    const messages = [];
    const participantMap = new Map();
    let colorIndex = 0;

    let currentMessage = null;
    const totalLines = lines.length;
    let processedLines = 0;
    let lastProgress = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].replace(/\r$/, '');
        processedLines++;

        // Send progress updates every 5%
        const progress = Math.floor((processedLines / totalLines) * 100);
        if (progress >= lastProgress + 5) {
            lastProgress = progress;
            self.postMessage({ type: 'progress', percent: progress });
        }

        // Skip empty lines
        if (!line.trim()) {
            continue;
        }

        // Try to parse as new message
        const parsed = parseLine(line);

        if (parsed) {
            // Save previous message if exists
            if (currentMessage) {
                messages.push(currentMessage);
            }

            const timestamp = parseDate(parsed.dateStr, parsed.timeStr);
            const isSystem = isSystemMessage(parsed.content, parsed.sender);

            // Track participants (skip system messages)
            if (!isSystem && !participantMap.has(parsed.sender)) {
                participantMap.set(parsed.sender, {
                    name: parsed.sender,
                    color: SENDER_COLORS[colorIndex % SENDER_COLORS.length],
                    messageCount: 0,
                });
                colorIndex++;
            }

            if (!isSystem) {
                const participant = participantMap.get(parsed.sender);
                if (participant) {
                    participant.messageCount++;
                }
            }

            currentMessage = {
                id: messages.length,
                timestamp,
                sender: parsed.sender,
                content: parsed.content,
                isSystem,
                color: isSystem ? null : participantMap.get(parsed.sender)?.color,
            };
        } else if (currentMessage) {
            // Continuation of previous message (multi-line)
            currentMessage.content += '\n' + line;
        }
    }

    // Don't forget the last message
    if (currentMessage) {
        messages.push(currentMessage);
    }

    // Convert participant map to array
    const participants = Array.from(participantMap.values());

    // Calculate chat info
    const nonSystemMessages = messages.filter(m => !m.isSystem);
    const chatInfo = {
        totalMessages: messages.length,
        regularMessages: nonSystemMessages.length,
        startDate: messages.length > 0 ? messages[0].timestamp : null,
        endDate: messages.length > 0 ? messages[messages.length - 1].timestamp : null,
    };

    return { messages, participants, chatInfo };
}

// Handle messages from main thread
self.onmessage = function (e) {
    const { type, content } = e.data;

    if (type === 'parse') {
        try {
            self.postMessage({ type: 'progress', percent: 0 });

            const result = parseChat(content);

            self.postMessage({ type: 'progress', percent: 100 });
            self.postMessage({ type: 'complete', ...result });
        } catch (error) {
            self.postMessage({ type: 'error', message: error.message });
        }
    }
};
