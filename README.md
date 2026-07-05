# History Quest / Misión Historia

A bilingual (EN/ES) history learning game for kids — play it here:

**https://felipexgutierrez.github.io/history-quest/**

Six quests — History of Chile, The World Wars, The Catholic Church, The Roman
Empire, History of Spain and History of Fiji — with 18 lessons and ~190
questions across five question types (multiple choice, true/false,
fill-the-blank, order-the-events, match-the-dates). XP and day-streak tracking,
sound effects, procedural Gregorian chant music, and an "Ask Sir Otto" chat
after each lesson.

All content is strictly factual: dates and events that historians broadly agree
on, written in kid-friendly neutral language, fact-checked against reference
sources.

## Completely free to run

Sir Otto's chat is **offline** — it answers from the facts inside the game
itself ([otto.js](otto.js)). No API keys, no Claude tokens, no server. The
whole game is static files.

## Install on iPhone

Open the site in Safari → Share → **Add to Home Screen**. It installs like an
app (own icon, full screen). Progress is saved on the device (localStorage);
when you finish all lessons of a quest, a "Play this quest again" button
appears — it resets that quest but keeps your XP.

## Files

- `index.html` — the app (Design Components format from claude.ai Design)
- `support.js` — the dc-runtime that renders it (loads React from unpkg)
- `lessons.js` — all lesson/question data (`window.HQ_DATA`)
- `otto.js` — Sir Otto's offline chat brain
- `manifest.webmanifest`, `sw.js`, `icon-*.png` — PWA install + offline cache

## Run locally

```
python -m http.server 4173
# open http://localhost:4173/
```
