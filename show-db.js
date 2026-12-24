// SHOW THE DATABASE: prints every table and its rows in the terminal.
// Run it with:  npm run show-db
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'db', 'safelearn.db'), { readOnly: true });

// Ask SQLite which tables exist
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all();

for (const { name } of tables) {
  const rows = db.prepare(`SELECT * FROM ${name}`).all();
  console.log(`\nTable: ${name}  (${rows.length} rows)`);
  console.table(rows.map(r => ({ ...r })));
}
