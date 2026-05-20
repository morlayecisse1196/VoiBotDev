const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'src/pages/ChatPage.jsx');
let content = fs.readFileSync(file, 'utf8');

// The new ChatPage export default ends with exactly this closing sequence:
const END_MARKER = "          onSelectProcedure={msg => sendText(msg)}\n        />\n      )}\n    </div>\n  )\n}";

const endIdx = content.indexOf(END_MARKER);
if (endIdx < 0) {
  fs.writeFileSync('trim_result.txt', 'END_MARKER NOT FOUND');
  process.exit(1);
}

const keepUntil = endIdx + END_MARKER.length;
const trimmed = content.slice(0, keepUntil) + '\n';
fs.writeFileSync(file, trimmed, 'utf8');
fs.writeFileSync('trim_result.txt', `OK: kept ${keepUntil} chars, original was ${content.length} chars, removed ${content.length - keepUntil} chars`);
