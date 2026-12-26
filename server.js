// BACKEND: receives requests from the browser and answers them.
// It reads and writes ONLY the database (through db.js).
// Every kid route uses requireUser, which finds the logged-in kid from their cookie (req.user).
const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const auth = require('./auth');
const { requireUser, requireAdmin } = auth;

const app = express();
const PORT = process.env.PORT || 3000; // Railway picks the port and passes it in PORT
const PASS_MARK = 0.7; // 70%: below this, the app suggests practicing again

if (db.isOldLayout()) {
  console.error('This database was made by the older one-kid version of SafeLearn.');
  console.error('Fix: run  npm run seed -- --reset  (this erases old test answers), then  npm start');
  process.exit(1);
}
db.createTables(); // make sure the tables exist

// Online there's no terminal to run "npm run admin-password", so the password can come from
// the ADMIN_PASSWORD setting on Railway instead. Only its scrambled version is saved.
if (process.env.ADMIN_PASSWORD) db.setSetting('admin_password', auth.hashPassword(process.env.ADMIN_PASSWORD));

app.use(express.json()); // lets the server read JSON the browser sends
app.use(express.static(path.join(__dirname, 'public'))); // serves the page, CSS and JS files

// ======================= Register, log in, log out =======================

// New kid: first and last name -> a profile with the username first.last
app.post('/api/register', (req, res) => {
  const first = auth.cleanName(req.body.firstName);
  const last = auth.cleanName(req.body.lastName);
  if (!first || !last) return res.status(400).json({ error: 'Please type your first and last name using letters.' });

  const user = db.addUser(first, last, auth.uniqueUsername(first, last));
  db.logEvent(user.id, 'register');
  auth.startSession(res, user.id);
  console.log(`New profile: ${user.username}`);
  res.json(user);
});

// Returning kid: username only
app.post('/api/login', (req, res) => {
  const user = db.findUserByUsername(auth.normalizeUsername(req.body.username));
  if (!user) return res.status(404).json({ error: "We couldn't find that username. Check the spelling, like maya.lee" });
  db.logEvent(user.id, 'login');
  auth.startSession(res, user.id);
  res.json(user);
});

app.post('/api/logout', (req, res) => {
  auth.endSession(req, res);
  res.json({ ok: true });
});

// Who is logged in on this browser? (401 if nobody)
app.get('/api/me', requireUser, (req, res) => {
  res.json(req.user);
});

app.post('/api/me/intro-seen', requireUser, (req, res) => {
  db.markIntroSeen(req.user.id);
  res.json({ ok: true });
});

// ======================= Activities =======================

app.get('/api/path', requireUser, (req, res) => {
  res.json(stepsWithStatus(req.user));
});

// The kid opened an activity: remember it, so they can pick up where they left off
app.post('/api/steps/:key/start', requireUser, (req, res) => {
  const step = stepsWithStatus(req.user).find(s => s.key === req.params.key);
  if (!step) return res.status(404).json({ error: 'No such activity' });
  if (step.status === 'locked') return res.status(403).json({ error: step.lockedReason });
  db.setLastStep(req.user.id, step.key);
  db.logEvent(req.user.id, 'start', step.key);
  res.json({ ok: true });
});

// An activity is finished: save it with its score
app.post('/api/steps/:key/done', requireUser, (req, res) => {
  const step = db.getSteps(req.user.id).find(s => s.key === req.params.key);
  if (!step) return res.status(404).json({ error: 'No such activity' });
  const { score = null, total = null } = req.body;
  db.markStepDone(req.user.id, step.key, score, total);
  db.logEvent(req.user.id, 'finish', step.key, score, total);
  console.log(`${req.user.username} finished ${step.title} (${score ?? '-'} / ${total ?? '-'})`);
  res.json(stepsWithStatus(req.user));
});

// The rules for which activities are open:
//   1. The warm-up quiz is always open (it comes first).
//   2. After it, the 6 missions in the middle are all open, in any order.
//   3. The final quiz opens when all 6 missions are done.
// One unfinished activity is marked 'next': the one the kid opened last, or else the first one not done.
function stepsWithStatus(user) {
  const steps = db.getSteps(user.id);
  const warmup = steps[0], final = steps.at(-1);
  const missions = steps.slice(1, -1);

  const isOpen = s => s === warmup || !!warmup.doneAt && (s !== final || missions.every(m => m.doneAt));
  const notDone = steps.filter(s => !s.doneAt && isOpen(s));
  const next = notDone.find(s => s.key === user.lastStep) || notDone[0];

  return steps.map(s => ({
    ...s,
    status: s.doneAt ? 'done' : s === next ? 'next' : isOpen(s) ? 'open' : 'locked',
    lockedReason: s === final ? 'Finish all 6 missions first' : 'Do the warm-up quiz first'
  }));
}

// ======================= Quizzes =======================

