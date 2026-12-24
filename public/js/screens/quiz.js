// QUIZ: the warm-up quiz (before the missions) and the final quiz (after).
// Same questions both times, so the difference shows how much the kid learned.
// No right/wrong is shown during the warm-up, so it doesn't teach the answers early.
// Every answer is saved right away, so if the kid stops halfway, the quiz picks up where it left off.
import { getQuizState, resetQuiz, sendAnswer, finishStep, signPledge, getProgress } from '../api.js';
import { header, sparky, nextStepLink } from '../ui.js';

export async function render(app, phase) {
  const isFinal = phase === 'post';
  let state = await getQuizState(phase);
  if (state.answeredIds.length >= state.questions.length) {
    await resetQuiz(phase);               // finished before: this is a fresh try
    state = { ...state, answeredIds: [], right: 0 };
  }
  const questions = state.questions;
  let index = questions.findIndex(q => !state.answeredIds.includes(q.id)); // first question not answered yet
  let right = state.right;
  const resumed = index > 0;

  function showQuestion() {
    const q = questions[index];
    app.innerHTML = `
      ${header({ title: isFinal ? 'Level 3 · Final quiz' : 'Level 1 · Warm-up quiz', badge: `Question ${index + 1} of ${questions.length}` })}
      <main class="page narrow">
        ${sparky(resumed && index === state.answeredIds.length
          ? `Welcome back! You already answered ${index} questions. Let's keep going.`
          : index === 0
            ? (isFinal ? "Last quiz! Let's see how much you learned." : "Let's see what you already know. No pressure, just do your best!")
            : 'Pick the answer you think is right.')}
        <div class="card quiz-card">
          <h2>${q.text}</h2>
          <div class="choices">
            ${q.options.map((o, i) => `<button class="choice" data-i="${i}">${o}</button>`).join('')}
          </div>
          <p class="feedback" aria-live="polite"></p>
        </div>
      </main>`;

    app.querySelectorAll('.choice').forEach(btn => {
      btn.onclick = async () => {
        app.querySelectorAll('.choice').forEach(b => (b.disabled = true));
        const result = await sendAnswer(q.id, Number(btn.dataset.i), phase);
        if (result.correct) right++;
        if (isFinal) {
          // In the final quiz, show what was right and why
          const fb = app.querySelector('.feedback');
          fb.textContent = (result.correct ? 'Yes! ' : 'Not quite. ') + result.explain;
          fb.classList.toggle('wrong', !result.correct);
          setTimeout(nextQuestion, 1800);
        } else {
          nextQuestion();
        }
      };
    });
  }

  async function nextQuestion() {
    index++;
    if (index < questions.length) return showQuestion();
    const steps = await finishStep(phase, right, questions.length);
    isFinal ? showFinalResult(steps) : showWarmupResult(steps);
  }

  function showWarmupResult(steps) {
    app.innerHTML = `
      ${header({ title: 'Level 1 · Warm-up quiz', badge: 'Done!' })}
      <main class="page narrow">
        ${sparky(`Thanks! You got ${right} of ${questions.length}. Now all 6 missions are open. After them, you'll take this quiz again and see how much you grew.`)}
        <div class="actions">${nextStepLink(steps)}</div>
      </main>`;
  }

  async function showFinalResult(steps) {
    const signed = !!(await getProgress()).pledgeSignedAt;
    app.innerHTML = `
      ${header({ title: 'Level 3 · Final quiz', badge: 'Done!' })}
      <main class="page narrow">
        ${sparky(`You got ${right} of ${questions.length}! Now make it official with the AI safety pledge.`)}
        <div class="card pledge-card">
          <h2>My AI safety pledge</h2>
          <p>I will keep my info private, check what AI tells me, and ask a grown-up when something feels wrong.</p>
          <button class="btn btn-outline" id="pledge" ${signed ? 'disabled' : ''}>${signed ? 'Pledge signed!' : 'Sign my pledge'}</button>
        </div>
        <div class="actions">${nextStepLink(steps)}</div>
      </main>`;
    app.querySelector('#pledge').onclick = async e => {
      await signPledge();
      e.target.textContent = 'Pledge signed!';
      e.target.disabled = true;
    };
  }

  showQuestion();
}
