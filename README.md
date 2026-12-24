# SafeLearn AI Junior

A web app where kids (age 9 and under) learn AI safely: they train a real AI model, catch its mistakes,
and learn when to trust a chatbot. Each kid has their own profile. Everything is saved in one SQLite database, `db/safelearn.db`.

## Run it
1. `npm install` (once)
2. `npm run seed` (fills empty tables with the starter lessons, questions and activities; safe to run again)
3. `npm run admin-password -- yourPassword` (once, turns on the admin page)
4. `npm start`, then open http://localhost:3000

Train Your Bot downloads its AI model from the internet the first time, so that screen needs a connection.

| Command | What it does |
| --- | --- |
| `npm start` | Runs the app |
| `npm run seed` | Fills empty tables with the starter data in seed.js |
| `npm run seed -- --reset` | Deletes every table (all profiles too), then starts fresh |
| `npm run admin-password -- yourPassword` | Sets the admin password (8+ characters) |
| `npm run free-port` | Stops an old server stuck on port 3000 |

## Profiles and login
- New kid: types first and last name. Their username is `first.last` (like `maya.lee`). If it's taken, a number is added (`maya.lee2`).
- Returning kid: types the username, then answers "Are you Maya Lee?" before going in.
- The browser only keeps a random token in a cookie. The server looks up WHO owns that token on every request,
  and every query uses that kid's id. The browser never sends a user id, so one kid can't load another kid's data.
- There is no password for kids, so anyone who knows a username can log in as that kid.

## Activities
1. Warm-up quiz: always open.
2. Six missions: all open after the warm-up, in any order.
3. Final quiz + pledge: opens after all 6 missions.

## Screens (address after #)
| Address | Screen | File |
| --- | --- | --- |
| #welcome | Welcome: make a profile or log in | screens/home.js |
| #intro | How it works (shown once after making a profile) | screens/intro.js |
| #path | My missions: one card per activity, "Do this next" | screens/path.js |
| #step/pre, #step/post | Warm-up and final quiz (+ pledge). Picks up where the kid stopped | screens/quiz.js |
| #step/meetai | Where's the AI? | screens/meetai.js |
| #step/beai | Be the AI | screens/beai.js |
| #step/train | Train Your Bot (real AI: TensorFlow.js) | screens/train.js, brain.js, picture.js |
| #step/detective | Bot Detective | screens/detective.js |
| #step/trust | Trust Meter | screens/trust.js |
| #step/privacy | Privacy Shield | screens/privacy.js |
| #progress | My Progress: before/after, badges, next mission, pledge | screens/progress.js |
| #parent | Parent Corner (this kid only) | screens/parent.js |
| #lessons | Practice quizzes | screens/lessons.js |
| #admin | Admin dashboard (needs the admin password) | screens/admin.js |

Shared browser files: `js/main.js` (picks the screen, sends logged-out kids to Welcome), `js/api.js` (talks to the server),
`js/ui.js` (top bar, Sparky, headers, icons).
Server files: `server.js` (routes), `auth.js` (usernames, login cookie, admin password), `db.js` (all SQL).

## Database tables
| Table | Holds |
| --- | --- |
| lessons, questions, steps | the course content (the same for everyone) |
| users | each kid: name, username, last activity opened, pledge date, Parent Corner checkboxes |
| sessions | who is logged in on which browser (token -> user) |
| answers | every answer a kid clicks, with their user_id |
| step_progress | which activities each kid finished, with the score |
| events | diary for the admin page: register, login, start, finish |
| settings | the admin password (salt + hash, never the real password) |

## Admin dashboard: how "working or not" is decided
For each activity: how many kids opened it, how many finished, average score, average minutes.
After 3 kids open it, it is marked **Needs a look** if fewer than 60% finish, the average score is under 60%,
or it takes more than twice the planned time. Otherwise **Working well**.

## Sample pictures (optional)
Put about 10 cat photos in `public/samples/cats` and 10 dog photos in `public/samples/dogs`.
Then the "Sample pictures" buttons in Train Your Bot load them. Write down where each photo came from.

## Prove you understand it
- [ ] Make two profiles. Find both in the users table, and find each one's answers by user_id.
- [ ] Why does the server read the kid from the cookie instead of letting the browser send its user id?
- [ ] Quit the warm-up quiz after 3 questions, log out, log back in. Why does it continue at question 4?
- [ ] Change the 0.6 in `health()` in server.js to 0.8. What changes on the admin page?