// The questions (no answer key), plus which ones this kid already answered,
// so a quiz that was stopped halfway picks up where it left off
app.get('/api/quiz/:phase', requireUser, (req, res) => {
  if (!['pre', 'post'].includes(req.params.phase)) return res.status(400).json({ error: 'Unknown quiz' });
  const score = db.getQuizScore(req.user.id, req.params.phase);
  res.json({ questions: db.getAllQuestions(), answeredIds: db.getAnsweredIds(req.user.id, req.params.phase), right: score.right });
});

// Start a quiz over (deletes this kid's answers for that quiz)
app.post('/api/quiz/:phase/reset', requireUser, (req, res) => {
  if (!['pre', 'post'].includes(req.params.phase)) return res.status(400).json({ error: 'Unknown quiz' });
  db.clearAnswers(req.user.id, req.params.phase);
  res.json({ ok: true });
});

// ======================= Practice lessons =======================

app.get('/api/lessons', requireUser, (req, res) => {
  res.json(db.getLessons());
});

app.get('/api/lessons/:id/questions', requireUser, (req, res) => {
  const lesson = db.getLesson(Number(req.params.id));
  if (!lesson) return res.status(404).json({ error: 'No such lesson' });
  res.json({ lesson, questions: db.getQuestionsForLesson(lesson.id) });
});

app.get('/api/lessons/:id/score', requireUser, (req, res) => {
  res.json(db.getLessonScore(req.user.id, Number(req.params.id)));
});

app.post('/api/lessons/:id/reset', requireUser, (req, res) => {
  db.clearAnswersForLesson(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});

// ======================= Answers =======================

// The kid answers a question. The server checks the key, saves it, replies right or wrong.
// phase: 'practice' (lessons), 'pre' (warm-up quiz) or 'post' (final quiz)
app.post('/api/answer', requireUser, (req, res) => {
  const { questionId, choice, phase = 'practice' } = req.body;
  if (!['practice', 'pre', 'post'].includes(phase)) return res.status(400).json({ error: 'Unknown phase' });
  const q = db.getQuestion(Number(questionId));
  if (!q) return res.status(404).json({ error: 'No such question' });

  const correct = Number(choice) === q.answer;
  db.saveAnswer(req.user.id, q.id, Number(choice), correct, phase);
  res.json({ correct, explain: q.explain });
});

// ======================= My Progress and Parent Corner =======================

app.get('/api/progress', requireUser, (req, res) => {
  const id = req.user.id;
  const steps = stepsWithStatus(req.user);
  res.json({
    pre: db.getQuizScore(id, 'pre'),
    post: db.getQuizScore(id, 'post'),
    steps,
    lessons: db.getLessonProgress(id),
    pick: pickNext(steps),
    minutes: steps.filter(s => s.doneAt).reduce((sum, s) => sum + s.minutes, 0),
    pledgeSignedAt: db.getPledge(id),
    parentChecks: db.getParentChecks(id)
  });
});

// ADAPTIVE RULE: what should the kid do next?
// 1. A finished activity scored under 70% -> practice it again
//    (not the quizzes, and not Train Your Bot, whose 'score' is how many pictures were used)
// 2. Otherwise, the activity marked 'next'
// 3. Otherwise, everything is done
function pickNext(steps) {
  const weak = steps.find(s => s.doneAt && s.total > 0 && s.score / s.total < PASS_MARK && !['pre', 'post', 'train'].includes(s.key));
  if (weak) return { key: weak.key, title: weak.title, reason: 'practice',
    message: `You got ${weak.score} of ${weak.total} in "${weak.title}". Try it again to become a pro.` };

  const next = steps.find(s => s.status === 'next');
  if (next) return { key: next.key, title: next.title, reason: 'next',
    message: `Your next mission is "${next.title}". It takes about ${next.minutes} minutes.` };

  return { key: null, title: 'All done!', reason: 'done', message: 'You finished every mission. Amazing work!' };
}

app.post('/api/parent-checks', requireUser, (req, res) => {
  const list = Array.isArray(req.body.checks) ? req.body.checks.filter(Number.isInteger) : [];
  db.setParentChecks(req.user.id, list);
  res.json({ ok: true });
});

app.post('/api/pledge', requireUser, (req, res) => {
  res.json({ pledgeSignedAt: db.signPledge(req.user.id) });
});

// Parent Corner: start over (only this kid's work is erased)
app.post('/api/reset-progress', requireUser, (req, res) => {
  db.resetProgress(req.user.id);
  console.log(`${req.user.username} started over`);
  res.json({ ok: true });
});

// ======================= Sample pictures =======================

// Lists the photos in public/samples/cats and public/samples/dogs (for Train Your Bot)
app.get('/api/samples', requireUser, (req, res) => {
  const list = folder => {
    const dir = path.join(__dirname, 'public', 'samples', folder);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
      .filter(name => /\.(jpe?g|png|webp)$/i.test(name))
      .map(name => `/samples/${folder}/${encodeURIComponent(name)}`);
  };
  res.json({ cats: list('cats'), dogs: list('dogs') });
});

// ======================= Images =======================

// Lists every picture in public/images (and its folders), like "logo.png" or "detective/fox-snow.jpg".
// Screens show a picture only if its file is really there; otherwise they show a plain fallback.
app.get('/api/images', (req, res) => {
  const root = path.join(__dirname, 'public', 'images');
  const found = [];
  const walk = (dir, prefix) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(dir, entry.name), prefix + entry.name + '/');
      else if (/\.(jpe?g|png|webp|gif|svg)$/i.test(entry.name)) found.push(prefix + entry.name);
    }
  };
  walk(root, '');
  res.json(found);
});

