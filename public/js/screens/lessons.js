// PRACTICE: the lesson list, and one lesson's questions with right/wrong feedback.
import { getLessons, getLesson, getLessonScore, resetLesson, sendAnswer } from '../api.js';
import { header } from '../ui.js';

export async function render(app, id) {
  return id ? showLesson(app, id) : showList(app);
}

async function showList(app) {
  const lessons = await getLessons();
  app.innerHTML = `
    ${header({ title: 'Practice' })}
    <main class="page narrow">
      <h1 class="page-title">Practice quizzes</h1>
      <p class="muted big">Extra questions for each topic. Answer as many times as you like.</p>
      ${lessons.map(l => `
        <a class="lesson" href="#lessons/${l.id}">
          <span class="level-tag">Level ${l.level}</span>
          <h2>${l.title}</h2>
          <p class="muted">${l.description}</p>
        </a>`).join('')}
      <p class="small muted center">${lessons.length} lessons loaded from the safelearn database</p>
    </main>`;
}

async function showLesson(app, id) {
  const { lesson, questions } = await getLesson(id);
  app.innerHTML = `
    ${header({ back: '#lessons', backLabel: 'All practice', title: lesson.title, badge: '<span class="pill blue" id="score"></span>' })}
    <main class="page narrow">
      <p class="muted big">${lesson.description}</p>
      <div id="questions"></div>
      <div class="actions"><button class="btn btn-outline" id="reset" type="button">Start over</button></div>
    </main>`;

  const box = app.querySelector('#questions');
  questions.forEach(q => box.appendChild(questionCard(app, lesson.id, q)));
  app.querySelector('#reset').onclick = async () => { await resetLesson(lesson.id); showLesson(app, id); };
  showScore(app, lesson.id);
}

function questionCard(app, lessonId, q) {
  const card = document.createElement('div');
  card.className = 'card question';
  card.innerHTML = `
    <b>${q.text}</b>
    <div class="choices">${q.options.map((o, i) => `<button class="choice" data-i="${i}" type="button">${o}</button>`).join('')}</div>
    <p class="feedback" aria-live="polite"></p>`;
  const buttons = card.querySelectorAll('.choice');
  buttons.forEach(btn => {
    btn.onclick = async () => {
      buttons.forEach(b => (b.disabled = true));
      const result = await sendAnswer(q.id, Number(btn.dataset.i), 'practice');
      const fb = card.querySelector('.feedback');
      fb.textContent = (result.correct ? 'Yes! ' : 'Not quite. ') + result.explain;
      fb.classList.toggle('wrong', !result.correct);
      showScore(app, lessonId);
    };
  });
  return card;
}

async function showScore(app, lessonId) {
  const s = await getLessonScore(lessonId);
  app.querySelector('#score').textContent = `Score: ${s.right}/${s.total}`;
}
