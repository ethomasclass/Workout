/* ---------------------------------------------------------------
   BEAST 30 — workout library
   Body Beast style training, modified for one bench + adjustable
   dumbbells, every session engineered to run 30 minutes or less.

   Block model
     type    : single | progressive | super | giant | combo | force
               | drop | multi | tempo | circuit
     rounds  : how many times the exercise group is repeated
     rest    : seconds of rest after each round
     exercises[]:
       reps  : number, or array of length `rounds` (per-round targets)
       unit  : 'reps' (default) or 'sec'
       pace  : seconds per rep, used only for the time estimate
       each  : true when reps are per side
--------------------------------------------------------------- */

const WARMUP = {
  minutes: 3,
  moves: [
    'Arm circles + shoulder rolls — 30 sec',
    'Bodyweight squat to stand — 10 reps',
    'Push-up (slow) — 8 reps',
    'Light dumbbell press + row — 10 reps each',
    'Hip hinge / good morning — 10 reps'
  ]
};

const PHASES = [
  { id: 'build', name: 'Build',  tag: 'Weeks 1–3',  blurb: 'Higher volume, progressive loading. Build the base and dial in form.' },
  { id: 'bulk',  name: 'Bulk',   tag: 'Weeks 4–9',  blurb: 'Heavy force, drop and multi sets. This is where size gets made.' },
  { id: 'beast', name: 'Beast',  tag: 'Weeks 10–12',blurb: 'Slow tempo work and dumbbell cardio to cut while holding strength.' },
  { id: 'extra', name: 'Extras', tag: 'Add-ons',    blurb: '10-minute finishers. Bolt one onto any session you have time for.' }
];

const SET_TYPES = {
  single:      { label: 'Single Set',      hint: 'Straight sets. Rest, then repeat.' },
  progressive: { label: 'Progressive Set', hint: 'Add weight every round as the reps drop.' },
  super:       { label: 'Super Set',       hint: 'Two moves back to back. Rest only at the end of the round.' },
  giant:       { label: 'Giant Set',       hint: 'Three moves back to back. No rest until the round is done.' },
  combo:       { label: 'Combo Set',       hint: 'Two movements welded into one continuous rep.' },
  force:       { label: 'Force Set',       hint: 'Heavy. Last 2 reps are 5-second negatives — fight the weight down.' },
  drop:        { label: 'Drop Set',        hint: 'Go to failure, drop the weight, go again. No rest between drops.' },
  multi:       { label: 'Multi Set',       hint: 'Same muscle, three angles, zero rest between them.' },
  tempo:       { label: 'Tempo Set',       hint: '4 sec up, 2 sec hold, 4 sec down. Light weight, brutal.' },
  circuit:     { label: 'Circuit',         hint: 'Keep moving. Short rest, high heart rate.' }
};

