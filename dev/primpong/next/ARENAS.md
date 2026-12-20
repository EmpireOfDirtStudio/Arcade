# Work package A01 — Artist-specific arenas and materials

**Status: PLANNED.** Read [HANDOFF.md](HANDOFF.md). Branch: `dev/primpong-arenas`. No deployment.

## Outcome
Every arena feels like entering its artist's visual world, not one room with a palette swap or a background music video. Focus initial production-quality concept on **Com Truise — Subsonic**; later arenas follow profile pattern, not copy/pasted visuals.

## Design direction
- EOD core: dark high-contrast base, angular/rigid Y2K analog-to-digital identity, sharp readable type, rich materials, deliberate accent color. No generic synthwave cityscapes/sunsets, generic neon gradients, repeated UI cards or forced CSS-as-art.
- Original artist-specific interpretations, not official endorsements or reproductions of existing artwork. Reference sources and original assets are documented. Seek artist creative approval for collaborative/official use before claiming it. Do not copy tour visuals, album covers, logos or game assets. Current soundtrack is an interim selection; future artist-created music/art profiles should be replaceable.
- Proposed art matrix:

| Artist/track | Environment & graphic language | Prim material | Paddle material |
|---|---|---|---|
| Com Truise / Subsonic | Abstract moving compositions, physical color separations, offset print/analog video synthesis; dark stage with sharp cobalt, lilac, turquoise and contrasting accents | Dichroic/translucent layered glass | Smoked acrylic, geometric illuminated inlays |
| Current Value / Dark Rain | Oppressive architectural mass, fractured/granular digital imagery, restrained high-contrast industrial light | Fractured tungsten with energy fissures | Brutalist industrial alloy |
| Virtual Self / Angels | Ethereal crystalline cyberspace, ultraviolet refractive planes, sharp early-digital perspective | Iridescent crystal | Translucent UV prisms |
| Zorrovian / BIOS | Obscure computational architecture, corrupted data, angular modular forms | Black ceramic, corrupted surface data | Graphite segmented digital panel |
| War Aesthetics / GRAPHICS | Degraded institutional broadcast, archival graphic composition, analog printing errors | Weathered anodized aluminum | Distressed enamel and graphic markings |

- Material finish, silhouette and actual lighting/shadows for both paddles and prim should echo original approved game mood: dark negative space, precise floor/shadows, controlled glow. Ensure gameplay-readable contrast against both slow and intense sections.
- Music reaction assignments: percussion => geometric slice/transform, bass => plane movement, pads => accumulation/blur, arps => emerging motifs. Track structures and cues drive visual arcs. Perfect return ripples in paddle material, resonance increases complexity, spike charges/discharges, breakdown changes emissivity/distortion; integrity loss degrades each unique material. Avoid constant full-screen flashing.
- Use original 3D/render assets or an appropriate lightweight renderer matching current engine (do not assume Three.js/Rapier are in PRIMPONG; investigate). Avoid premature engine replacement. Profile schema for scene assets, lighting, camera, prim/paddle material, color and effect-skin IDs + fallback. Scene reads events; physics remains identical. Reuse base gameplay UI and controls; artist-specific selection artwork can be preview/mock first.

## Acceptance checks
- Show 2–3 art concepts for Subsonic with distinct original composition before choosing final implementation. Include stills/short preview from idle, rally, breakdown and integrity-loss states; request visual sign-off before broad rollout.
- Validate identical collision guides/hitboxes for all art profiles; readable prim, paddle, score and pickup cues at high intensity/low integrity; no gameplay layout obstruction.
- Validate missing/default profile, failure/reduced-motion/low graphics fallback, track switches and repeat loads, cleanup of geometry/textures/emitters and no persistent timers. Track browser frame time and memory with comparable test conditions. SL compatibility explicitly tested or untested.
- Keep actual music and art assets permission-gated; add no unrelated media or production upload.

Deliver pilot arena profile, original assets, small reusable schema and visual review evidence. Sync with Rhythm and Artist FX.
