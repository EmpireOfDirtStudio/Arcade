# Local leaderboard hardening

Branch: dev/primpong-records (from Precision Lab c4ba123). No public site change.
- Browser-only top five; one best score per normalized alias, not authenticated identity.
- Names: 1–20 characters, letters/numbers/marks, spaces, dots, underscore, apostrophe, hyphen. Reject controls/formatting characters, markup and overlong content. Normalize NFKC before validation.
- Render user-provided strings via textContent or input.value only. Keep hash-based CSP, no network client or third-party embed.
- Explicit score schema, safe bounded integers, reject malformed rows and oversize storage before parsing. Recover after corruption and support storage unavailable fallback. No automatic Guest records. Preserve valid old rows; invalid old names are excluded.
- Client-editable local storage is not an authenticated or cheat-proof ranking. Do not claim protection against DevTools or custom clients.
- Shared visitor leaderboard must use a separate trusted service: validation and score verification server-side, authenticated/opaque identity, replay and abuse protections, no browser-exposed GitHub credentials. User decision pending on shared versus per-visitor scope.
- Focused tests: node dev/primpong/precision/dev/record-security.cjs games/prim-pong/index.html