const WORKOUTS = [
  /* ------------------------------ BUILD ------------------------------ */
  {
    id: 'build-chest-tris', phase: 'build', name: 'Build: Chest & Tris',
    focus: 'Chest · Triceps',
    blurb: 'Progressive pressing into fly work, finished with a triceps giant set.',
    blocks: [
      { type: 'progressive', rounds: 5, rest: 45, exercises: [
        { name: 'DB Chest Press', reps: [15, 12, 8, 8, 8], note: 'Add weight each round. Hold the last load for the final three.' }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'Incline DB Fly', reps: 12, note: 'Bench at 30–45°. Soft elbows, stretch the chest.' },
        { name: 'Incline DB Press', reps: 12 }
      ]},
      { type: 'giant', rounds: 2, rest: 45, exercises: [
        { name: 'Close-Grip DB Press', reps: 12 },
        { name: 'Lying DB Skull Crusher', reps: 12 },
        { name: 'DB Kickback', reps: 15 }
      ]}
    ]
  },
  {
    id: 'build-back-bis', phase: 'build', name: 'Build: Back & Bis',
    focus: 'Back · Biceps',
    blurb: 'Row-heavy pulling, then a three-move curl finisher.',
    blocks: [
      { type: 'progressive', rounds: 5, rest: 45, exercises: [
        { name: 'DB Bent-Over Row', reps: [15, 12, 8, 8, 8], note: 'Flat back, pull to the hip, squeeze a beat at the top.' }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'One-Arm DB Row', reps: 12, each: true, note: 'Knee and hand on the bench.' },
        { name: 'DB Pullover', reps: 12, note: 'Lie across or along the bench, one dumbbell, deep stretch.' }
      ]},
      { type: 'giant', rounds: 2, rest: 45, exercises: [
        { name: 'DB Curl', reps: 12 },
        { name: 'Hammer Curl', reps: 12 },
        { name: 'Concentration Curl', reps: 12, each: true }
      ]}
    ]
  },
  {
    id: 'build-legs', phase: 'build', name: 'Build: Legs',
    focus: 'Quads · Hams · Glutes · Calves',
    blurb: 'Goblet squat ladder, hinge/lunge pairing, unilateral giant set.',
    blocks: [
      { type: 'progressive', rounds: 5, rest: 60, exercises: [
        { name: 'Goblet Squat', reps: [15, 12, 10, 10, 10], note: 'Chest tall, elbows inside the knees, full depth.' }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'DB Reverse Lunge', reps: 10, each: true },
        { name: 'DB Romanian Deadlift', reps: 12, note: 'Push the hips back, dumbbells scrape the thighs.' }
      ]},
      { type: 'giant', rounds: 2, rest: 45, exercises: [
        { name: 'Bench Step-Up', reps: 10, each: true },
        { name: 'Bulgarian Split Squat', reps: 10, each: true, note: 'Rear foot on the bench.' },
        { name: 'DB Calf Raise', reps: 20 }
      ]}
    ]
  },
  {
    id: 'build-shoulders', phase: 'build', name: 'Build: Shoulders',
    focus: 'Delts · Traps',
    blurb: 'Press ladder, raise super set, rear-delt and trap giant set.',
    blocks: [
      { type: 'progressive', rounds: 5, rest: 45, exercises: [
        { name: 'Seated DB Shoulder Press', reps: [15, 12, 8, 8, 8], note: 'Bench upright, back supported.' }
      ]},
      { type: 'super', rounds: 3, rest: 40, exercises: [
        { name: 'Lateral Raise', reps: 12, note: 'Lead with the elbows, stop at shoulder height.' },
        { name: 'Front Raise', reps: 12 }
      ]},
      { type: 'giant', rounds: 2, rest: 45, exercises: [
        { name: 'Bent-Over Rear Delt Fly', reps: 15 },
        { name: 'DB Upright Row', reps: 12 },
        { name: 'DB Shrug', reps: 15, note: 'Hold the squeeze for two counts.' }
      ]}
    ]
  },
  {
    id: 'build-total-body', phase: 'build', name: 'Build: Total Body',
    focus: 'Full body',
    blurb: 'Compound combos — the highest bang-for-minute session in the program.',
    blocks: [
      { type: 'combo', rounds: 3, rest: 60, exercises: [
        { name: 'DB Squat to Press (Thruster)', reps: 12, note: 'One rep = squat + press. Drive with the legs.' },
        { name: 'Renegade Row', reps: 10, each: true, note: 'Hex dumbbells or set them flat. Hips square.' }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'DB Deadlift', reps: 12 },
        { name: 'DB Bent-Over Row', reps: 12 }
      ]},
      { type: 'giant', rounds: 2, rest: 45, exercises: [
        { name: 'Push-Up', reps: 15 },
        { name: 'Chest-Supported Incline Row', reps: 12, note: 'Chest on the incline bench.' },
        { name: 'DB Reverse Lunge', reps: 10, each: true }
      ]}
    ]
  },

  /* ------------------------------ BULK ------------------------------ */
  {
    id: 'bulk-chest', phase: 'bulk', name: 'Bulk: Chest',
    focus: 'Chest',
    blurb: 'Straight sets, a heavy force set, then flys and a push-up multi set.',
    blocks: [
      { type: 'single', rounds: 3, rest: 60, exercises: [
        { name: 'Flat DB Press', reps: [15, 12, 8] }
      ]},
      { type: 'force', rounds: 3, rest: 60, exercises: [
        { name: 'Incline DB Press', reps: 8, pace: 4, note: 'Heavy. Last two reps: 5-second negatives.' }
      ]},
      { type: 'progressive', rounds: 3, rest: 45, exercises: [
        { name: 'DB Fly', reps: [12, 10, 8] }
      ]},
      { type: 'multi', rounds: 2, rest: 45, exercises: [
        { name: 'Close-Grip Push-Up', reps: 12 },
        { name: 'Push-Up', reps: 12 },
        { name: 'Incline Push-Up (hands on bench)', reps: 15, note: 'Go to failure if 15 is easy.' }
      ]}
    ]
  },
  {
    id: 'bulk-back', phase: 'bulk', name: 'Bulk: Back',
    focus: 'Back · Rear delts',
    blurb: 'Heavy rows front-loaded, pullovers and a posterior-chain multi set to close.',
    blocks: [
      { type: 'single', rounds: 3, rest: 60, exercises: [
        { name: 'DB Bent-Over Row', reps: [15, 12, 8] }
      ]},
      { type: 'force', rounds: 3, rest: 60, exercises: [
        { name: 'Chest-Supported Incline Row', reps: 8, pace: 4, note: 'Heavy. Last two reps: 5-second negatives.' }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'DB Pullover', reps: 12 },
        { name: 'One-Arm DB Row', reps: 12, each: true }
      ]},
      { type: 'multi', rounds: 2, rest: 45, exercises: [
        { name: 'DB Deadlift', reps: 12 },
        { name: 'DB Shrug', reps: 15 },
        { name: 'Bent-Over Rear Delt Fly', reps: 15 }
      ]}
    ]
  },
  {
    id: 'bulk-arms', phase: 'bulk', name: 'Bulk: Arms',
    focus: 'Biceps · Triceps',
    blurb: 'Antagonist super sets, a true drop set, and a three-angle finisher.',
    blocks: [
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'DB Curl', reps: 12 },
        { name: 'Close-Grip DB Press', reps: 12 }
      ]},
      { type: 'force', rounds: 3, rest: 60, exercises: [
        { name: 'Hammer Curl', reps: 8, pace: 4 },
        { name: 'Overhead DB Triceps Extension', reps: 8, pace: 4, note: 'Both hands, one dumbbell. Elbows tight.' }
      ]},
      { type: 'drop', rounds: 2, rest: 60, exercises: [
        { name: 'DB Curl (drop)', reps: 8, pace: 4, note: 'To failure, drop ~30%, 8 more, drop again, 8 more. Log the top weight.' },
        { name: 'Skull Crusher (drop)', reps: 8, pace: 4, note: 'Same pattern — two drops, no rest.' }
      ]},
      { type: 'multi', rounds: 2, rest: 45, exercises: [
        { name: 'Concentration Curl', reps: 12, each: true },
        { name: 'DB Kickback', reps: 15 },
        { name: 'Bench Dip', reps: 15, note: 'Hands on the bench, heels on the floor.' }
      ]}
    ]
  },
  {
    id: 'bulk-legs', phase: 'bulk', name: 'Bulk: Legs',
    focus: 'Quads · Hams · Glutes',
    blurb: 'Loaded squats, split-squat force work, hinge super set, glute/calf finisher.',
    blocks: [
      { type: 'single', rounds: 3, rest: 60, exercises: [
        { name: 'DB Squat', reps: [15, 12, 10] }
      ]},
      { type: 'force', rounds: 3, rest: 50, exercises: [
        { name: 'Bulgarian Split Squat', reps: 8, each: true, pace: 4 }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'DB Romanian Deadlift', reps: 12 },
        { name: 'Bench Step-Up', reps: 10, each: true }
      ]},
      { type: 'multi', rounds: 2, rest: 45, exercises: [
        { name: 'Goblet Sumo Squat', reps: 15 },
        { name: 'Bench Hip Thrust', reps: 15, note: 'Shoulders on the bench, dumbbell across the hips.' },
        { name: 'DB Calf Raise', reps: 20 }
      ]}
    ]
  },
  {
    id: 'bulk-shoulders', phase: 'bulk', name: 'Bulk: Shoulders',
    focus: 'Delts · Traps',
    blurb: 'Press, Arnold force set, raises, and a trap-heavy multi set.',
    blocks: [
      { type: 'single', rounds: 3, rest: 60, exercises: [
        { name: 'Seated DB Shoulder Press', reps: [15, 12, 8] }
      ]},
      { type: 'force', rounds: 3, rest: 60, exercises: [
        { name: 'Arnold Press', reps: 8, pace: 4, note: 'Rotate from palms-in to palms-out on the way up.' }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'Lateral Raise', reps: 12 },
        { name: 'Bent-Over Rear Delt Fly', reps: 12 }
      ]},
      { type: 'multi', rounds: 2, rest: 45, exercises: [
        { name: 'DB Upright Row', reps: 12 },
        { name: 'Front Raise', reps: 12 },
        { name: 'DB Shrug', reps: 15 }
      ]}
    ]
  },

  /* ------------------------------ BEAST ------------------------------ */
  {
    id: 'beast-tempo-chest-tris', phase: 'beast', name: 'Beast: Tempo Chest & Tris',
    focus: 'Chest · Triceps',
    blurb: '4-2-4 tempo. Drop to roughly 60% of your Bulk weight — it will still burn.',
    blocks: [
      { type: 'tempo', rounds: 3, rest: 60, exercises: [
        { name: 'DB Chest Press', reps: 8, tempo: '4-2-4' }
      ]},
      { type: 'tempo', rounds: 3, rest: 60, exercises: [
        { name: 'Incline DB Press', reps: 8, tempo: '4-2-4' }
      ]},
      { type: 'tempo', rounds: 2, rest: 45, exercises: [
        { name: 'DB Fly', reps: 8, tempo: '4-2-4' },
        { name: 'Lying DB Skull Crusher', reps: 8, tempo: '4-2-4' }
      ]}
    ]
  },
  {
    id: 'beast-tempo-back-bis', phase: 'beast', name: 'Beast: Tempo Back & Bis',
    focus: 'Back · Biceps',
    blurb: 'Slow pulling. Every rep owned top to bottom.',
    blocks: [
      { type: 'tempo', rounds: 3, rest: 50, exercises: [
        { name: 'DB Bent-Over Row', reps: 8, tempo: '4-2-4' }
      ]},
      { type: 'tempo', rounds: 3, rest: 50, exercises: [
        { name: 'One-Arm DB Row', reps: 8, each: true, tempo: '4-2-4' }
      ]},
      { type: 'tempo', rounds: 2, rest: 45, exercises: [
        { name: 'DB Pullover', reps: 8, tempo: '4-2-4' },
        { name: 'DB Curl', reps: 8, tempo: '4-2-4' }
      ]}
    ]
  },
  {
    id: 'beast-tempo-legs', phase: 'beast', name: 'Beast: Tempo Legs',
    focus: 'Legs',
    blurb: 'Time under tension for the lower body. Expect shaky quads.',
    blocks: [
      { type: 'tempo', rounds: 3, rest: 75, exercises: [
        { name: 'Goblet Squat', reps: 8, tempo: '4-2-4' }
      ]},
      { type: 'tempo', rounds: 3, rest: 60, exercises: [
        { name: 'DB Romanian Deadlift', reps: 8, tempo: '4-2-4' }
      ]},
      { type: 'tempo', rounds: 2, rest: 45, exercises: [
        { name: 'Bulgarian Split Squat', reps: 6, each: true, tempo: '4-2-4' },
        { name: 'DB Calf Raise', reps: 12, tempo: '3-2-3' }
      ]}
    ]
  },
  {
    id: 'beast-cardio-abs', phase: 'beast', name: 'Beast: Cardio & Abs',
    focus: 'Conditioning · Core',
    blurb: 'Three circuits, 30-second rests. Light dumbbells, high output.',
    blocks: [
      { type: 'circuit', rounds: 3, rest: 30, exercises: [
        { name: 'DB Swing', reps: 20, pace: 1.5 },
        { name: 'DB Thruster', reps: 12 },
        { name: 'Mountain Climber', reps: 30, pace: 1 },
        { name: 'Push-Up', reps: 12, pace: 2 }
      ]},
      { type: 'circuit', rounds: 3, rest: 30, exercises: [
        { name: 'V-Up', reps: 15, pace: 2 },
        { name: 'Bicycle Crunch', reps: 20, pace: 1 },
        { name: 'Plank Row', reps: 10, each: true },
        { name: 'Bench Leg Raise', reps: 15, pace: 2 }
      ]},
      { type: 'circuit', rounds: 2, rest: 30, exercises: [
        { name: 'DB High Pull', reps: 15, pace: 2 },
        { name: 'Burpee', reps: 10, pace: 3 },
        { name: 'Russian Twist', reps: 20, pace: 1 },
        { name: 'Hollow Hold', reps: 30, unit: 'sec', pace: 1 }
      ]}
    ]
  },
  {
    id: 'beast-total-body', phase: 'beast', name: 'Beast: Total Body',
    focus: 'Full body',
    blurb: 'Half strength, half conditioning. The one to run when the week gets tight.',
    blocks: [
      { type: 'combo', rounds: 3, rest: 60, exercises: [
        { name: 'DB Squat to Press (Thruster)', reps: 10 },
        { name: 'DB Deadlift to Row', reps: 10, note: 'One rep = hinge down, row at the top.' }
      ]},
      { type: 'super', rounds: 3, rest: 45, exercises: [
        { name: 'DB Reverse Lunge to Curl', reps: 8, each: true },
        { name: 'Push-Up', reps: 12, pace: 2 }
      ]},
      { type: 'circuit', rounds: 2, rest: 30, exercises: [
        { name: 'DB Swing', reps: 20, pace: 1.5 },
        { name: 'Renegade Row', reps: 8, each: true },
        { name: 'Plank', reps: 45, unit: 'sec', pace: 1 }
      ]}
    ]
  },

  /* ------------------------------ EXTRAS ------------------------------ */
  {
    id: 'extra-core-10', phase: 'extra', name: 'Core 10', noWarmup: true,
    focus: 'Abs · Core',
    blurb: 'Ten-minute core finisher. Bolt it onto any lifting day.',
    blocks: [
      { type: 'circuit', rounds: 3, rest: 30, exercises: [
        { name: 'V-Up', reps: 15, pace: 2 },
        { name: 'Bench Leg Raise', reps: 15, pace: 2 },
        { name: 'Plank', reps: 45, unit: 'sec', pace: 1 },
        { name: 'Russian Twist', reps: 20, pace: 1 }
      ]}
    ]
  },
  {
    id: 'extra-arms-10', phase: 'extra', name: 'Arm Blaster 10', noWarmup: true,
    focus: 'Biceps · Triceps',
    blurb: 'Ten minutes, four moves, no mercy. Great after a leg day.',
    blocks: [
      { type: 'circuit', rounds: 3, rest: 30, exercises: [
        { name: 'DB Curl', reps: 12 },
        { name: 'Bench Dip', reps: 15, pace: 2 },
        { name: 'Hammer Curl', reps: 12 },
        { name: 'DB Kickback', reps: 15, pace: 2 }
      ]}
    ]
  }
];

