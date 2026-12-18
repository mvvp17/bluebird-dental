# Bluebird Dental (v1.0.0)

Created by **Emily Yim**.

A cozy 2D chibi dental clinic browser game built with plain HTML5 Canvas, CSS3, and Web Audio API — no build step, frameworks, or copyrighted audio required.

## Features
- **Automatic Local Saving (`localStorage`)** — coins, hearts, Clinic Star level, unlocked room themes, bracket shapes, Smile Album snapshots (up to 24), and music/SFX preferences persist across page reloads.
- **5 Visit Types on a 12-Tooth Symmetrical Arch:**
  - *Checkup* (Suction & Rinse -> Ultrasonic Scaler -> Quick Row Whitener)
  - *Checkup + Cavities* (includes gentle-tap Cavity Drill & pearly UV resin filling)
  - *Orthodontic Braces* (Bonding Glue -> Cute Brackets -> Auto-closing Color Wheel + tooth-to-tooth stretching bands + favorite color tip bonus)
  - *Root Canal* (X-Ray toggle `X` -> Micro-Drill -> Pink Pulp Removal -> Seal & Fill)
  - *Extraction + Implant* (Numb swollen red gum -> Patient sleeps `zZz` -> Forceps -> Titanium Post + Pearly Crown)
- **3 Built-In Original Music Tracks** (Sunny, Cozy Lofi, Bossa Cafe) + independent Music & SFX volume sliders + custom `.mp3` loader.
- **Customize Shop & Smile Album** — unlock 4 Clinic Room Themes and 4 Cute Bracket Shapes; pin finished smile Polaroids to the waiting room corkboard.
- **Waiting Room Interactions** — Ring Bell for one-by-one arrivals, Tip Jar, plus clickable background details (Fish Tank, Water Dispenser, Teddy Bear basket).
- **Credits & Feedback Modal** — includes creator attribution, feedback note copy button, optional Google Form link slot, and a safe two-step Reset Progress option.

## File Map
```text
index.html            # Page markup, Welcome SVG logo, HUD, modals, script tags
style.css             # Pastel theme CSS variables, responsive desktop/mobile layout
manifest.webmanifest  # Lets mobile players pin the game to their home screen
js/
  config.js           # Themes, brackets, names, rewards, feedback URL setting
  storage.js          # Safe localStorage load / save / reset wrapper
  audio.js            # Web Audio synth music loops, SFX, custom MP3 playback
  gameplay.js         # Clinic state, patient generator, 12-tooth procedure logic
  renderer.js         # Canvas 2D lobby, chibis, mouth/teeth, tools & tubing
  ui.js               # Modals, Color Wheel, Shop, Smile Album, Credits, audio popover
  main.js             # App startup, pointer/touch/keyboard input, animation loop
```

## How to Publish on GitHub Pages (Free)
1. Create a new public repository on GitHub named `bluebird-dental`.
2. Upload all files from this folder (keeping the `js/` subfolder intact).
3. Go to **Settings → Pages → Build and deployment**.
4. Choose **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.
5. After ~1 minute, your game will be live at `https://<your-username>.github.io/bluebird-dental/`.

## How to Publish on itch.io (Best for Players)
1. Re-zip the contents of this folder so `index.html` is at the top level of the `.zip` (you can also upload `bluebird-dental-release.zip` directly!).
2. On **itch.io**, click **Upload new project**.
3. Set **Kind of project** to **HTML**.
4. Upload the `.zip` and check **This file will be played in the browser**.
5. Set viewport dimensions to around **`1060 × 620`** (or enable fullscreen button) and publish.

## Adding Your Google Form Feedback Link
1. Open `js/config.js`.
2. Find `META.feedbackUrl: ''`.
3. Paste your new Bluebird Dental Google Form URL between the quotes, save, and push to GitHub / re-upload to itch.io. The **Open Feedback Form** button appears automatically inside **Credits & Feedback**.
