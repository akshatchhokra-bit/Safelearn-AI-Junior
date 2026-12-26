// API: every conversation with the server lives here. Screens call these; they never use fetch directly.
// The login cookie goes along with every request by itself, so the server always knows who is asking.

async function getJSON(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Server said ' + res.status);
    err.status = res.status;    // 401 means "not logged in"
    throw err;
  }
  return data;
}

function post(url, body = {}) {
  return getJSON(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

// Profiles and login
export const register    = (firstName, lastName) => post('/api/register', { firstName, lastName });
export const login       = (username) => post('/api/login', { username });
export const logout      = ()         => post('/api/logout');
export const getMe       = ()         => getJSON('/api/me');
export const markIntroSeen = ()       => post('/api/me/intro-seen');

// Activities
export const getPath    = ()                  => getJSON('/api/path');
export const startStep  = (key)               => post(`/api/steps/${key}/start`);
export const finishStep = (key, score, total) => post(`/api/steps/${key}/done`, { score, total });

// Quizzes (phase is 'pre' or 'post') and practice lessons
export const getQuizState    = (phase)  => getJSON(`/api/quiz/${phase}`);
export const resetQuiz       = (phase)  => post(`/api/quiz/${phase}/reset`);
export const getLessons      = ()       => getJSON('/api/lessons');
export const getLesson       = (id)     => getJSON(`/api/lessons/${id}/questions`);
export const getLessonScore  = (id)     => getJSON(`/api/lessons/${id}/score`);
export const resetLesson     = (id)     => post(`/api/lessons/${id}/reset`);
export const sendAnswer      = (questionId, choice, phase = 'practice') => post('/api/answer', { questionId, choice, phase });

// Progress, Parent Corner, pledge
export const getProgress      = ()       => getJSON('/api/progress');
export const saveParentChecks = (checks) => post('/api/parent-checks', { checks });
export const signPledge       = ()       => post('/api/pledge');
export const resetProgress    = ()       => post('/api/reset-progress');

// Sample pictures for Train Your Bot (photos in public/samples/cats and public/samples/dogs)
export const getSamples = () => getJSON('/api/samples');

// Which picture files exist in public/images
export const getImages = () => getJSON('/api/images');

// Admin
export const adminLogin  = (password) => post('/api/admin/login', { password });
export const adminReport = ()         => getJSON('/api/admin/report');
