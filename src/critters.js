// Critter roster + persistent progress.
//
// To add a real Meshy critter: drop run/jump/walk .glb into /public,
// then change `placeholder: true` to `assets: { run, jump, walk }`.

export const PARTS = ['head', 'ears', 'body', 'legs', 'tail'];

export const PART_LABELS_DA = {
  head: 'hoved',
  ears: 'ører',
  body: 'krop',
  legs: 'ben',
  tail: 'hale',
};

export const CRITTERS = [
  {
    id: 'dogday',
    name: 'Dogday',
    color: 0xf97316, // orange
    assets: {
      run: '/sunny-run.glb',
      jump: '/sunny-jump.glb',
      walk: '/sunny-walk.glb',
    },
    unlockedByDefault: true,
  },
  {
    id: 'hoppy',
    name: 'Hoppy',
    color: 0x3b82f6, // electric blue
    assets: {
      run: '/hoppy-run.glb',
      jump: '/hoppy-jump.glb',
      walk: '/hoppy-walk.glb',
    },
  },
  {
    id: 'simon',
    name: 'Simon',
    color: 0xdc2626, // scarlet
    assets: {
      run: '/simon-run.glb',
      jump: '/simon-jump.glb',
      walk: '/simon-walk.glb',
    },
  },
  {
    id: 'bubba',
    name: 'Bubba',
    color: 0x06b6d4, // cyan
    assets: {
      run: '/bubba-run.glb',
      jump: '/bubba-jump.glb',
      walk: '/bubba-walk.glb',
    },
  },
  {
    id: 'crafty',
    name: 'CraftyCorn',
    color: 0xec4899, // hot pink
    assets: {
      run: '/crafty-run.glb',
      jump: '/crafty-jump.glb',
      walk: '/crafty-walk.glb',
    },
  },
  {
    id: 'baba',
    name: 'Baba Chops',
    color: 0x6b21a8, // midnight purple
    assets: {
      run: '/baba-run.glb',
      jump: '/baba-jump.glb',
      walk: '/baba-walk.glb',
    },
  },
  {
    id: 'kicken',
    name: 'KickinChicken',
    color: 0xfacc15, // sunshine yellow
    assets: {
      run: '/kicken-run.glb',
      jump: '/kicken-jump.glb',
      walk: '/kicken-walk.glb',
    },
  },
  {
    id: 'azure',
    name: 'Azure',
    color: 0x0ea5e9, // sky blue
    assets: {
      run: '/azure-run.glb',
      jump: '/azure-jump.glb',
      walk: '/azure-walk.glb',
    },
  },
  {
    id: 'toxie',
    name: 'Toxie',
    color: 0x84cc16, // toxic lime
    assets: {
      run: '/toxie-run.glb',
      jump: '/toxie-jump.glb',
      walk: '/toxie-walk.glb',
    },
  },
  {
    id: 'rexus',
    name: 'Rexus',
    color: 0x16a34a, // dino green
    assets: {
      run: '/rexus-run.glb',
      jump: '/rexus-jump.glb',
      walk: '/rexus-walk.glb',
    },
  },
  {
    id: 'pinky',
    name: 'Pinky',
    color: 0xfb7185, // rose pink
    assets: {
      run: '/pinky-run.glb',
      jump: '/pinky-jump.glb',
      walk: '/pinky-walk.glb',
    },
  },
  {
    id: 'stormy',
    name: 'Stormy',
    color: 0x7c3aed, // violet thunder
    assets: {
      run: '/stormy-run.glb',
      jump: '/stormy-jump.glb',
      walk: '/stormy-walk.glb',
    },
  },
  {
    id: 'batty',
    name: 'Batty',
    color: 0x312e81, // midnight indigo
    assets: {
      run: '/batty-run.glb',
      jump: '/batty-jump.glb',
      walk: '/batty-walk.glb',
    },
  },
];

export function getCritter(id) {
  return CRITTERS.find((c) => c.id === id);
}

// ---------- persistence ----------
const STORAGE_KEY = 'runner.progress.v1';

function defaultProgress() {
  const parts = {};
  for (const c of CRITTERS) {
    if (c.unlockedByDefault) continue;
    parts[c.id] = Object.fromEntries(PARTS.map((p) => [p, false]));
  }
  return {
    selected: 'dogday',
    unlocked: CRITTERS.filter((c) => c.unlockedByDefault).map((c) => c.id),
    parts,
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const saved = JSON.parse(raw);
    const fresh = defaultProgress();
    const validIds = new Set(CRITTERS.map((c) => c.id));
    // merge so adding new critters/parts later doesn't break old saves;
    // drop any ids that no longer exist in the roster
    const unlocked = Array.from(new Set([...fresh.unlocked, ...(saved.unlocked || [])]))
      .filter((id) => validIds.has(id));
    const parts = { ...fresh.parts };
    for (const id of Object.keys(saved.parts || {})) {
      if (validIds.has(id)) parts[id] = saved.parts[id];
    }
    const selected = validIds.has(saved.selected) ? saved.selected : fresh.selected;
    return { selected, unlocked, parts };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {}
}

export function isUnlocked(progress, id) {
  return progress.unlocked.includes(id);
}

export function partsCollected(progress, id) {
  const set = progress.parts[id];
  if (!set) return 0;
  return PARTS.reduce((n, p) => n + (set[p] ? 1 : 0), 0);
}

// Returns { unlocked: boolean } — unlocked=true if this collection completed the critter.
export function collectPart(progress, critterId, partId) {
  if (!progress.parts[critterId]) return { unlocked: false, already: true };
  if (progress.parts[critterId][partId]) return { unlocked: false, already: true };
  progress.parts[critterId][partId] = true;
  if (partsCollected(progress, critterId) === PARTS.length && !progress.unlocked.includes(critterId)) {
    progress.unlocked.push(critterId);
    saveProgress(progress);
    return { unlocked: true, already: false };
  }
  saveProgress(progress);
  return { unlocked: false, already: false };
}

// Pick a (critter, part) pair that the player still needs.
// Returns null if everything is collected.
export function pickRandomMissing(progress) {
  const candidates = [];
  for (const c of CRITTERS) {
    if (progress.unlocked.includes(c.id)) continue;
    const set = progress.parts[c.id];
    if (!set) continue;
    for (const p of PARTS) if (!set[p]) candidates.push({ critterId: c.id, partId: p });
  }
  if (!candidates.length) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}
