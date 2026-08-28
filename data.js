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
