const fs = require('fs');
const file = './src/pages/ChatPage.jsx';
const content = fs.readFileSync(file, 'utf8');

// Look for the orphan code after the new ChatPage export default closes
// The orphan starts with the old // ── Init comment after the first closing }
const lines = content.split('\n');
let exportDefaultLine = -1;
let closeCount = 0;
let orphanStart = -1;

// Find the line of 'export default function ChatPage()'
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('export default function ChatPage()')) {
    exportDefaultLine = i;
    break;
  }
}

console.log('export default line:', exportDefaultLine);

// After that function, find where it closes (track braces) then look for orphan
// Simpler: find the second occurrence of '// ── Init' - the first one we rewrote, 
// the second is the orphan
const marker = '  // \u2500\u2500 Init';
let first = content.indexOf(marker);
let second = first >= 0 ? content.indexOf(marker, first + 1) : -1;
console.log('first Init:', first, 'second Init:', second);

if (second > 0) {
  const trimmed = content.slice(0, second).trimEnd() + '\n';
  fs.writeFileSync(file, trimmed, 'utf8');
  console.log('OK - trimmed to', second, 'chars');
} else {
  // Try alternate: find after the new ChatPage close
  // The new ChatPage ends with onSelectProcedure={msg => sendText(msg)}
  const anchor = 'onSelectProcedure={msg => sendText(msg)}';
  const anchorIdx = content.indexOf(anchor);
  console.log('anchor idx:', anchorIdx);
  // Find the closing } after it
  let pos = anchorIdx;
  let depth = 0;
  // Walk backward to find the JSX depth context...
  // Simpler: just find }\n after the anchor
  const closeIdx = content.indexOf('\n}\n', anchorIdx);
  console.log('close idx:', closeIdx);
  if (closeIdx > 0) {
    const trimmed = content.slice(0, closeIdx + 3).trimEnd() + '\n';
    // Check if there is more content after
    console.log('content after close:', JSON.stringify(content.slice(closeIdx + 2, closeIdx + 50)));
    if (content.length > closeIdx + 5) {
      fs.writeFileSync(file, trimmed, 'utf8');
      console.log('OK - trimmed via anchor');
    } else {
      console.log('Nothing to trim');
    }
  }
}
