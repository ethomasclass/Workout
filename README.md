# BEAST 30

Body Beast style training, rebuilt for **one bench and a pair of adjustable dumbbells**,
with every session engineered to finish in **30 minutes or less**.

Open `index.html` — that's it. No build step, no server, no account. Works offline,
and installs to a phone home screen as a standalone app.

## What's in it

**17 pre-built workouts** across the three classic phases:

| Phase | Sessions | Character |
|---|---|---|
| **Build** (wks 1–3) | Chest & Tris, Back & Bis, Legs, Shoulders, Total Body | Progressive loading, higher volume |
| **Bulk** (wks 4–9) | Chest, Back, Arms, Legs, Shoulders | Force sets, drop sets, multi sets |
| **Beast** (wks 10–12) | Tempo Chest & Tris, Tempo Back & Bis, Tempo Legs, Cardio & Abs, Total Body | 4-2-4 tempo work and dumbbell conditioning |
| **Extras** | Core 10, Arm Blaster 10 | Ten-minute finishers |

The Body Beast set structures are all here — single, progressive, super, giant, combo,
force, drop, multi and tempo sets — with the barbell, pull-up bar and cable work swapped
for dumbbell or bodyweight equivalents that hit the same muscle.

Durations are computed from the actual prescription (reps × tempo + transitions + rest),
not guessed, and every session is verified to land at 30 minutes or under including a
3-minute warm-up.

## Exercise coaching

Every one of the **55 exercises** carries a written description — how to set up and execute
it, plus the single cue that matters most for that lift. The cue shows on the card while
you are working; tapping any exercise (in the workout preview, or "How to do it" mid-set)
opens the full description along with your best set for that lift.

## Water and protein

A **Fuel** tab tracks the other half of the job. Daily water and protein targets with
one-tap quick adds (a glass, a bottle, a shake), a running total against goal, today's log
with per-entry undo, and a seven-day bar chart for each. Water is stored in millilitres and
shown in oz or ml to match your weight units; protein is grams. Goals are editable and
default to 100 oz of water and 150 g of protein.

## Tracking

- Log **weight and reps for every set** as you go; the weight carries forward to the
  remaining sets of that exercise, and to the next time you do it.
- "Last time: 45 lb × 12" sits under each exercise so you know what to beat.
- Automatic **rest timer** between rounds with a countdown ring, +15s and skip.
- **History** — every session, every set, total volume and elapsed time.
- **Stats** — personal bests per lift with an estimated 1RM, total volume moved, week streak.
- lb / kg, export and import your data as JSON.

Everything is stored in `localStorage` on the device. Nothing leaves it, and there is no
network call anywhere in the app — so export from Settings before you clear your browser.

## Files

```
index.html   app shell
styles.css   Body Beast green-on-black glass UI
data.js      the workout library, exercise reference + duration model
app.js       session engine, timers, storage, all views
sw.js        offline cache
```

## Single-file build

`./build-single-file.sh` inlines the CSS and JS into `dist/beast30.html` — one
self-contained file you can AirDrop to a phone, email to yourself, or drop on any host.

## Running it

- **Locally:** open `index.html` directly, or `python3 -m http.server` from this folder
  (a server is needed for the offline service worker to register).
- **Live on GitHub Pages:** in this repo, **Settings → Pages → Source: Deploy from a
  branch**, pick branch `claude/body-beast-workout-app-ga7az2` and folder `/ (root)`, then
  Save. A minute later the app is at **https://ethomasclass.github.io/Workout/** — bookmark
  that on your phone. Every push to the branch redeploys it.
- **Install it on your phone:** open the Pages URL, then Android Chrome → menu → *Install
  app*, or iOS Safari → Share → *Add to Home Screen*. You get an icon, a standalone window
  with no browser chrome, and full offline use — the app never needs the network once loaded.

## Building an Android APK (optional)

Installing as a PWA above covers most of what an APK gives you. If you want a real
installable package (or a Play Store listing), wrap the live site in a Trusted Web Activity
with [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) — `android/twa-manifest.json`
is pre-filled for this repo's Pages URL. On a machine with the Android SDK and a JDK:

```sh
npm install -g @bubblewrap/cli
cd android
bubblewrap build          # signs with ./android.keystore, emits app-release-signed.apk
```

The first run offers to download the Android SDK and generate a signing key for you. The
result is a thin wrapper that loads the same site, so updates ship by pushing here — no new
APK needed unless the icon or package details change.

## Loading guidance

Pick a weight where the **last two reps of the target are genuinely hard**. When you hit
the top of the range on every round, go up one plate setting next session. Build earns the
volume, Bulk chases the weight, Beast pulls the load back roughly 40% and lets tempo do
the work.

Not affiliated with or endorsed by Beachbody. This is a personal training template
inspired by the Body Beast structure.
