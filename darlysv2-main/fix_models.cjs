const fs = require('fs');
const path = require('path');
const dir = './server/src/models';
const files = fs.readdirSync(dir);

for (const file of files) {
  if (!file.endsWith('.ts')) continue;
  const fp = path.join(dir, file);
  let content = fs.readFileSync(fp, 'utf8');
  
  let changed = false;

  // Add crypto import if needed
  if (!content.includes('import crypto from "crypto"') && !content.includes('import * as crypto')) {
    content = 'import crypto from "crypto";\n' + content;
    changed = true;
  }

  // Handle new Schema({
  if (content.includes('new Schema(')) {
    // Check if _id is already defined properly
    if (content.match(/_id:\s*{\s*type:\s*String\s*,\s*default:/)) {
      // already has it with default
    } else if (content.match(/_id:\s*{\s*type:\s*String\s*}/)) {
      // has it without default, replace it
      content = content.replace(/_id:\s*{\s*type:\s*String\s*}/, '_id: { type: String, default: () => crypto.randomUUID() }');
      changed = true;
    } else {
      // doesn't have it, insert it after new Schema( {
      content = content.replace(/new Schema\(\s*\{/, 'new Schema(\n  {\n    _id: { type: String, default: () => crypto.randomUUID() },');
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(fp, content, 'utf8');
    console.log('Updated', file);
  }
}