const PLANS = {
  build: ['Chest & Tris', 'Legs', 'Back & Bis', 'Rest / Core 10', 'Shoulders', 'Total Body', 'Rest'],
  bulk:  ['Chest', 'Legs', 'Back', 'Rest / Core 10', 'Shoulders', 'Arms', 'Rest'],
  beast: ['Tempo Chest & Tris', 'Cardio & Abs', 'Tempo Back & Bis', 'Cardio & Abs', 'Tempo Legs', 'Total Body', 'Rest']
};

/* ------------------------- derived helpers ------------------------- */

function repsFor(exercise, round) {
  const r = exercise.reps;
  return Array.isArray(r) ? (r[round] ?? r[r.length - 1]) : r;
}

function paceFor(block, exercise) {
  if (exercise.pace) return exercise.pace;
  if (exercise.tempo) {
    return exercise.tempo.split('-').reduce((a, b) => a + Number(b), 0);
  }
  return block.type === 'tempo' ? 10 : 3;
}

function blockSeconds(block) {
  let total = 0;
  for (let r = 0; r < block.rounds; r++) {
    for (const ex of block.exercises) {
      const reps = repsFor(ex, r) * (ex.each ? 2 : 1);
      total += reps * paceFor(block, ex) + 10; // + transition
    }
    if (r < block.rounds - 1) total += block.rest;
  }
  return total + block.rest; // rest after the final round too
}

