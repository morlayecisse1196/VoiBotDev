import sys

file_path = r'c:\Users\USER\Desktop\DATASET_PULAAR\AGENT\sunu-mairie-react\src\pages\ChatPage.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the line that starts the orphan code (after the closing } of new ChatPage)
# The orphan starts with "  // \u2500\u2500 Traitement des marqueurs"
orphan_start = None
for i, line in enumerate(lines):
    if line.strip().startswith('// \u2500\u2500 Traitement des marqueurs'):
        orphan_start = i
        break

if orphan_start is None:
    with open('fix_result.txt', 'w') as f:
        f.write('ERROR: orphan start not found\n')
    sys.exit(1)

# Go back to find the blank lines before orphan (and the closing } of new ChatPage)
# We want to keep lines up to (but not including) the blank lines and orphan
keep_until = orphan_start
# Remove leading blank lines before orphan
while keep_until > 0 and lines[keep_until - 1].strip() == '':
    keep_until -= 1

new_lines = lines[:keep_until] + ['\n']

with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

with open('fix_result.txt', 'w') as f:
    f.write(f'OK: kept {keep_until} lines (of {len(lines)}), orphan was at line {orphan_start + 1}\n')
