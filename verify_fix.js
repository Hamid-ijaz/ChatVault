
const PATTERNS = {
    dashFormat: /^(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM|am|pm))?)\s*-\s*([^:]+):\s*(.+)$/,
    dashSystemFormat: /^(\d{1,2}\/\d{1,2}\/\d{4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM|am|pm))?)\s*-\s*(.+)$/,
};

// Simulation of parseLine lines 131-160
function parseLine(line) {
    let match = line.match(PATTERNS.dashFormat);
    if (match) {
        return { type: 'dashFormat', sender: match[3], content: match[4] };
    }
    match = line.match(PATTERNS.dashSystemFormat);
    if (match) {
        return { type: 'dashSystemFormat', sender: 'System', content: match[3] };
    }
    return null;
}

const line1 = "03/07/2025, 9:06 pm - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. Learn more.";
const line2 = "30/11/2025, 2:34 pm - MisterH🔥🔥: Hello";

console.log(`Line 1 Parse: ${JSON.stringify(parseLine(line1))}`);
console.log(`Line 2 Parse: ${JSON.stringify(parseLine(line2))}`);

const contentWithCR = "Line1\r\nLine2\r";
const lines = contentWithCR.split(/\r?\n/);
console.log(`Split lines count: ${lines.length}`);
console.log(`Split lines[0] length: ${lines[0].length} (should be 5, 'Line1')`);
console.log(`Split lines[1] length: ${lines[1].length} (should be 5, 'Line2')`);
if (lines[0].includes('\r')) console.log("ERROR: Line1 still has \\r");
else console.log("SUCCESS: Line1 is clean");
if (lines[1].includes('\r')) console.log("ERROR: Line2 still has \\r");
else console.log("SUCCESS: Line2 is clean");
