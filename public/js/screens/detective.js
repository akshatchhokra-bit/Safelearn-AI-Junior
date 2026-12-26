// BOT DETECTIVE: Sparky makes guesses. The kid decides: right, or a mistake?
// These 4 cases show the mistakes a bot trained only on bright cat and dog photos really makes.
// If the kid trained their own Sparky on this visit, they can also test it with their own tricky pictures.
import { finishStep } from '../api.js';
import { header, icon, picture, sparky, nextStepLink } from '../ui.js';
import { isTrained, guess } from '../brain.js';
import { fileToImage } from '../picture.js';

const CASES = [
  { label: 'A cartoon cat drawing', photo: 'detective/cartoon-cat.jpg', picture: ['cat', '#B4501C', '#FFF1E6'], guess: 'dog', sure: 71, wrong: true,
    why: 'Sparky only learned from photos, never drawings. AI gets confused by things it was never shown.' },
  { label: 'A dog in a dark room', photo: 'detective/dark-dog.jpg', picture: ['dog', '#C9CBDA', '#3A3E58'], guess: 'cat', sure: 64, wrong: true,
    why: 'Every dog picture Sparky learned from was bright. AI can only be as good as its training pictures.' },
  { label: 'A fluffy orange cat', photo: 'detective/orange-cat.jpg', picture: ['cat', '#E07A2F', '#E8EEFF'], guess: 'cat', sure: 93, wrong: false,
    why: 'This looks a lot like the cats Sparky trained on, so Sparky got it right.' },
  { label: 'A fox in the snow', photo: 'detective/fox-snow.jpg', picture: ['cat', '#D9622B', '#F4F7FB'], guess: 'dog', sure: 88, wrong: true,
    why: 'Sparky only knows cats and dogs, so it HAS to pick one, and it still sounded very sure. AI can sound confident and be totally wrong.' }
];

export function render(app) {
  let index = 0;     // which case
  let caught = 0;    // mistakes the kid caught
  let judged = 0;    // cases the kid judged correctly

  function showCase() {
    const c = CASES[index];
    const [shape, ink, bg] = c.picture;
    app.innerHTML = `
      ${header({ title: 'Level 2 · Bot Detective', badge: `<span class="caught">Mistakes caught: ${caught}</span>` })}
      <main class="page">
        <div class="row-between"><h1 class="page-title">Can you trick Sparky?</h1><b class="muted">Case ${index + 1} of ${CASES.length}</b></div>
        <div class="case-layout">
          <div class="card case-picture">
            ${picture(c.photo, c.label, 'picture-tile', `<div class="picture-tile" style="background:${bg}">${icon(shape, 130, ink, 1.3)}</div>`)}
            <b>${c.label}</b>
            <span class="muted">Real answer is hidden until you decide</span>
          </div>
          <div class="case-side">
            <div class="says-box">
              <span class="label">SPARKY SAYS</span>
              <span class="says">"It's a ${c.guess}!"</span>
              <div class="meter-label"><span>How sure Sparky is</span><span>${c.sure}%</span></div>
              <div class="meter white"><div style="width:${c.sure}%"></div></div>
            </div>
            <div id="decide">
              <button class="btn btn-green wide" data-pick="right" type="button">Sparky got it right</button>
              <button class="btn btn-peach wide" data-pick="wrong" type="button">I caught a mistake!</button>
            </div>
          </div>
        </div>
        <div class="tip"><b>Detective tip:</b> sounding sure is not the same as being right. Big AI tools make mistakes like this too.</div>
      </main>`;

    app.querySelectorAll('[data-pick]').forEach(btn => {
      btn.onclick = () => decide(btn.dataset.pick === 'wrong');
    });
  }

  async function decide(kidSaysWrong) {
    const c = CASES[index];
    const kidIsRight = kidSaysWrong === c.wrong;
    if (kidIsRight) judged++;
    if (kidIsRight && c.wrong) caught++;
    const verdict = kidIsRight ? (c.wrong ? 'Nice catch, Detective!' : 'Correct, Sparky was right!')
                               : (c.wrong ? 'Sparky fooled you this time' : 'Actually, Sparky was right');
    const isLast = index === CASES.length - 1;
    let after = `<button class="btn btn-blue wide" id="next" type="button">Next case</button>`;
    if (isLast) {
      const steps = await finishStep('detective', judged, CASES.length);
      after = nextStepLink(steps);
    }
    app.querySelector('.caught').textContent = `Mistakes caught: ${caught}`;
    app.querySelector('#decide').innerHTML = `
      <div class="verdict ${kidIsRight ? 'good' : 'bad'}">
        <h3>${verdict}</h3>
        <p><b>Why?</b> ${c.why}</p>
      </div>
      ${after}
      ${isLast && isTrained() ? ownTest() : ''}`;
    const next = app.querySelector('#next');
    if (next) next.onclick = () => { index++; showCase(); };
    const file = app.querySelector('#own-file');
    if (file) file.onchange = testOwnPicture;
  }

  // Extra: try to trick the Sparky the kid trained
  function ownTest() {
    return `
      <div class="card own-test">
        <h3>Now trick YOUR Sparky</h3>
        <p class="muted">Pick a tricky picture: a drawing, a fox, a dark photo...</p>
        <label class="btn btn-outline wide">Choose a picture<input type="file" accept="image/*" id="own-file" hidden></label>
        <div id="own-result"></div>
      </div>`;
  }

  async function testOwnPicture(e) {
    const file = e.target.files[0];
    if (!file) return;
    const img = await fileToImage(file);
    const result = await guess(img);
    img.className = 'thumb big';
    const box = app.querySelector('#own-result');
    box.innerHTML = `<p class="guess">"It's a ${result.label}!" <span>${result.sure}% sure</span></p>`;
    box.prepend(img);
  }

  showCase();
}
