const fs = require('fs');
const path = require('path');

class Store {
  constructor(file) {
    this.file = file;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file)) fs.writeFileSync(file, '[]');
  }
  all() {
    // A damaged file raises an error instead of being silently replaced with an empty list
    return JSON.parse(fs.readFileSync(this.file, 'utf8'));
  }
  add(record) {
    const list = this.all();
    const item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...record, submittedAt: new Date().toISOString() };
    list.push(item);
    // Write to a temporary file, then rename, so a restart cannot leave half a file
    fs.writeFileSync(this.file + '.tmp', JSON.stringify(list, null, 2));
    fs.renameSync(this.file + '.tmp', this.file);
    return item;
  }
}
module.exports = { Store };
