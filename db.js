// DATABASE LAYER: the only file that talks to the database.
// Every kid's answers and progress carry their user_id, so one kid never sees another kid's data.
const { DatabaseSync } = require('node:sqlite'); // SQLite is built into Node 24
const path = require('path');
const fs = require('fs');

// On my computer the database is db/safelearn.db.
// On Railway, DB_PATH points to a "volume": storage that is kept when the app restarts or redeploys.
const DB_FILE = process.env.DB_PATH || path.join(__dirname, 'db', 'safelearn.db');
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true }); // make the folder if it's missing
const db = new DatabaseSync(DB_FILE); // opens the file, or creates it the first time

const now = () => new Date().toISOString();

// ======================= Setup =======================

function createTables() {
  db.exec(`
    -- ---------- Course content (the same for every kid) ----------
    CREATE TABLE IF NOT EXISTS lessons (
      id          INTEGER PRIMARY KEY,
      title       TEXT NOT NULL,
      description TEXT,
      level       INTEGER
    );

    CREATE TABLE IF NOT EXISTS questions (
      id        INTEGER PRIMARY KEY,   -- numbers itself
      lesson_id INTEGER NOT NULL REFERENCES lessons(id),
      text      TEXT NOT NULL,
      options   TEXT NOT NULL,         -- the answer choices, saved as JSON text: ["A", "B"]
      answer    INTEGER NOT NULL,      -- which option is right: 0 = first, 1 = second
      explain   TEXT
    );

    -- The 8 activities, in order
    CREATE TABLE IF NOT EXISTS steps (
      key        TEXT PRIMARY KEY,     -- a short name like 'train'
      position   INTEGER NOT NULL,     -- 1 to 8
      level      INTEGER NOT NULL,     -- 1, 2 or 3
      level_name TEXT NOT NULL,
      title      TEXT NOT NULL,
      blurb      TEXT NOT NULL,        -- one line telling the kid what they will do
      minutes    INTEGER NOT NULL
    );

    -- ---------- People ----------
    CREATE TABLE IF NOT EXISTS users (
      id               INTEGER PRIMARY KEY,
      first_name       TEXT NOT NULL,
      last_name        TEXT NOT NULL,
      username         TEXT NOT NULL UNIQUE,   -- first.last, like maya.lee
      created_at       TEXT NOT NULL,
      last_seen_at     TEXT,
      intro_seen       INTEGER NOT NULL DEFAULT 0,  -- 1 after the kid saw "How it works"
      last_step        TEXT,                        -- the activity they opened last
      parent_checks    TEXT NOT NULL DEFAULT '[]',  -- Parent Corner checkboxes, as JSON
      pledge_signed_at TEXT
    );

    -- Who is logged in on which browser. The browser only keeps the random token.
    -- user_id is empty for the admin.
    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id),
      is_admin   INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    -- ---------- Each kid's work ----------
    -- Every answer a kid clicks. phase = 'practice', 'pre' (warm-up quiz) or 'post' (final quiz)
    CREATE TABLE IF NOT EXISTS answers (
      id          INTEGER PRIMARY KEY,
      user_id     INTEGER NOT NULL REFERENCES users(id),
      question_id INTEGER NOT NULL REFERENCES questions(id),
      choice      INTEGER NOT NULL,
      correct     INTEGER NOT NULL,    -- 1 = right, 0 = wrong
      phase       TEXT NOT NULL,
      answered_at TEXT NOT NULL
    );

    -- Which activities each kid finished, and their newest score
    CREATE TABLE IF NOT EXISTS step_progress (
      user_id  INTEGER NOT NULL REFERENCES users(id),
      step_key TEXT NOT NULL REFERENCES steps(key),
      score    INTEGER,
      total    INTEGER,
      done_at  TEXT NOT NULL,
      PRIMARY KEY (user_id, step_key)    -- one row per kid per activity
    );

    -- A diary of what happened, for the admin page: register, login, start, finish
    CREATE TABLE IF NOT EXISTS events (
      id       INTEGER PRIMARY KEY,
      user_id  INTEGER NOT NULL REFERENCES users(id),
      type     TEXT NOT NULL,
      step_key TEXT,
      score    INTEGER,
      total    INTEGER,
      at       TEXT NOT NULL
    );

    -- App-wide values, like the admin password (stored scrambled, never as plain text)
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT
    );
  `);
}

