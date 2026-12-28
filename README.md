# Workout

Small phone apps for training plans: daily sessions, how-to drawings, timers and a progress log. Each installs from the browser, runs full screen and works offline.

Results are saved only in the browser on the phone. Nothing is sent anywhere, and no results are in this repository.

- `src/<plan>/plan.js`: exercises, sets and weeks
- `src/<plan>/guides.js`: how-to text and drawings
- `src/app.js`, `src/store.js`, `src/style.css`: shared by every plan
- `node build.js` writes one app per plan to `docs/<plan>/`

The Archivo font is under the SIL Open Font License, see `static/shared/archivo-license.txt`.
