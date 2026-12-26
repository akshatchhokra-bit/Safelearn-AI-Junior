# SafeLearn AI Junior

A website that teaches kids (9 and under) how AI works and how to use it safely.
Kids train a real AI to tell cats from dogs, catch its mistakes, and learn what never to tell a chatbot.

I made this for my TSA Software Development project.

## What kids do
1. **Warm-up quiz**: see what they already know
2. **6 missions** (any order): Where's the AI?, Be the AI, Train Your Bot, Bot Detective, Trust Meter, Privacy Shield
3. **Final quiz + pledge**: see how much they learned

Each kid logs in with a username (like `maya.lee`), and their progress saves automatically.
Parents can check in with the Parent Corner. I can see which activities work and which don't on an admin page.

## How to run it
You need [Node.js](https://nodejs.org) (version 24 or newer).

```
npm install
npm run seed
npm run admin-password -- yourPassword
npm start
```

Then open http://localhost:3000. The admin page is at http://localhost:3000/#admin.
(`npm start` also runs the seed, so new tables get filled automatically.)

## Putting it online (Railway)
1. Push the code to GitHub.
2. On Railway: **New Project → Deploy from GitHub repo** → pick this repo.
3. Add a **Volume** to the service, mounted at `/data` (this keeps the database when the app restarts).
4. Add these **Variables**: `DB_PATH=/data/safelearn.db`, `ADMIN_PASSWORD=` (a password you choose), `NODE_ENV=production`. To change the admin password later, change `ADMIN_PASSWORD`; Railway restarts the app with the new one.
5. **Settings → Networking → Generate Domain** to get the public link.

To look at the data: open `/#admin` on the live site, or click **Download database** there and open the file in VS Code with the SQLite Viewer extension.

## How it's built
- **Front end:** HTML, CSS and JavaScript (`public` folder). Each screen has its own file in `public/js/screens`.
- **Back end:** Node.js with Express (`server.js`). It checks who's logged in and saves everything.
- **Database:** SQLite (`db.js`). Lessons, questions, kids' profiles and answers all live here.
- **The AI:** TensorFlow.js with MobileNet and a KNN classifier (`brain.js`). It runs in the browser, so kids' pictures never leave their computer.

## Sample pictures
To give Train Your Bot ready-made photos, put cat pictures in `public/samples/cats` and dog pictures in `public/samples/dogs`.
