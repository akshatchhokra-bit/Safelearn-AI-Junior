// LOGIN HELPERS: usernames, the login cookie, and the admin password.
// How login works:
//   1. The kid registers or logs in. The server makes a long random "token" and saves it in the sessions table.
//   2. The server sends the token to the browser in a cookie. The browser sends it back with every request.
//   3. Each request looks up the token to find out WHO is asking. The browser never says "I am kid #3",
//      so a kid can't ask for someone else's data.
const crypto = require('crypto');
const db = require('./db');

const COOKIE = 'safelearn_session';
const THIRTY_DAYS = 30 * 24 * 60 * 60; // in seconds
// Online (https), the cookie is marked Secure so it is only ever sent over an encrypted connection
const SECURE = process.env.NODE_ENV === 'production' ? '; Secure' : '';

// ---------- Names and usernames ----------

// A name is 1 to 20 letters. Spaces, hyphens and apostrophes are OK inside it (Mary-Jo, O'Neil).
function cleanName(name) {
  const trimmed = String(name || '').trim().replace(/\s+/g, ' ');
  return /^[A-Za-z][A-Za-z '-]{0,19}$/.test(trimmed) ? trimmed : null;
}

// "Maya", "Lee" -> "maya.lee". Only letters are kept.
function makeUsername(first, last) {
  const part = s => s.toLowerCase().replace(/[^a-z]/g, '');
  return `${part(first)}.${part(last)}`;
}

// If maya.lee is taken, try maya.lee2, maya.lee3, ...
function uniqueUsername(first, last) {
  const base = makeUsername(first, last);
  let name = base, n = 2;
  while (db.usernameTaken(name)) name = base + n++;
  return name;
}

// What the kid typed at login -> the way usernames are saved ("  Maya.Lee " -> "maya.lee")
function normalizeUsername(typed) {
  return String(typed || '').trim().toLowerCase().replace(/\s+/g, '');
}

// ---------- The login cookie ----------

function readCookie(req) {
  const pairs = (req.headers.cookie || '').split(';').map(p => p.trim().split('='));
  const found = pairs.find(([name]) => name === COOKIE);
  return found ? decodeURIComponent(found[1]) : null;
}

// HttpOnly: page scripts can't read the token. SameSite: other websites can't send it.
function startSession(res, userId, isAdmin = false) {
  const token = crypto.randomBytes(32).toString('hex');
  db.addSession(token, userId, isAdmin);
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${THIRTY_DAYS}${SECURE}`);
}

function endSession(req, res) {
  const token = readCookie(req);
  if (token) db.deleteSession(token);
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${SECURE}`);
}

// ---------- Guards for routes ----------

// Kid routes: finds the logged-in kid and puts them on req.user. No login -> 401.
function requireUser(req, res, next) {
  const session = db.getSession(readCookie(req));
  const user = session && session.userId ? db.getUser(session.userId) : null;
  if (!user) return res.status(401).json({ error: 'Please log in' });
  req.user = user;
  db.touchUser(user.id);
  next();
}

// Admin routes: only a session made with the admin password gets through
function requireAdmin(req, res, next) {
  const session = db.getSession(readCookie(req));
  if (!session || !session.isAdmin) return res.status(401).json({ error: 'Admin only' });
  next();
}

// ---------- Admin password ----------
// The password is never saved. We save a "salt" (random text) and a scrambled version (hash).
// To check a password, we scramble it the same way and compare the results.

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function checkAdminPassword(password) {
  const saved = db.getSetting('admin_password');
  if (!saved || !password) return false;
  const [salt] = saved.split(':');
  const attempt = Buffer.from(hashPassword(String(password), salt));
  const expected = Buffer.from(saved);
  return attempt.length === expected.length && crypto.timingSafeEqual(attempt, expected);
}

module.exports = {
  cleanName, uniqueUsername, normalizeUsername,
  startSession, endSession, requireUser, requireAdmin,
  hashPassword, checkAdminPassword
};
