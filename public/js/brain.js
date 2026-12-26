// SPARKY'S BRAIN: a real AI model that runs in the browser (TensorFlow.js).
// - MobileNet: a model Google already trained on over a million photos. It turns a picture into
//   1,024 numbers that describe it (an "embedding"). We reuse what it learned: "transfer learning".
// - KNN classifier: compares a new picture's numbers to the kid's examples, and the 3 closest vote.
// The libraries and model download from the internet the first time, then the browser caches them.

const LIBRARIES = [
  'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js',
  'https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js',
  'https://cdn.jsdelivr.net/npm/@tensorflow-models/knn-classifier@1.2.6/dist/knn-classifier.min.js'
];

let net = null;         // MobileNet
let classifier = null;  // the KNN classifier the kid trains

// Adds a <script> tag and waits for it to load
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const tag = document.createElement('script');
    tag.src = src;
    tag.onload = resolve;
    tag.onerror = () => reject(new Error('Could not download the AI model. Check the internet connection.'));
    document.head.appendChild(tag);
  });
}

// Load once, the first time Sparky is needed
export async function loadBrain() {
  if (net) return;
  for (const src of LIBRARIES) await loadScript(src);   // in order: tf first
  await window.tf.setBackend('webgl');                  // do the math on the graphics chip (much faster)
  await window.tf.ready();                              // if that's not possible, TensorFlow uses the regular processor
  net = await window.mobilenet.load({ version: 2, alpha: 0.5 }); // the small, fast MobileNet: plenty for cats vs dogs
  classifier = window.knnClassifier.create();
}

// True if the math runs on the graphics chip. If not, learning works but is slower.
export function usesGraphicsChip() {
  return window.tf.getBackend() === 'webgl';
}

// Waits for the next screen refresh, so the page can update between pictures instead of freezing
export function breathe() {
  return window.tf.nextFrame();
}

// Teach Sparky one picture. label is 'cat' or 'dog'
export function teach(img, label) {
  const features = net.infer(img, true);   // true = give me the 1,024 numbers, not a label
  classifier.addExample(features, label);  // the classifier keeps its own copy
  features.dispose();                      // free the memory
}

// Sparky guesses a picture: { label: 'cat', sure: 67 }
export async function guess(img) {
  const features = net.infer(img, true);
  const result = await classifier.predictClass(features, 3); // the 3 nearest examples vote
  features.dispose();
  return { label: result.label, sure: Math.round(result.confidences[result.label] * 100) };
}

// Trained = has seen both cats and dogs
export function isTrained() {
  return !!classifier && classifier.getNumClasses() === 2;
}

// Forget everything (start training over)
export function forget() {
  if (classifier) classifier.clearAllClasses();
}