function workoutSeconds(w) {
  const warm = w.noWarmup ? 0 : WARMUP.minutes * 60;
  return w.blocks.reduce((s, b) => s + blockSeconds(b), 0) + warm;
}

function workoutMinutes(w) {
  return Math.round(workoutSeconds(w) / 60);
}

function totalSets(w) {
  return w.blocks.reduce((s, b) => s + b.rounds * b.exercises.length, 0);
}

function workoutById(id) {
  return WORKOUTS.find(w => w.id === id);
}

/* ---------------------------------------------------------------
   Exercise reference — how to do it, and the one cue that matters.
   Keyed by the exact name used in the workouts above.
--------------------------------------------------------------- */

const EXERCISE_INFO = {
  'Arnold Press': {
    do: 'Sit upright on the bench, dumbbells at chin height with palms facing you. Press up while rotating your palms to face forward, then reverse the rotation on the way down.',
    cue: 'Rotate smoothly through the whole press — do not twist at the top as an afterthought.'
  },
  'Bench Dip': {
    do: 'Hands on the bench edge behind you, fingers forward, heels on the floor. Bend the elbows to lower your hips until the upper arms are parallel, then press back up.',
    cue: 'Keep your back scraping close to the bench — drifting forward turns it into a shoulder stretch.'
  },
  'Bench Hip Thrust': {
    do: 'Shoulder blades on the bench, feet flat and hip-width, a dumbbell across the hips. Drive through the heels until your torso and thighs form a straight line.',
    cue: 'Finish with a hard glute squeeze and ribs down — do not arch your lower back to get higher.'
  },
  'Bench Leg Raise': {
    do: 'Lie on the bench, hands gripping it behind your head. Raise straight legs to vertical, then lower under control without letting the heels touch down.',
    cue: 'Press your lower back into the bench the entire set.'
  },
  'Bench Step-Up': {
    do: 'Dumbbells at your sides. Place one whole foot on the bench, drive through that heel to stand tall, then lower slowly back down.',
    cue: 'No push-off from the trailing foot — the top leg does all the work.'
  },
  'Bent-Over Rear Delt Fly': {
    do: 'Hinge to roughly 45°, dumbbells hanging under your chest, slight elbow bend. Raise them out to the sides until level with your shoulders.',
    cue: 'Lead with the pinkies and think "pull the elbows apart," not "lift the weights."'
  },
  'Bicycle Crunch': {
    do: 'On your back, hands light behind the head. Bring one elbow toward the opposite knee as the other leg extends, then alternate in a steady rhythm.',
    cue: 'Rotate from the ribcage, not by yanking on your neck.'
  },
  'Bulgarian Split Squat': {
    do: 'Rear foot laces-down on the bench, front foot about two feet ahead, dumbbells at your sides. Drop the back knee toward the floor, then drive up through the front heel.',
    cue: 'If the front knee feels crowded, step the front foot further out.'
  },
  'Burpee': {
    do: 'From standing, drop your hands to the floor, jump the feet back to a plank, do a push-up, jump the feet in and stand or hop.',
    cue: 'Keep the hips level in the plank — do not let them sag on the way down.'
  },
  'Chest-Supported Incline Row': {
    do: 'Set the bench to about 45° and lie chest-down on it, dumbbells hanging. Row to your hips, squeeze, and lower under control.',
    cue: 'Chest stays glued to the pad — if you are peeling off it, the weight is too heavy.'
  },
  'Close-Grip DB Press': {
    do: 'Lie on the flat bench, dumbbells touching over your chest with palms facing each other. Press straight up keeping them together throughout.',
    cue: 'Elbows tuck close to the ribs — this is a triceps press, not a chest press.'
  },
  'Close-Grip Push-Up': {
    do: 'Push-up position with hands directly under your shoulders or narrower. Lower until the chest nearly touches, elbows brushing your sides.',
    cue: 'Elbows point back, not out.'
  },
  'Concentration Curl': {
    do: 'Seated on the bench, elbow braced against the inside of your thigh, arm hanging. Curl the dumbbell to your shoulder and lower all the way.',
    cue: 'The upper arm never moves — only the forearm travels.'
  },
  'DB Bent-Over Row': {
    do: 'Hinge at the hips to about 45° with a flat back, dumbbells hanging. Pull them to your hips, pause, and lower under control.',
    cue: 'Pull with the elbows and squeeze the shoulder blades a beat at the top.'
  },
  'DB Calf Raise': {
    do: 'Stand tall holding dumbbells, feet hip-width. Rise onto the balls of your feet as high as you can, pause, then lower slowly to a full stretch.',
    cue: 'Two counts at the top, two on the way down — calves ignore fast reps.'
  },
  'DB Chest Press': {
    do: 'Flat on the bench, feet planted, dumbbells at chest height just outside the ribs. Press up and slightly together, then lower until you feel the stretch.',
    cue: 'Shoulder blades pinched back and down into the bench the whole set.'
  },
  'DB Curl': {
    do: 'Stand tall, dumbbells at your sides, palms forward. Curl to the shoulders without swinging, then lower to a full stretch.',
    cue: 'Elbows pinned to your ribs — if your shoulders rise, the weight is too heavy.'
  },
  'DB Curl (drop)': {
    do: 'A standing curl taken to failure, then immediately drop the weight about 30% and go again — twice.',
    cue: 'No rest between drops. The set ends when you cannot complete a clean rep at the lightest load.'
  },
  'DB Deadlift': {
    do: 'Dumbbells in front of your thighs, feet hip-width. Push the hips back with a flat back until the weights reach mid-shin, then drive the hips forward to stand.',
    cue: 'Hips and shoulders rise together — this is a hinge, not a squat.'
  },
  'DB Deadlift to Row': {
    do: 'Perform a dumbbell deadlift, and at the bottom of the hinge add a full row to your hips before standing back up.',
    cue: 'Row in the hinged position — do not start standing up until the row is finished.'
  },
  'DB Fly': {
    do: 'Flat on the bench, dumbbells above your chest with a soft, fixed elbow bend. Open wide until you feel the chest stretch, then hug them back together.',
    cue: 'The elbow angle never changes — if it does, you are pressing.'
  },
  'DB High Pull': {
    do: 'Dumbbells in front of the thighs. Dip slightly, then explosively pull them up to shoulder height with the elbows leading high and wide.',
    cue: 'Drive with the hips first, arms second.'
  },
  'DB Kickback': {
    do: 'Hinge forward with your upper arms tight to your sides and elbows bent 90°. Straighten the arms behind you, squeeze, then return.',
    cue: 'Only the forearm moves — the upper arm stays parallel to the floor.'
  },
  'DB Pullover': {
    do: 'Lie along the bench holding one dumbbell over your chest with both hands. Lower it back behind your head until you feel a deep stretch, then pull it back over.',
    cue: 'Ribs stay down, arms nearly straight — let the lats and chest do the pulling.'
  },
  'DB Reverse Lunge': {
    do: 'Dumbbells at your sides. Step one foot back and drop that knee toward the floor, then drive through the front heel to return.',
    cue: 'Torso stays vertical and the front shin near-vertical.'
  },
  'DB Reverse Lunge to Curl': {
    do: 'Step back into a reverse lunge, and as you drive back up to standing, curl both dumbbells to your shoulders.',
    cue: 'Finish the lunge first, then curl — do not let them blur together.'
  },
  'DB Romanian Deadlift': {
    do: 'Stand tall with dumbbells at your thighs, knees softly bent. Push the hips straight back, letting the weights scrape down your legs, until the hamstrings pull tight, then stand.',
    cue: 'Weights stay in contact with your legs the whole way — the range comes from the hips, not the arms.'
  },
  'DB Shrug': {
    do: 'Stand tall, dumbbells at your sides, arms straight. Lift your shoulders straight toward your ears, hold, and lower fully.',
    cue: 'Straight up and down — never roll the shoulders.'
  },
  'DB Squat': {
    do: 'Dumbbells at your sides, feet shoulder-width. Sit down between your hips keeping the chest tall, then drive back up through mid-foot.',
    cue: 'Knees track over the toes; go as deep as you can hold a flat back.'
  },
  'DB Squat to Press (Thruster)': {
    do: 'Dumbbells racked at your shoulders. Squat to depth, then use the drive out of the bottom to press them overhead in one motion.',
    cue: 'The press is powered by the legs — do not pause at standing.'
  },
  'DB Swing': {
    do: 'One dumbbell held by the head with both hands. Hinge and hike it between your legs, then snap the hips forward to float it to chest height.',
    cue: 'The hips throw the weight; your arms are just ropes.'
  },
  'DB Thruster': {
    do: 'Same as the squat to press: dumbbells at the shoulders, squat, then explode up into an overhead press.',
    cue: 'Full lockout overhead, full depth at the bottom, no stopping in between.'
  },
  'DB Upright Row': {
    do: 'Dumbbells in front of your thighs, palms in. Pull straight up along your body to about chest height, elbows leading above the hands.',
    cue: 'Stop at chest height — pulling to the chin grinds the shoulder.'
  },
  'Flat DB Press': {
    do: 'Flat on the bench, feet planted, dumbbells just outside the ribs at chest level. Press up and slightly together, lower under control.',
    cue: 'Wrists stacked over the elbows at the bottom.'
  },
  'Front Raise': {
    do: 'Dumbbells in front of your thighs, palms down. Raise them straight forward to shoulder height with straight-ish arms, then lower slowly.',
    cue: 'No hip swing — if you have to lean back to start it, go lighter.'
  },
  'Goblet Squat': {
    do: 'Hold one dumbbell vertically against your chest. Squat between your hips until the elbows pass inside the knees, then drive up.',
    cue: 'Chest tall and elbows inside the knees at the bottom.'
  },
  'Goblet Sumo Squat': {
    do: 'Same goblet hold with a wider stance and toes turned out about 30°. Squat straight down between the hips.',
    cue: 'Actively push the knees out over the toes on the way down.'
  },
  'Hammer Curl': {
    do: 'Dumbbells at your sides with palms facing in. Curl straight up keeping the neutral grip, then lower fully.',
    cue: 'Palms stay facing each other the whole rep — no rotation.'
  },
  'Hollow Hold': {
    do: 'On your back, press the lower back flat, then lift the shoulder blades and straight legs a few inches off the floor and hold.',
    cue: 'Lower back stays glued down — raise the legs higher if it lifts.'
  },
  'Incline DB Fly': {
    do: 'Bench at 30–45°, dumbbells above the chest with a soft fixed elbow bend. Open wide to a stretch, then hug back together.',
    cue: 'Stop the descent when you feel the stretch, not when the weights hit your shoulders.'
  },
  'Incline DB Press': {
    do: 'Bench at 30–45°, feet planted. Press the dumbbells from just outside the upper chest to lockout, then lower under control.',
    cue: 'Any steeper than 45° and it becomes a shoulder press.'
  },
  'Incline Push-Up (hands on bench)': {
    do: 'Hands on the bench edge, body in a straight line from head to heels. Lower the chest to the bench, then press away.',
    cue: 'The easiest push-up angle — use it to grind out reps once the floor version dies.'
  },
  'Lateral Raise': {
    do: 'Dumbbells at your sides with a slight elbow bend. Raise them straight out until level with the shoulders, then lower slowly.',
    cue: 'Lead with the elbows and stop at shoulder height — higher just recruits traps.'
  },
  'Lying DB Skull Crusher': {
    do: 'Flat on the bench, dumbbells locked out over the chest, palms facing each other. Bend only the elbows to lower them beside your ears, then extend.',
    cue: 'Upper arms stay vertical and still — nothing but the forearms move.'
  },
  'Mountain Climber': {
    do: 'From a tall plank, drive one knee toward your chest and switch feet rapidly.',
    cue: 'Hips stay low and level — do not let them pike up as you speed up.'
  },
  'One-Arm DB Row': {
    do: 'One knee and the same-side hand on the bench, back flat and parallel to the floor. Row the dumbbell to your hip, squeeze, and lower to a full stretch.',
    cue: 'Keep your shoulders square — do not rotate the torso to move more weight.'
  },
  'Overhead DB Triceps Extension': {
    do: 'Seated or standing, one dumbbell held overhead with both hands. Lower it behind your head by bending only the elbows, then press back up.',
    cue: 'Elbows point forward and stay tight — do not let them flare out.'
  },
  'Plank': {
    do: 'Forearms under the shoulders, body in a straight line from head to heels, and hold.',
    cue: 'Squeeze glutes and brace the abs — a plank is a hard contraction, not a rest.'
  },
  'Plank Row': {
    do: 'Plank over two dumbbells with feet wide. Row one dumbbell to your hip while the rest of your body stays still, then alternate.',
    cue: 'Do not let the hips rotate — resisting the twist is the whole point.'
  },
  'Push-Up': {
    do: 'Hands slightly wider than the shoulders, body in a straight line. Lower the chest to just above the floor, then press up.',
    cue: 'Elbows at about 45° from the body, never flared to 90°.'
  },
  'Renegade Row': {
    do: 'Push-up position gripping two dumbbells, feet wide for balance. Row one to your hip, set it down, then row the other.',
    cue: 'Widen the feet and keep the hips square — if you are rocking side to side, go lighter.'
  },
  'Russian Twist': {
    do: 'Sit with knees bent and heels light on the floor, torso leaned back, holding one dumbbell. Rotate it side to side, touching down by each hip.',
    cue: 'Turn the shoulders, not just the arms.'
  },
  'Seated DB Shoulder Press': {
    do: 'Bench upright with your back supported, dumbbells at ear height, palms forward. Press to lockout, then lower to ears.',
    cue: 'Ribs down — do not press by arching your lower back off the pad.'
  },
  'Skull Crusher (drop)': {
    do: 'A lying skull crusher taken to failure, then drop the weight about 30% and continue — twice.',
    cue: 'No rest between drops, and keep the upper arms vertical even as it burns.'
  },
  'V-Up': {
    do: 'Lie flat with arms overhead. Lift the straight legs and torso at the same time and reach for your toes, then lower under control.',
    cue: 'Reach past your feet rather than curling into a ball.'
  }
};

function exerciseInfo(name) {
  return EXERCISE_INFO[name] || null;
}
