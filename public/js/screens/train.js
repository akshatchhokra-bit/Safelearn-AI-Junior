// TRAIN YOUR BOT: kids teach Sparky cats vs dogs with real pictures, then test it.
import { finishStep, getSamples } from '../api.js';
import { header, icon, nextStepLink } from '../ui.js';
import { loadBrain, teach, guess, forget } from '../brain.js';
import { fileToImage, urlToImage } from '../picture.js';

const GOAL = 10;      // pictures per group for full brain power
const MINIMUM = 3;    // fewest pictures per group before Sparky can train

export function render(app) {
  const groups = { cat: [], dog: [] };   // the <img> elements the kid added
  let trained = false;

  app.innerHTML = `
    ${header({ title: 'Level 2 · Train Your Bot', badge: `<span class="pill green">${icon('lock', 16, '#1F7A4D', 2.2)} Pictures stay on this computer</span>` })}
    <main class="page train-layout">
      <section>
        <h1 class="page-title">Teach your bot cats vs. dogs</h1>
        <p class="muted big">Add at least ${GOAL} pictures to each group. More pictures = a smarter bot.</p>
        <div class="buckets">
          ${bucket('cat', 'Cats', '#2457D6')}
          ${bucket('dog', 'Dogs', '#B4501C')}
        </div>
        <p class="error-text" id="error" aria-live="polite"></p>
      </section>

      <aside class="card bot-panel">
        <div class="bot-face">${icon('sparky', 70, '#2457D6', 1.5)}</div>
        <h2>Sparky</h2>
        <p class="muted" id="bot-msg" aria-live="polite">Show me more pictures so I can learn.</p>
        <div class="meter-label"><span>Brain power</span><span id="power-num">0%</span></div>
        <div class="meter"><div id="power-bar" style="width:0%"></div></div>
        <div id="train-action"><button class="btn btn-blue wide" id="train" type="button">Train Sparky!</button></div>
        <div id="test" hidden>
          <h3>Test Sparky</h3>
          <p class="muted">Add a picture Sparky has never seen.</p>
          <label class="btn btn-outline wide">Choose a test picture<input type="file" accept="image/*" id="test-file" hidden></label>
          <div id="test-result"></div>
        </div>
        <div class="tip"><b>How it works:</b> Sparky looks for patterns, like ear shape and nose size. It only knows what you show it!</div>
      </aside>
    </main>`;

  const $ = sel => app.querySelector(sel);
  const showError = text => ($('#error').textContent = text);

  // ---------- Adding pictures ----------

  function addPicture(label, img) {
    if (trained) return showError('Sparky is already trained. Press "Start over" to teach it again.');
    groups[label].push(img);
    const thumb = img.cloneNode();
    thumb.className = 'thumb';
    thumb.alt = label + ' picture';
    $(`#thumbs-${label}`).appendChild(thumb);
    showError('');
    update();
  }

  // "Add photos": pick pictures from this computer
  app.querySelectorAll('.file-input').forEach(input => {
    input.onchange = async () => {
      for (const file of input.files) {
        try { addPicture(input.dataset.label, await fileToImage(file)); }
        catch (err) { showError(err.message); }
      }
      input.value = '';
    };
  });

  // "Sample pictures": photos saved in public/samples/cats and public/samples/dogs
  app.querySelectorAll('.samples').forEach(btn => {
    btn.onclick = async () => {
      const label = btn.dataset.label;
      const samples = await getSamples();
      const urls = samples[label + 's'];
      if (!urls.length) return showError(`No sample pictures yet. Put some ${label} photos in the public/samples/${label}s folder, or use Add photos.`);
      for (const url of urls) addPicture(label, await urlToImage(url));
      btn.disabled = true;
    };
  });

  // ---------- Brain power and Sparky's message ----------

  function update() {
    const cats = groups.cat.length, dogs = groups.dog.length;
    $('#count-cat').textContent = `${cats} pictures`;
    $('#count-dog').textContent = `${dogs} pictures`;
    const power = trained ? 100 : Math.min(90, Math.round(((Math.min(cats, GOAL) + Math.min(dogs, GOAL)) / (GOAL * 2)) * 90));
    $('#power-num').textContent = power + '%';
    $('#power-bar').style.width = power + '%';
    if (!trained) {
      $('#bot-msg').textContent = cats >= GOAL && dogs >= GOAL ? 'I have enough pictures. Press Train!'
        : cats >= MINIMUM && dogs >= MINIMUM ? 'I can train now, but more pictures will make me smarter.'
        : 'Show me more pictures so I can learn.';
    }
  }

  // ---------- Training ----------

  $('#train').onclick = async () => {
    if (groups.cat.length < MINIMUM || groups.dog.length < MINIMUM) {
      return showError(`Add at least ${MINIMUM} cat and ${MINIMUM} dog pictures first.`);
    }
    const btn = $('#train');
    btn.disabled = true;
    btn.textContent = 'Loading Sparky\'s brain...';
    try {
      await loadBrain();
      forget();
      btn.textContent = 'Learning...';
      for (const label of ['cat', 'dog']) groups[label].forEach(img => teach(img, label));
      trained = true;
      const total = groups.cat.length + groups.dog.length;
      const steps = await finishStep('train', total, GOAL * 2);
      $('#bot-msg').textContent = `I learned from ${total} pictures. Try to trick me!`;
      $('#test').hidden = false;
      $('#train-action').innerHTML = `${nextStepLink(steps)}<button class="btn btn-outline wide" id="restart" type="button">Start over</button>`;
      $('#restart').onclick = () => render(app);
      update();
    } catch (err) {
      showError(err.message);
      btn.disabled = false;
      btn.textContent = 'Train Sparky!';
    }
  };

  // ---------- Testing ----------

  $('#test-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const img = await fileToImage(file);
    const result = await guess(img);
    img.className = 'thumb big';
    $('#test-result').innerHTML = `<p class="guess">"It's a ${result.label}!" <span>${result.sure}% sure</span></p>`;
    $('#test-result').prepend(img);
  };
}

// One group box: title, count, thumbnails, and the 2 ways to add pictures
function bucket(label, title, color) {
  return `
    <div class="card bucket">
      <div class="row-between"><h2>${title}</h2><b id="count-${label}" style="color:${color}">0 pictures</b></div>
      <div class="thumbs" id="thumbs-${label}"></div>
      <div class="bucket-buttons">
        <label class="btn btn-outline">Add photos<input class="file-input" data-label="${label}" type="file" accept="image/*" multiple hidden></label>
        <button class="btn btn-sand samples" data-label="${label}" type="button">Sample pictures</button>
      </div>
    </div>`;
}