// ======================= Admin =======================

app.post('/api/admin/login', (req, res) => {
  if (!db.getSetting('admin_password')) {
    return res.status(503).json({ error: 'No admin password yet. In the terminal run: npm run admin-password -- yourPassword' });
  }
  if (!auth.checkAdminPassword(req.body.password)) {
    // Wait 1 second before saying no, so guessing many passwords is slow
    return setTimeout(() => res.status(401).json({ error: 'Wrong password' }), 1000);
  }
  auth.startSession(res, null, true);
  res.json({ ok: true });
});

app.get('/api/admin/report', requireAdmin, (req, res) => {
  res.json(adminReport());
});

// Turns the raw diary (events) and scores into answers to "what works and what doesn't?"
function adminReport() {
  const users = db.adminUsers();
  const progress = db.adminStepProgress();
  const events = db.adminEvents();
  const steps = db.getSteps(0); // user 0 doesn't exist, so this is just the list of activities
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const activities = steps.map(step => {
    const starts = events.filter(e => e.type === 'start' && e.stepKey === step.key);
    const finishes = progress.filter(p => p.stepKey === step.key);
    const startedBy = new Set(starts.map(e => e.userId)).size;
    const finishedBy = finishes.length;

    // Average score (Train Your Bot's number is pictures, not right answers, so it is skipped)
    const scored = finishes.filter(p => p.total > 0 && step.key !== 'train');
    const avgScore = scored.length ? scored.reduce((sum, p) => sum + p.score / p.total, 0) / scored.length : null;

    // Minutes from opening to finishing: pair each finish with the last start before it
    const durations = [];
    events.filter(e => e.type === 'finish' && e.stepKey === step.key).forEach(f => {
      const start = starts.filter(s => s.userId === f.userId && s.at <= f.at).at(-1);
      if (start) durations.push((new Date(f.at) - new Date(start.at)) / 60000);
    });
    const avgMinutes = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null;

    const finishRate = startedBy ? Math.min(1, finishedBy / startedBy) : null;
    return { key: step.key, title: step.title, plannedMinutes: step.minutes,
             startedBy, finishedBy, finishRate, avgScore, avgMinutes, ...health(step, startedBy, finishRate, avgScore, avgMinutes) };
  });

  // Growth: final quiz minus warm-up quiz, for kids who did both
  const scoreOf = (userId, key) => progress.find(p => p.userId === userId && p.stepKey === key);
  const growth = users.map(u => [scoreOf(u.id, 'pre'), scoreOf(u.id, 'post')])
    .filter(([pre, post]) => pre && post).map(([pre, post]) => post.score - pre.score);

  return {
    summary: {
      kids: users.length,
      activeThisWeek: users.filter(u => u.lastSeenAt && u.lastSeenAt >= weekAgo).length,
      activitiesFinished: progress.length,
      avgGrowth: growth.length ? growth.reduce((a, b) => a + b, 0) / growth.length : null,
      growthKids: growth.length
    },
    activities,
    hardestQuestions: db.adminQuestionStats().slice(0, 5),
    kids: users.map(u => ({ ...u, pre: scoreOf(u.id, 'pre') || null, post: scoreOf(u.id, 'post') || null })),
    recent: events.slice(-25).reverse()
  };
}

// Is an activity working? Needs at least 3 kids before it judges.
function health(step, startedBy, finishRate, avgScore, avgMinutes) {
  if (startedBy < 3) return { status: 'wait', notes: ['Not enough kids yet (needs 3)'] };
  const notes = [];
  if (finishRate < 0.6) notes.push('Many kids stop before finishing');
  if (avgScore !== null && avgScore < 0.6) notes.push('Low scores: may be too hard or unclear');
  if (avgMinutes !== null && avgMinutes > step.minutes * 2) notes.push('Takes much longer than planned');
  return notes.length ? { status: 'fix', notes } : { status: 'good', notes: ['Working well'] };
}

// ======================= Start =======================

app.listen(PORT, () => {
  console.log(`SafeLearn is running on port ${PORT} (on this computer: http://localhost:${PORT})`);
  const lessons = db.getLessons().length, questions = db.countQuestions(), steps = db.countSteps();
  console.log(`Database has ${lessons} lessons, ${questions} questions and ${steps} activities`);
  if (!lessons || !questions || !steps) console.log('Some tables are empty. Stop the server and run: npm run seed');
  if (!db.getSetting('admin_password')) console.log('Admin page is off until you run: npm run admin-password -- yourPassword');
})
// If port 3000 is busy, an old server is still running. Say so clearly instead of crashing.
.on('error', err => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use: an old SafeLearn server is probably still running.`);
    console.error('Fix: run  npm run free-port  and then  npm start');
    process.exit(1);
  }
  throw err;
});