// True if the database was made by the older one-kid version (answers had no user_id)
function isOldLayout() {
  const columns = db.prepare('PRAGMA table_info(answers)').all().map(c => c.name);
  return columns.length > 0 && !columns.includes('user_id');
}

// Deletes every table (used by: npm run seed -- --reset)
function dropEverything() {
  db.exec(`DROP TABLE IF EXISTS events; DROP TABLE IF EXISTS answers; DROP TABLE IF EXISTS step_progress;
           DROP TABLE IF EXISTS sessions; DROP TABLE IF EXISTS users; DROP TABLE IF EXISTS settings;
           DROP TABLE IF EXISTS questions; DROP TABLE IF EXISTS lessons; DROP TABLE IF EXISTS steps;`);
}

// ======================= Users =======================

function addUser(firstName, lastName, username) {
  const result = db.prepare('INSERT INTO users (first_name, last_name, username, created_at) VALUES (?, ?, ?, ?)')
    .run(firstName, lastName, username, now());
  return getUser(Number(result.lastInsertRowid));
}

// Only the fields the browser needs. Turns database names into JavaScript names.
const USER_FIELDS = `id, first_name AS firstName, last_name AS lastName, username,
                     intro_seen AS introSeen, last_step AS lastStep`;

function getUser(id) {
  return db.prepare(`SELECT ${USER_FIELDS} FROM users WHERE id = ?`).get(id);
}

function findUserByUsername(username) {
  return db.prepare(`SELECT ${USER_FIELDS} FROM users WHERE username = ?`).get(username);
}

function usernameTaken(username) {
  return !!db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
}

function touchUser(userId) {
  db.prepare('UPDATE users SET last_seen_at = ? WHERE id = ?').run(now(), userId);
}

function markIntroSeen(userId) {
  db.prepare('UPDATE users SET intro_seen = 1 WHERE id = ?').run(userId);
}

function setLastStep(userId, key) {
  db.prepare('UPDATE users SET last_step = ? WHERE id = ?').run(key, userId);
}

function getParentChecks(userId) {
  return JSON.parse(db.prepare('SELECT parent_checks FROM users WHERE id = ?').get(userId).parent_checks);
}

function setParentChecks(userId, list) {
  db.prepare('UPDATE users SET parent_checks = ? WHERE id = ?').run(JSON.stringify(list), userId);
}

function getPledge(userId) {
  return db.prepare('SELECT pledge_signed_at FROM users WHERE id = ?').get(userId).pledge_signed_at;
}

function signPledge(userId) {
  const when = now();
  db.prepare('UPDATE users SET pledge_signed_at = ? WHERE id = ?').run(when, userId);
  return when;
}

// ======================= Sessions =======================

function addSession(token, userId, isAdmin = false) {
  db.prepare('INSERT INTO sessions (token, user_id, is_admin, created_at) VALUES (?, ?, ?, ?)')
    .run(token, userId, isAdmin ? 1 : 0, now());
}

function getSession(token) {
  return db.prepare('SELECT token, user_id AS userId, is_admin AS isAdmin FROM sessions WHERE token = ?').get(token);
}

