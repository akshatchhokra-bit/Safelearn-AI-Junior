// ADMIN PASSWORD: sets the password for the admin page (#admin).
// Run it with:  npm run admin-password -- yourPassword
// Only a scrambled version is saved in the database, never the password itself.
const db = require('./db');
const { hashPassword } = require('./auth');

const password = process.argv[2];
if (!password || password.length < 8) {
  console.log('Please give a password with at least 8 characters, like:  npm run admin-password -- myS3cretWord');
  process.exit(1);
}

db.createTables();
db.setSetting('admin_password', hashPassword(password));
console.log('Admin password saved. Open http://localhost:3000/#admin to see the dashboard.');
