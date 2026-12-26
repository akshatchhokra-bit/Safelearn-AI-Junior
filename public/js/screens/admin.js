// ADMIN DASHBOARD: which activities work and which need fixing. Needs the admin password.
import { adminLogin, adminReport, logout } from '../api.js';
import { esc, go } from '../ui.js';

export async function render(app) {
  try {
    showReport(app, await adminReport());
  } catch (err) {
    if (err.status === 401) return showLogin(app);
    throw err;
  }
}

function showLogin(app) {
  app.innerHTML = `
    <section class="home">
      <form class="card form-card" id="form">
        <h2>Admin login</h2>
        <label>Admin password <input name="password" type="password" autocomplete="current-password" required></label>
        <p class="error-text" id="error" aria-live="polite"></p>
        <button class="btn btn-blue wide" type="submit">Log in</button>
        <a class="btn btn-outline wide" href="#welcome">Back to SafeLearn</a>
      </form>
    </section>`;
  const form = app.querySelector('#form');
  form.password.focus();
  form.onsubmit = async e => {
    e.preventDefault();
    try {
      await adminLogin(form.password.value);
      render(app);
    } catch (err) {
      app.querySelector('#error').textContent = err.message;
    }
  };
}

// Small helpers that turn numbers into text
const pct = n => (n === null ? '-' : Math.round(n * 100) + '%');
const mins = n => (n === null ? '-' : n < 1 ? 'under 1 min' : Math.round(n) + ' min');
const when = iso => (iso ? new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '-');
const score = p => (p ? `${p.score}/${p.total}` : '-');

const STATUS = {
  good: { word: 'Working well', css: 'good' },
  fix:  { word: 'Needs a look', css: 'bad' },
  wait: { word: 'Waiting for data', css: 'wait' }
};

const EVENT_WORDS = { register: 'made a profile', login: 'logged in', start: 'opened', finish: 'finished' };

function showReport(app, r) {
  const s = r.summary;
  app.innerHTML = `
    <header class="topbar">
      <span class="brand">SafeLearn admin</span>
      <nav class="topnav">
        <button class="nav-btn" id="refresh" type="button">Refresh</button>
        <a class="nav-btn" href="/api/admin/download">Download database</a>
        <button class="nav-btn" id="out" type="button">Log out</button>
      </nav>
    </header>
    <main class="page">
      <h1 class="page-title">How is SafeLearn doing?</h1>
      <div class="stat-row">
        ${stat(s.kids, 'kids signed up')}
        ${stat(s.activeThisWeek, 'active in the last 7 days')}
        ${stat(s.activitiesFinished, 'activities finished')}
        ${stat(s.avgGrowth === null ? '-' : (s.avgGrowth >= 0 ? '+' : '') + s.avgGrowth.toFixed(1),
               `average quiz growth (${s.growthKids} kids took both quizzes)`)}
      </div>

      <div class="card">
        <h2>Activities: what works and what doesn't</h2>
        <p class="muted small">Finish rate = kids who finished ÷ kids who opened it. An activity is judged after 3 kids open it.</p>
        <div class="table-wrap"><table>
          <thead><tr><th>Activity</th><th>Opened by</th><th>Finished by</th><th>Finish rate</th><th>Avg score</th><th>Avg time (planned)</th><th>Status</th></tr></thead>
          <tbody>
            ${r.activities.map(a => `
              <tr>
                <td><b>${a.title}</b></td>
                <td>${a.startedBy}</td>
                <td>${a.finishedBy}</td>
                <td>${pct(a.finishRate)}</td>
                <td>${pct(a.avgScore)}</td>
                <td>${mins(a.avgMinutes)} (${a.plannedMinutes} min)</td>
                <td><span class="status ${STATUS[a.status].css}">${STATUS[a.status].word}</span>
                    <span class="small muted">${a.notes.join('. ')}</span></td>
              </tr>`).join('')}
          </tbody>
        </table></div>
      </div>

      <div class="admin-grid">
        <div class="card">
          <h2>Hardest questions</h2>
          ${r.hardestQuestions.length ? r.hardestQuestions.map(q => `
            <div class="bar-row">
              <span class="bar-label">${esc(q.text)}</span>
              <div class="bar"><div style="width:${Math.round(100 * q.right / q.answers)}%;background:#B4501C"></div></div>
              <span class="bar-num">${Math.round(100 * q.right / q.answers)}%</span>
            </div>`).join('') : '<p class="muted">No answers yet.</p>'}
          <p class="muted small">% of answers that were right, across all quizzes and practice.</p>
        </div>
        <div class="card">
          <h2>Latest activity</h2>
          ${r.recent.length ? `<ul class="feed">${r.recent.map(e => `
            <li><b>${esc(e.name)}</b> ${EVENT_WORDS[e.type] || e.type}
              ${e.stepKey ? esc(titleOf(r, e.stepKey)) : ''}${e.total ? ` (${e.score}/${e.total})` : ''}
              <span class="muted small">${when(e.at)}</span></li>`).join('')}</ul>` : '<p class="muted">Nothing yet.</p>'}
        </div>
      </div>

      <div class="card">
        <h2>Kids</h2>
        <div class="table-wrap"><table>
          <thead><tr><th>Name</th><th>Username</th><th>Activities done</th><th>Warm-up quiz</th><th>Final quiz</th><th>Last seen</th></tr></thead>
          <tbody>
            ${r.kids.map(k => `
              <tr>
                <td>${esc(k.firstName)} ${esc(k.lastName)}</td>
                <td>${esc(k.username)}</td>
                <td>${k.stepsDone} of ${r.activities.length}</td>
                <td>${score(k.pre)}</td>
                <td>${score(k.post)}</td>
                <td>${when(k.lastSeenAt)}</td>
              </tr>`).join('') || '<tr><td colspan="6" class="muted">No kids yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>
    </main>`;

  app.querySelector('#refresh').onclick = () => render(app);
  app.querySelector('#out').onclick = async () => { await logout(); go('welcome'); };
}

function stat(value, label) {
  return `<div class="stat"><b>${value}</b><span>${label}</span></div>`;
}

function titleOf(report, key) {
  const a = report.activities.find(x => x.key === key);
  return a ? a.title : key;
}
