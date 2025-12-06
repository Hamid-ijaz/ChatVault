
const PATTERNS = {
    // Format: [DD/MM/YYYY, HH:MM:SS AM/PM] Sender: Message
    bracketFormat1: /^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?)\]\s*([^:]+):\s*(.+)$/,

    // Format: DD/MM/YYYY, HH:MM - Sender: Message
    dashFormat: /^(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM|am|pm))?)\s*-\s*([^:]+):\s*(.+)$/,

    // Format: [DD/MM/YYYY, HH:MM:SS] Sender: Message (no AM/PM)
    bracketFormat24h: /^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?)\]\s*([^:]+):\s*(.+)$/,
};

function parseLine(line) {
    if (PATTERNS.bracketFormat1.test(line)) return 'bracketFormat1';
    if (PATTERNS.bracketFormat24h.test(line)) return 'bracketFormat24h';
    if (PATTERNS.dashFormat.test(line)) return 'dashFormat';
    return 'NO MATCH';
}

const lines = [
    "03/07/2025, 9:06 pm - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. Learn more.",
    "30/11/2025, 2:34 pm - MisterH🔥🔥: Hello",
    "30/11/2025, 2:34 pm - drsloungepk: Hello and welcome to DR’s Lounge!",
    "30/11/2025, 2:35 pm - drsloungepk: YES sir",
    "30/11/2025, 6:40 pm - drsloungepk: take away or delivery?",
    "[08/11/2024, 8:23:32 PM] Mahnoor 👜: Cooperative bht hu"
];

lines.forEach((line, i) => {
    console.log(`Line ${i + 1}: ${parseLine(line)}`);
});
