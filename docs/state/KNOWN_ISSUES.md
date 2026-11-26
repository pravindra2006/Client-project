# Known Issues & Mitigations

1. **No Live Database Configured Yet (`databaseConfigured: false`):**
   - Without `.dev.vars` (`DATABASE_URL`), `/api/health` returns `200 OK` with `databaseConfigured: false`; public endpoints gracefully serve empty envelopes (`404`/`200` empty state UI); write/auth/payment routes fail closed with `503 DB_UNCONFIGURED` or `401`.
2. **Large Client Chunk Warning from Vite Rollup (`dist/assets/index-*.js` ~558 kB / 164 kB gzip):**
   - Non-blocking (`vite build` succeeds cleanly). Route-level `React.lazy()` code splitting can be added post-launch if smaller initial bundles are desired.
3. **Wrangler Local Unauthenticated:**
   - `wrangler whoami` is unauthenticated in this workspace until the owner completes `npx wrangler login`.
