// Add one record here whenever a game is released.
// Each slug maps to games/<slug>/index.html and games/<slug>/cover.png.
// Optional coverRevision invalidates a cached cover when artwork changes.
// Keep slugs stable: bookmarks and SL media URLs depend on them.
const ELSWEYR_GAMES = [
  {
    slug: 'prim-pong',
    title: 'PRIMPONG',
    version: 'ORBIT ARENA PLAYTEST',
    coverRevision: 'orbit-02',
    genre: 'RHYTHM PADDLE · SOLO / LOCAL 2P',
    description: 'Choose from twenty-two soundtracks and rally through a beat-reactive chamber, complete with original orbital graphics, harmonic impacts and sim grief. Race to seven or survive the full track.'
  },
  {
    slug: 'ban-evader',
    title: 'BAN EVADER',
    version: 'v0.10 ALPHA',
    genre: 'ENDLESS FLIGHT · SOLO',
    description: 'Fly a starter avatar through yellow banlines, rogue physical prims and Dimdum Labs patrols. Counter knockback to stay airborne.'
  },
  {
    slug: 'return-to-owner',
    title: 'RETURN TO OWNER',
    version: '3D STUDY 05',
    genre: '3D SANDBOX SURVIVAL · SOLO',
    description: 'Reclaim a public sandbox. Survive escalating physics waves, chain accurate single shots for faster returns, and collect power-ups.'
  }
];
