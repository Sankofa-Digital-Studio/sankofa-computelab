---
name: computelab-topic-rollout
description: >-
  Use when adding or updating a Computer Practice N5/N6 Topic Hub in Sankofa ComputeLab
  from Edu_Labs_Computer_Mastery specs, including parallel module creation, testing,
  GitHub push, and Vercel production deployment.
---

# ComputeLab Topic Hub Rollout

## Procedure
1. **Fetch Reference Specs Once**: Pull the target topic entries from `Sankofa-Digital-Studio/Edu_Labs_Computer_Mastery` (`src/data/nated5GateSnippets.json` and lecturer scripts) in a single command.
2. **Match `TopicHub.jsx` / `topic-engine.js` Module Schema**:
   - Every hub module consumed by `TopicHub` must provide `sectionCode`, `releaseScope` (`'wave1'|'wave2'`), `category` (matching filter `id`), `leakCode`, `concept: { summary, keyPoints }`, `cbtTip`, `triggerTable: [{ contrast, rule }]`, and `guidedPractice: { title, scenario, steps }`.
   - Keep filter tab labels free of hardcoded counts (e.g., use `'All Modules'`, not `'All (8)'`).
   - Pass a plain title to `formatTopicSummaryText` (it already prepends `SANKOFA COMPUTELAB · `).
3. **Wire Sync & Parallel Disjoint Ownership**:
   - Data/Engine/Tests: `src/topic<N>-data.js`, `src/topic<N>-engine.js` (delegating to `src/topic-engine.js`), and `test/topic<N>.test.js`.
   - UI/Routing: `src/Topic<N>.jsx` (wrapping `src/TopicHub.jsx`), `src/main.jsx`, `src/ui.jsx`, and `README.md`.
   - If adding a new gate or standalone hub, persist sibling state (`gateRecordsByGate`, `n6Hub`) in `src/phase3-client.js`, `server/cohort-store.js`, `src/lecturer-engine.js`, and `src/LecturerConsole.jsx`.
4. **Verify & Notify in One Chained Pass**:
   - On Windows `pwsh`, use `Select-String` / `Get-ChildItem` if `rg` is unavailable.
   - Run `npm test && npm run build` once after all edits land.
   - Stage only explicit source/test/doc files, commit, push `main`, run `vercel deploy --prod --yes`, and send `npm run deploy:notify`.
5. **Live Verification Guardrail**:
   - If the `webview_browser` script runner hits a 30s timeout (`WEBVIEW_SCRIPT_TIMEOUT`), start one fresh browser subagent targeting the direct hash route (`#topic-<N>`) rather than retrying stalled scripts in the same session; report any unverified interactive steps explicitly.
