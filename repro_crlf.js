
const PATTERNS = {
    bracketFormat1: /^\[(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?)\]\s*([^:]+):\s*(.+)$/,
};

function parseLine(line) {
    if (PATTERNS.bracketFormat1.test(line)) return 'bracketFormat1';
    return 'NO MATCH';
}

// Emulate CRLF by adding \r
const lineCRLF = "[08/11/2024, 8:23:32 PM] Mahnoor 👜: Cooperative bht hu\r";
console.log(`With \\r: ${parseLine(lineCRLF)}`);

const lineLF = "[08/11/2024, 8:23:32 PM] Mahnoor 👜: Cooperative bht hu";
console.log(`Without \\r: ${parseLine(lineLF)}`);
