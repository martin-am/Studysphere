
import fs from 'fs';

const content = fs.readFileSync('/Users/arianalapaix/Documents/GitHub/StudySphere/src/CalendarPage.jsx', 'utf8');
const lines = content.split('\n');

let openTags = [];
let inExpression = 0;

for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Very naive tag matching
    const tags = line.match(/<[a-zA-Z0-9]+|<\/[a-zA-Z0-9]+>|<[a-zA-Z0-9]+\s+.*\/>/g);
    if (tags) {
        for (const tag of tags) {
            if (tag.startsWith('</')) {
                const tagName = tag.substring(2, tag.length - 1);
                if (openTags.length > 0 && openTags[openTags.length - 1] === tagName) {
                    openTags.pop();
                } else {
                    console.log(`Mismatch at line ${i + 1}: found ${tag}, expected </${openTags[openTags.length - 1]}>`);
                }
            } else if (tag.endsWith('/>')) {
                // Self-closing, do nothing
            } else {
                const tagName = tag.substring(1).split(/\s+/)[0];
                openTags.push(tagName);
            }
        }
    }
}

console.log('Unclosed tags:', openTags);
