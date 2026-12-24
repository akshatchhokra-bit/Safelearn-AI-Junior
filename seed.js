// ONE-TIME SETUP: puts the starter lessons, questions and learning-path steps into the database.
// Run it with:  npm run seed            (only fills tables that are empty)
//          or:  npm run seed -- --reset (deletes every table and profile, then starts fresh)
// After this, the app reads everything from the database. This file is not used while the app runs.
const db = require('./db');

// The starter lessons
const lessons = [
  { id: 1, title: "Where's the AI?", description: "Spot the AI in everyday things.", level: 1 },
  { id: 2, title: "Train Your Bot", description: "Teach Sparky cats vs dogs.", level: 1 },
  { id: 3, title: "Bot Detective", description: "Catch Sparky's mistakes.", level: 2 },
  { id: 4, title: "Trust Meter", description: "Trust it, check it, or don't trust it?", level: 2 },
];

// The starter questions. answer = which option is right (0 = first, 1 = second)
const questions = [
  { lessonId: 1, text: "Which one uses AI?",
    options: ["A light switch", "A voice assistant"], answer: 1,
    explain: "A voice assistant learned to understand speech from lots of examples." },
  { lessonId: 1, text: "How does an AI learn?",
    options: ["From lots of examples", "It already knows everything"], answer: 0,
    explain: "AI learns patterns from examples, just like you learn from practice." },
  { lessonId: 1, text: "Which of these is NOT AI?",
    options: ["A video app suggesting shows", "A plain calculator"], answer: 1,
    explain: "A calculator follows fixed rules. It never learns from examples." },
  { lessonId: 2, text: "To teach Sparky cats vs dogs, what do you give it?",
    options: ["Pictures of cats and dogs", "A list of rules"], answer: 0,
    explain: "Sparky learns by looking at many labeled pictures." },
  { lessonId: 2, text: "What happens if you only show Sparky orange cats?",
    options: ["It knows every cat", "It may not recognize black cats"], answer: 1,
    explain: "AI only knows what it saw. Different examples make it smarter." },
  { lessonId: 3, text: "If an AI says it is 95% sure, is it always right?",
    options: ["Yes", "No, it can still be wrong"], answer: 1,
    explain: "Being sure is not the same as being right. Always check!" },
  { lessonId: 3, text: "Sparky calls a cartoon cat a dog. Why?",
    options: ["It only learned from real photos", "Sparky is broken"], answer: 0,
    explain: "Cartoons look different from the photos Sparky trained on." },
  { lessonId: 4, text: "A chatbot asks for your home address. What do you do?",
    options: ["Tell it", "Don't share it and tell a grown-up"], answer: 1,
    explain: "Never share private information with a chatbot." },
  { lessonId: 4, text: "A chatbot says a mushroom from the park is safe to eat. What do you do?",
    options: ["Eat it", "Check with a grown-up expert first"], answer: 1,
    explain: "AI can be wrong. Check important things with a real expert." },
];

// The 8 activities. key = which screen it opens. blurb = what the kid will do, in one line.
const steps = [
  { key: 'pre',       position: 1, level: 1, levelName: 'Meet AI',       title: 'Warm-up quiz',        minutes: 5,
    blurb: 'Answer 9 quick questions. Just do your best!' },
  { key: 'meetai',    position: 2, level: 1, levelName: 'Meet AI',       title: "Where's the AI?",     minutes: 10,
    blurb: 'Tap the things around you that use AI.' },
  { key: 'beai',      position: 3, level: 1, levelName: 'Meet AI',       title: 'Be the AI',           minutes: 10,
    blurb: 'Learn a pattern from examples, like an AI does.' },
  { key: 'train',     position: 4, level: 2, levelName: 'Build AI',      title: 'Train Your Bot',      minutes: 15,
    blurb: 'Teach Sparky to tell cats from dogs.' },
  { key: 'detective', position: 5, level: 2, levelName: 'Build AI',      title: 'Bot Detective',       minutes: 10,
    blurb: "Catch Sparky's mistakes." },
  { key: 'trust',     position: 6, level: 3, levelName: 'Use AI safely', title: 'Trust Meter',         minutes: 10,
    blurb: 'Should you trust what a chatbot says?' },
  { key: 'privacy',   position: 7, level: 3, levelName: 'Use AI safely', title: 'Privacy Shield',      minutes: 10,
    blurb: 'Pick what must stay private.' },
  { key: 'post',      position: 8, level: 3, levelName: 'Use AI safely', title: 'Final quiz + pledge', minutes: 5,
    blurb: 'Show what you learned and earn your pledge.' },
];

if (process.argv.includes('--reset')) {
  db.dropEverything();
  console.log('Deleted every table (all profiles and answers are gone)');
}
if (db.isOldLayout()) {
  console.error('This database is from the older one-kid version. Run:  npm run seed -- --reset');
  process.exit(1);
}
db.createTables();

// Fills one table, but only if it's empty
function fill(name, count, rows, add) {
  if (count() === 0) {
    rows.forEach(add);
    console.log(`Added ${rows.length} ${name}`);
  } else {
    console.log(`${name} table already has ${count()} rows. Skipped.`);
  }
}

fill('lessons',   () => db.getLessons().length, lessons,   db.addLesson);
fill('questions', db.countQuestions,             questions, db.addQuestion);
fill('steps',     db.countSteps,                 steps,     db.addStep);