function deleteSession(token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

// ======================= Lessons =======================

function getLessons() {
  return db.prepare('SELECT id, title, description, level FROM lessons ORDER BY id').all();
}

function getLesson(id) {
  return db.prepare('SELECT id, title, description, level FROM lessons WHERE id = ?').get(id);
}

function addLesson({ id, title, description, level }) {
  db.prepare('INSERT INTO lessons (id, title, description, level) VALUES (?, ?, ?, ?)')
    .run(id, title, description, level);
}

// ======================= Questions =======================

// Turns a database row into what the browser gets: no answer key
const forBrowser = q => ({ id: q.id, text: q.text, options: JSON.parse(q.options) });

function getQuestionsForLesson(lessonId) {
  return db.prepare('SELECT id, text, options FROM questions WHERE lesson_id = ? ORDER BY id').all(lessonId).map(forBrowser);
}

// The warm-up and final quiz use every question
function getAllQuestions() {
  return db.prepare('SELECT id, text, options FROM questions ORDER BY id').all().map(forBrowser);
}

// For the server only: one question WITH its answer key
function getQuestion(id) {
  return db.prepare('SELECT id, lesson_id, answer, explain FROM questions WHERE id = ?').get(id);
}

function addQuestion({ lessonId, text, options, answer, explain }) {
  db.prepare('INSERT INTO questions (lesson_id, text, options, answer, explain) VALUES (?, ?, ?, ?, ?)')
    .run(lessonId, text, JSON.stringify(options), answer, explain);
}

function countQuestions() {
  return db.prepare('SELECT COUNT(*) AS n FROM questions').get().n;
}

// ======================= Answers (always for one kid) =======================

function saveAnswer(userId, questionId, choice, correct, phase) {
  db.prepare('INSERT INTO answers (user_id, question_id, choice, correct, phase, answered_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, questionId, choice, correct ? 1 : 0, phase, now());
}

// Score for one practice lesson
function getLessonScore(userId, lessonId) {
  const row = db.prepare(`
    SELECT COUNT(*) AS total, COALESCE(SUM(a.correct), 0) AS rightCount
    FROM answers a JOIN questions q ON q.id = a.question_id
    WHERE a.user_id = ? AND q.lesson_id = ? AND a.phase = 'practice'`).get(userId, lessonId);
  return { right: row.rightCount, total: row.total };
}

// Score for the warm-up ('pre') or final ('post') quiz
function getQuizScore(userId, phase) {
  const row = db.prepare(`
    SELECT COUNT(*) AS answered, COALESCE(SUM(correct), 0) AS rightCount
    FROM answers WHERE user_id = ? AND phase = ?`).get(userId, phase);
  return { right: row.rightCount, answered: row.answered, total: countQuestions() };
}

// Which questions this kid already answered in this quiz, so a quiz can pick up where it stopped
function getAnsweredIds(userId, phase) {
  return db.prepare('SELECT question_id AS id FROM answers WHERE user_id = ? AND phase = ? ORDER BY id')
    .all(userId, phase).map(r => r.id);
}

function clearAnswers(userId, phase) {
  db.prepare('DELETE FROM answers WHERE user_id = ? AND phase = ?').run(userId, phase);
}

function clearAnswersForLesson(userId, lessonId) {
  db.prepare(`DELETE FROM answers WHERE user_id = ? AND phase = 'practice'
              AND question_id IN (SELECT id FROM questions WHERE lesson_id = ?)`).run(userId, lessonId);
}

// One row per practice lesson: questions, answered, right
function getLessonProgress(userId) {
  return db.prepare(`
    SELECT l.id, l.title,
           COUNT(DISTINCT q.id)                                           AS questions,
           COUNT(DISTINCT a.question_id)                                  AS answered,
           COUNT(DISTINCT CASE WHEN a.correct = 1 THEN a.question_id END) AS rightCount
    FROM lessons l
    LEFT JOIN questions q ON q.lesson_id = l.id
    LEFT JOIN answers   a ON a.question_id = q.id AND a.phase = 'practice' AND a.user_id = ?
    GROUP BY l.id ORDER BY l.id`).all(userId)
    .map(r => ({ id: r.id, title: r.title, questions: r.questions, answered: r.answered, right: r.rightCount }));
}

// ======================= Activities =======================

function addStep({ key, position, level, levelName, title, blurb, minutes }) {
  db.prepare('INSERT INTO steps (key, position, level, level_name, title, blurb, minutes) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(key, position, level, levelName, title, blurb, minutes);
}

function countSteps() {
  return db.prepare('SELECT COUNT(*) AS n FROM steps').get().n;
}

// Every activity, joined with THIS kid's progress on it (empty if not done yet)
function getSteps(userId) {
  return db.prepare(`
    SELECT s.key, s.position, s.level, s.level_name AS levelName, s.title, s.blurb, s.minutes,
           p.score, p.total, p.done_at AS doneAt
    FROM steps s LEFT JOIN step_progress p ON p.step_key = s.key AND p.user_id = ?
    ORDER BY s.position`).all(userId)
    .map(r => ({ ...r }));
}

// Saves a finished activity. Doing it again keeps the newest score.
function markStepDone(userId, key, score, total) {
  db.prepare(`INSERT INTO step_progress (user_id, step_key, score, total, done_at) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT(user_id, step_key) DO UPDATE SET score = excluded.score, total = excluded.total, done_at = excluded.done_at`)
    .run(userId, key, score, total, now());
}

// Clears one kid's answers, scores and pledge. Their profile stays.
function resetProgress(userId) {
  db.prepare('DELETE FROM answers WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM step_progress WHERE user_id = ?').run(userId);
  db.prepare("UPDATE users SET parent_checks = '[]', pledge_signed_at = NULL, last_step = NULL WHERE id = ?").run(userId);
}

// ======================= Events (for the admin page) =======================

function logEvent(userId, type, stepKey = null, score = null, total = null) {
  db.prepare('INSERT INTO events (user_id, type, step_key, score, total, at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(userId, type, stepKey, score, total, now());
}

// ======================= Settings =======================

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, value);
}

// ======================= Admin report =======================
// Only the admin routes call these. They read everyone's data, so they are never used for kids.

function adminUsers() {
  return db.prepare(`
    SELECT u.id, u.first_name AS firstName, u.last_name AS lastName, u.username,
           u.created_at AS createdAt, u.last_seen_at AS lastSeenAt,
           (SELECT COUNT(*) FROM step_progress p WHERE p.user_id = u.id) AS stepsDone
    FROM users u ORDER BY u.last_seen_at DESC`).all().map(r => ({ ...r }));
}

function adminStepProgress() {
  return db.prepare('SELECT user_id AS userId, step_key AS stepKey, score, total FROM step_progress').all().map(r => ({ ...r }));
}

function adminEvents() {
  return db.prepare(`
    SELECT e.user_id AS userId, e.type, e.step_key AS stepKey, e.score, e.total, e.at,
           u.first_name || ' ' || u.last_name AS name
    FROM events e JOIN users u ON u.id = e.user_id ORDER BY e.id`).all().map(r => ({ ...r }));
}

// How often each question is answered right, hardest first
function adminQuestionStats() {
  return db.prepare(`
    SELECT q.id, q.text, COUNT(a.id) AS answers, COALESCE(SUM(a.correct), 0) AS rightCount
    FROM questions q LEFT JOIN answers a ON a.question_id = q.id
    GROUP BY q.id HAVING COUNT(a.id) > 0
    ORDER BY 1.0 * SUM(a.correct) / COUNT(a.id)`).all()
    .map(r => ({ id: r.id, text: r.text, answers: r.answers, right: r.rightCount }));
}

module.exports = {
  createTables, isOldLayout, dropEverything,
  addUser, getUser, findUserByUsername, usernameTaken, touchUser, markIntroSeen, setLastStep,
  getParentChecks, setParentChecks, getPledge, signPledge,
  addSession, getSession, deleteSession,
  getLessons, getLesson, addLesson,
  getQuestionsForLesson, getAllQuestions, getQuestion, addQuestion, countQuestions,
  saveAnswer, getLessonScore, getQuizScore, getAnsweredIds, clearAnswers, clearAnswersForLesson, getLessonProgress,
  addStep, countSteps, getSteps, markStepDone, resetProgress,
  logEvent,
  getSetting, setSetting,
  adminUsers, adminStepProgress, adminEvents, adminQuestionStats
};
