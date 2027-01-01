# Sankofa ComputeLab · Syllabus Compliance & Quality Matrix

**Audit Baseline**: DHET N4–N6 Computer Practice Syllabus, `Edu_Labs_Computer_Mastery` Curriculum & Lecturer Specs, and `sankofa-computelab` Production Artifacts.

## 1. Compliance & Quality Matrix

| ID | Stream | Syllabus / Spec Area | Authoritative Source | ComputeLab App Artifacts | Coverage & Quality Gate | Status | Gap Analysis & Action Taken |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `CPN5-T1` | N5 | Topic 1 · Computing Concepts & Application Skills | `nated5GateSnippets.json`, `topic1-content-manifest.md` | `src/topic1-data.js`, `src/topic1-engine.js`, `src/Topic1.jsx` (`#topic-1`) | 13 modules (Sections 1–8), 39 Quick Checks (>=2/3 pass), 13 Evidence Tasks + IndexedDB vault | **Compliant** | Full Wave 1 + Consolidation covered; 300-mark mastery bridged via Challenge Lab. |
| `CPN5-T2` | N5 | Topic 2 · Networking & Communication Skills | `topic2-section1a/1b-lecturer-script.md`, `nated5GateSnippets.json` | `src/topic2-data.js`, `src/topic2-engine.js`, `src/Topic2.jsx` (`#topic-2`) | 6 modules (1A, 1B, 2A, 2B, 3, 150-mark Mastery), 18 Quick Checks, coverage & role answer frames | **Compliant** | Aligned with Three-Pass Teaching Analysis and leak codes. |
| `CPN5-T3` | N5 | Topic 3 · Data, Information Mgmt & Computational Thinking | DHET N4–N6 Syllabus Topic 3, `n5-past-paper-mirror.md` | `src/topic3-data.js`, `src/topic3-engine.js`, `src/Topic3.jsx` (`#topic-3`), `test/topic3.test.js` | 6 modules (Data lifecycle, Computational Thinking 4 pillars, Tables/Keys/Queries, Verification vs Validation & Privacy, Consolidation, 150-mark Mastery), 18 Quick Checks | **Compliant (Gap Closed)** | Previously absent from Topic Hubs; added `#topic-3` on shared `TopicHub.jsx` + `topic-engine.js`. |
| `CPN5-T4` | N5 | Topic 4 · Internet & Communication Skills | `nated5GateSnippets.json` (10 Topic 4 entries) | `src/topic4-data.js`, `src/topic4-engine.js`, `src/Topic4.jsx` (`#topic-4`) | 10 modules (1A–3B, 4, 150-mark Mastery), 30 Quick Checks, Boolean search & credibility rubric | **Compliant** | Promoted previously staged 2C/3A units into live interactive modules. |
| `CPN5-T5` | N5 | Topic 5 · Digital Citizenship, Cybercrime & Ethics | `nated5GateSnippets.json` (7 Topic 5 entries) | `src/topic5-data.js`, `src/topic5-engine.js`, `src/Topic5.jsx` (`#topic-5`) | 7 modules (1A, 1B, 1B Ext, 2A–3A), 21 Quick Checks, Reason + Example + Link ethics frame | **Compliant** | Covers all 7 Edu_Labs Topic 5 units cleanly. |
| `CPN5-G1` | N5 | Gate 01 · Auth, 50-Min Timer, Leak Profile, 100% Bypass & Receipt | `n5-intervention-spec.md`, `N5-LECTURER-GATE.md`, `AGENTS.md` | `src/n5-gate-data.js`, `src/n5-gate-engine.js`, `src/N5Gate.jsx` (`#n5-gate`), `test/n5-gate.test.js` | PBKDF2/SHA-256 auth, persistent 50-min timer, 5-dim rubric, 100%-score zero-leak bypass, 3-Q reassessment, SHA-256 receipt | **Compliant** | Verified end-to-end in `test/n5-gate.test.js` including zero-leak bypass. |
| `CPN5-G2-6` | N5 | Gates 02–06 Practical Drills & Past Paper Era Mirrors (2018–2025) | `n5-past-paper-mirror.md`, `n5-intervention-spec.md` | `src/n5-gate-data.js`, `src/n5-gate-engine.js`, `src/N5Gate.jsx` (`#n5-gate`), `#practice`, `#challenges`, `test/phase4.test.js` | Gates 02–06 CBT sequence (File/Print, Word, Excel, OneNote & Legacy DB era note, Integrated Paper) with sequential unlock, 100%-score bypass & SHA-256 receipts (`N5G2`–`N5G6`) | **Compliant (Phase 4 Complete)** | Upgraded from Partial to full native multi-gate execution in `#n5-gate` alongside practical starter kits. |
| `CPN5-PW` | N5 | 10-Week Teaching Pathway & 40% Coursework Qualification Risk | `sankofa-n5-practical-curriculum-pathway.md`, `studentPerformance.ts` | `src/pathway-data.json`, `src/learning-model.js`, `src/learning.jsx` (`#learning`) | 30 sessions, 12-Q confidence-calibrated diagnostic, 13 repair drills, 20/30/50% marks planner, PII-scrubbed export | **Compliant** | Integrated with Lecturer Console qualification-risk reporting. |
| `CPN6-ALL` | N6 | Computer Practice N6 · Modules 2–5 Hub, Mocks & Mastery Labs | `nated6-content-manifest.md`, `nated6GateSnippets.json`, Open Day & Formula Logic specs | `src/n6-modules-data.js`, `src/n6-modules-engine.js`, `src/N6ModulesHub.jsx` (`#n6-hub`), `src/questions.json`, `src/challenge-data.js`, `test/phase4.test.js` | 8 N6 Hub Modules (24 Quick Checks incl. Module 4 System Software Command Simulator & Module 5 Malware/Security Wording), 20 Bank Tasks, 4 Formula Drills, 180-Mark Open Day Mock, 2020–2025 Papers | **Compliant (Phase 4 Complete)** | Closed N6 Module 4 & Module 5 standalone hub gap on shared `TopicHub.jsx` + `topic-engine.js`. |
| `OFFICE-1` | Shared | MS Office Work Consumption (`.xlsx`, `.docx`, `.csv`, `.txt`) | `docs/MS_OFFICE_CONSUMPTION_PLAN.md` | `src/office-ingest.js`, `server/office-rubric.js`, `api/index.js`, `api/py_grade.py`, `Assignments`, `N5Gate`, `TopicHub`, `LecturerConsole` | Client OOXML ZIP + Python `openpyxl`/`python-docx` + Node rubric evaluator, changed-fact simulation, SHA-256 checksums, Private Vercel Blob storage | **Compliant (Phase 1 + Phase 3 Live)** | Phase 1 client OOXML & Phase 3 server grading/private storage live now; Phase 2 Office.js/Graph taskpane planned. |
| `LEC-OPS` | Shared | Lecturer Console, Comms, Remediation, Custom Pathways, Alerts, Reports & Scripts | `lecturer-marking-sop.md`, `n5GateLecturerProtocol.ts`, `topic2-section1a/1b-lecturer-script.md` | `src/lecturer-data.js`, `src/lecturer-engine.js`, `src/LecturerConsole.jsx` (`#admin`), `#feedback`, `#overview`, `test/lecturer.test.js` | PIN-gated Console, anomaly holds, custom pathways, gate release audit log, student help tickets, targeted alerts, 9 teaching scripts, `.txt/.csv/.json` exports | **Compliant (Gap Closed)** | Full cross-device sync backed by `/api/lecturer/*` & `/api/cohort/*`. |
| `SEC-SYNC` | Shared | Privacy, Unreleased Memo Protection & Cross-Device Cohort Sync | `CLAIMS.md`, `src/capabilities.js`, `supabase/migrations/20261128000001_phase3_schema.sql`, `AGENTS.md` | `api/index.js`, `server/cohort-store.js`, `src/phase3-client.js`, `src/capabilities.js`, `src/learning-review.js`, `src/college.jsx` | Private Blob access controls, SHA-256 receipt matching, Postgres RLS schema + Neon/Blob cohort persistence | **Compliant (Phase 3 Live)** | Offline-first browser storage synced automatically to Private Vercel Blob (+ Postgres when `DATABASE_URL` is connected). |

## 2. Quality Verification Summary

1. **Automated Unit & Integration Suites (`node --test`)**:
   - `test/capabilities.test.js`: Audited claim routes & disclosures.
   - `test/challenges.test.js`: 180-mark N6 Open Day mock + 50-mark N5 Careers Clinic + pack file existence.
   - `test/diagnostic-action.test.js`, `test/learning.test.js`, `test/learning-review.test.js`: Diagnostic state, 40% boundary math, PII omission.
   - `test/n5-gate.test.js`: Auth, locked timer, rubric/deductions, 100%-score zero-leak bypass, SHA-256 receipt.
   - `test/topic1.test.js`, `test/topic2.test.js`, `test/topic3.test.js`, `test/topic4.test.js`, `test/topic5.test.js`: All 5 N5 Topic Hubs (`13 + 6 + 6 + 10 + 7 = 42` modules, `126` interactive Quick Check items).
   - `test/phase4.test.js`: N5 Gates 02–06 (`100` marks each, sequential unlock & lecturer holds, zero-leak bypass, `N5G2`–`N5G6` receipts), N6 Modules 2–5 Hub (`8` modules / `24` Quick Checks covering Module 4 System Software & Module 5 Malware/Security), and multi-gate + `n6Hub` cohort diagnostics/cloud merge.
   - `test/office-ingest.test.js`: Real `.xlsx`, `.docx`, `.csv`, corrupt-file guard, and `public/packs/n5-careers-clinic.zip` OOXML parsing.
   - `test/lecturer.test.js`: PIN auth, issue triage, custom pathways, gate holds/audit log, cohort diagnostics, TXT/CSV exports.
   - `test/workflows.test.js`: Question bank, mock templates, asset integrity.
2. **Production Bundle (`npm run build`)**:
   - Vite production build + `scripts/offline.mjs` versioned Service Worker generation (`dist/sw.js`).


## 3. Delivery Completion Matrix · 4 December 2026

This section tracks the GitHub pilot backlog CL-01–CL-20 against repository, CI and deployment evidence. It is deliberately separate from syllabus coverage above. A merged change, green CI run or READY preview is not by itself acceptance of a task; human, curriculum, security and production checks remain explicit. GitHub issue IDs are retained as canonical task IDs; duplicate PR/deployment evidence is linked from the same row rather than counted as extra tasks.

**Scope and denominator:** the 30 November review baseline contained CL-01–CL-15 (15 tasks). Five pilot extensions, CL-16–CL-20, are now included, so the current denominator is 20. Eight tasks have concrete, traceable implementation/verification evidence but remain partial (**8/20 = 40% evidence-covered**). This is not a claim that 40% of acceptance criteria are complete: **0/20 are closed as fully accepted** on the evidence reviewed. The prior 15-task baseline has not been re-scored as a percentage because no comparable accepted-task numerator was supplied; retain it as 15 scoped tasks, not a fabricated percentage.

| Task | Delivery outcome / acceptance focus | Current evidence and exact revision | State at this review | Next concrete verification / blocker |
| --- | --- | --- | --- | --- |
| CL-01 | Audit learner-facing claims | CLAIMS.md at main 255669820fa5ac62b0acf47884aa7a1f08370f83; six routes opened in documented 390×844 Chromium preview | **Partial — route evidence recorded** | Teaching approver validates curriculum scope; product approver approves claim wording; complete point-of-use copy audit and rights register |
| CL-02 | Give students one clear next action | PR #26 merged to dev; merge 6d248b3e2664259db653010e6f57b049d4fb8229; CI run 47177140956 passed; dev preview READY | **Partial — CI + dev deployment verified** | Learner UAT: sign in/start, resume, next action, no-data/failed-save paths on phone and desktop |
| CL-03 | Explain progression and release criteria | Evidence-led dashboard/navigation included in PR #26 at merge 6d248b3e2664259db653010e6f57b049d4fb8229 | **Partial — implementation merged** | Verify displayed state against persisted evidence; confirm hold/release explanations and empty/error states with lecturer |
| CL-04 | Protect the mobile submission journey | PR #26 includes student-journey/navigation changes; CI passed at 6d248b3e2664259db653010e6f57b049d4fb8229 | **Partial — automated evidence only** | Real Android/iOS UAT: draft, attachment, submit, refresh/reopen, offline/reconnect, duplicate tap, receipt and keyboard/viewport |
| CL-05 | Make feedback produce a correction | feat/learning-continuity commit b3a39d620550b7ce46d13d6b7813d5675437d5e6; READY preview exists; branch not merged to dev | **Partial — branch preview only** | Promote after review; test error → worked example → correction → fresh practical task; reflection never affects marks/access |
| CL-06 | Integrate one Edu Labs gate end to end | Existing N5 Gate 01 and lecturer guide present; current CI on dev passed | **Partial — components exist, integrated lifecycle unproven** | Synthetic learner completes one selected gate; lecturer reviews source, rubric, attempt and reassessment |
| CL-07 | Prove identity and cohort boundaries | README and claims register describe local/demo boundaries and pending cohort/role proof; no server-side negative-access test attached | **Unverified / blocker** | Test learner, assigned lecturer, unrelated cohort and revoked account; prove server-side deny rules and answer-key isolation |
| CL-08 | Preserve attempts and source versions | PR #25 merged to dev; assessment ownership/recovery tests passed in CI lineage; merge ancestry in dev | **Partial — automated recovery coverage** | Cross-device draft resume, safe retry idempotency, immutable item/rubric versions and duplicate submission test |
| CL-09 | Calibrate automated marking against lecturer judgments | No current labelled calibration evidence or completed moderation dataset located | **Unverified / blocker** | Build anonymised fixtures for paraphrase, keyword-rich wrong answer, partial credit and equivalent formulas; compare blind lecturer labels; uncertain cases go to moderation |
| CL-10 | Rehearse backup restore and rollback | No restore drill, synthetic recovery receipt or incident-response evidence located | **Unverified / blocker** | Restore synthetic submission + rubric + one mark; prove alert/rollback and record responder/recovery time |
| CL-11 | Assign claims and curriculum ownership | CLAIMS.md records product/teaching approver designation; curriculum validation and asset-level rights decisions explicitly pending | **Partial — ownership named, approvals open** | Approver signs current N5/N6 syllabus mapping and records reuse rights for each imported source/asset |
| CL-12 | Deliver lecturer pack for pilot gate | N5-LECTURER-GATE.md exists with demonstration, correction, reassessment and lecturer decision script | **Partial — artifact present** | Second lecturer independently delivers lesson using synthetic learner; compare decisions and record moderation variance |
| CL-13 | Run a scored N5 cohort pilot | No scored cohort outcomes, device/accessibility log or go/no-go decision located | **Human UAT / not started** | Requires CL-15 and CL-20; obtain consented pilot cohort, capture first-task/reassessment/support outcomes and decide expansion |
| CL-14 | Define student privacy and support | README/CLAIMS disclosures exist; privacy/support acceptance and reflection export test not evidenced | **Unverified / owner approval + technical test** | Verify optional reflections private by default, absent from exports, access/retention/support terms published and approved |
| CL-15 | Rehearse first teaching week | No completed scenario rehearsal or named backup outcomes located | **Human UAT / not started** | Rehearse enrolment, absent lecturer, disputed mark and changed lesson; assign primary/backup and record outcomes |
| CL-16 | Detect learning leaks and recommend recovery | Backlog issue only; no merged implementation/evidence identified | **Unverified / not started** | Implement explainable confidence/error classification with sparse-evidence fallback and lecturer override |
| CL-17 | Test retention and transfer before progression | Backlog issue only; no delayed recheck evidence identified | **Unverified / not started** | Fresh no-cue scenario + delayed recheck; lecturer sees both outcomes and transfer rationale |
| CL-18 | Handle suspected exposure of live assessment items | Backlog issue only; no item replacement/history-preservation test identified | **Unverified / not started** | Add flag/review/replacement workflow; prove attempt history remains and flag triggers no automatic penalty |
| CL-19 | Replay decisions and compare recovery paths | Backlog issue only; no reproducible historic mark/replay evidence identified | **Unverified / not started** | Replay synthetic historic mark; diff proposed rubric/recovery decision with auditable reviewer explanation |
| CL-20 | Make proof of the student journey a release gate | Backlog issue only; PR #26 CI is not the requested full lifecycle release gate | **Unverified / release blocker** | Gate promotion on linked passing sign-in → diagnostic → submission → marking → feedback → lecturer review → fresh reassessment evidence |

### Branch, CI and deployment evidence

- Repository default branch is main. At review: main = a5b6d896ddc6b5f6fc36e43224c58d9c88935269; dev = 6d248b3e2664259db653010e6f57b049d4fb8229; preview = d3f57239f4292af1336218def5dd18d90df1e888.
- dev vs main is **diverged**: dev is 15 commits ahead and 2 behind (merge base d3f57239f4292af1336218def5dd18d90df1e888). Do not force-reset; reconcile the two main-only commits before promotion.
- preview is 2 commits behind main and has no unique commits relative to the common base. feat/student-journey is an ancestor of dev after PR #26. fix/qualification-navigation is 16 commits behind dev after its main merge; do not revive it. feat/learning-continuity is one commit ahead of dev and has not been merged. docs/community-health-issue-template and docs/community-standards are historical merged branches; remove only after confirming no unique work. fix/assessment-resume-integrity was merged via PR #25; verify it is now an ancestor before cleanup. All listed branches are unprotected.
- Latest dev CI: [run 47177140956](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/47177140956), commit 6d248b3e2664259db653010e6f57b049d4fb8229, push event, completed **success** on 3 December 2026.
- Production alias [sankofa-computelab.vercel.app](https://sankofa-computelab.vercel.app) is **READY** at production deployment dpl_EiiSRNkEgEkpDrz9eiu7vLcZg4i4, commit a5b6d896ddc6b5f6fc36e43224c58d9c88935269 (30 November 2026). It does not contain the latest dev merge.
- Latest feature preview deployment dpl_AiSQ746KxrmsBVsJ2xXF1zFt9zRx is **READY** for feat/learning-continuity commit b3a39d620550b7ce46d13d6b7813d5675437d5e6; this is not the production alias and not evidence of promotion.
- Open GitHub PRs: none returned. Merged PRs this cycle: [#25](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/25) and [#26](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/26) into dev; [#24](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/24) into main. All 20 CL issues remain open; issue state is not acceptance state.

### Next work that does not require owner decisions

1. Reconcile dev with the two main-only commits using a merge (not reset), resolve conflicts, run full CI, and produce a reviewed promotion PR.
2. Review and promote feat/learning-continuity only after checking its diff against current dev; it has a READY preview but is still a one-commit feature branch.
3. Add automated negative tests for stale/foreign qualification state, duplicate submission and non-destructive recovery; retain source-version fixtures.
4. Add the CL-20 journey contract to CI as a required evidence artifact; keep human UAT as a separate required release approval.
5. Prepare synthetic test accounts, sample files and a mobile UAT script without using real student data.
6. Add a restore/rollback rehearsal script and a reproducible marking calibration fixture set.

**Evidence limitations:** GitHub and Vercel metadata, commit ancestry, repository documents and CI status were readable. No local browser/device session, real learner/lecturer credentials, cohort database access, or human classroom UAT was available in this review. Therefore no live interactive student journey, server-side cohort isolation, cross-device persistence, backup restore, curriculum sign-off or pilot outcome is claimed as verified.


---

## Weekly Review Addendum — 11 December 2026

This addendum supersedes the branch, CI, PR and release observations in the 4 December section above. Task identifiers CL-01–CL-20 are unchanged. The scope remains **20 tasks**; no new CL task was added this week.

### Progress against 4 December baseline

- Evidence-covered implementation/verification: **8/20 (40%)**, unchanged from the previous baseline. No new task has sufficient acceptance evidence to increase this conservative numerator.
- Fully accepted/closed tasks: **0/20**, unchanged. All 20 canonical CL issues remain open.
- Scope: **20 → 20** (no denominator change). Do not count PRs, branches, deployments or duplicate issue references as additional tasks.
- PR #27 merged approved pilot disclosure wording for CL-01, and PR #28 merged the 1.1.0-rc.2 release candidate. These are meaningful implementation/release changes, but do not independently satisfy the outstanding CL acceptance checks or human approvals.

### Current branch and pull-request state

Repository branch API snapshot on 11 December:
- `main`: `f4b322571e8782e6924f8f5f326db333ba48ac96`
- `dev`: `f4b322571e8782e6924f8f5f326db333ba48ac96`
- `preview`: `f4b322571e8782e6924f8f5f326db333ba48ac96`

These three release branches now point to the same exact commit. This resolves the prior 4 December dev/main/preview divergence. The merge commit is PR #28, “ComputeLab 1.1.0-rc.2 release candidate”, merged 10 December 2026. It has two parents: matrix commit `6f42be8a723f35379cd2ac0bbad373630e12f27a` and release candidate commit `35d578d017583c3c8ade2dc441f37d77fd1787d0`.

Other visible branches at this snapshot:
- `sankofa/compute-release-dec10`: `35d578d017583c3c8ade2dc441f37d77fd1787d0` (merged through PR #28; cleanup candidate after retention check).
- `fix/cl-01-pilot-claims`: `a7c967a0a2b77daa7e14a2313b8af1da5d8c592a` (merged through PR #27; cleanup candidate).
- `p0/claims-evidence`: `f74ee82d912c368d55627a4b92a57ac7a3ba9026` (historical merged branch; verify ancestry before cleanup).
- `fix/qualification-navigation`: `67231c24db49de9558fd30103db86a25e075b4cf` (historical PR #24 branch; do not revive without a fresh diff).
- `fix/assessment-resume-integrity`: `1b58626495f52010b769aadc85957b285328102b` (historical PR #25 branch; verify ancestry before cleanup).
- `docs/community-health-issue-template`: `92b580597868a352328676379d5e97a1d1b049f5` and `docs/community-standards`: `569efa81449b4f24ddf28b84c9a90e063c05580d` (historical PR #22/#21 branches; verify ancestry before cleanup).
- `fix/assessment-resume-integrity` and other feature branches should not be deleted solely because a PR is closed; compare exact ancestry and ensure no unique commits first.

The branch API also reports these branches as unprotected. Branch protection/ruleset enforcement remains a release-hardening task.

### CI evidence at the common release revision

All three release branches have completed successful ComputeLab CI on the same merge revision:
- [dev run 48501168556](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/48501168556) — success, `f4b322571e8782e6924f8f5f326db333ba48ac96`.
- [preview run 48501384122](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/48501384122) — success, same SHA.
- [main run 48501735555](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/48501735555) — success, same SHA.

Earlier failures on `fix/cl-01-pilot-claims` at `3484cc4a`, `585d1c9a` and `a49f4548` were followed by successful CI on `a7c967a0` and successful CI on the final release SHA. They are historical branch-run failures, not a current red CI on main/dev/preview. Keep them visible in history; do not report them as unresolved current failures.

### Pull requests and issue deduplication

No open PRs were returned. Relevant merged PRs this cycle:
- [PR #27](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/27) — approved pilot disclosure wording; merged to main 10 December.
- [PR #28](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/28) — ComputeLab 1.1.0-rc.2; merged to dev 10 December, subsequently present at the common main/dev/preview SHA.
- [PR #26](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/26) — student journey/navigation; merged to dev 3 December.
- [PR #25](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/25) — assessment resume integrity; merged to dev 30 November.
- [PR #24](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/24) — qualification navigation; merged to main 30 November.

All **20 canonical CL issues (#1–#20) remain open** as of this review. Issue state is not equivalent to task acceptance. Keep one CL issue as the source of truth per task; attach PRs, CI runs, deployments and test evidence to that task rather than creating duplicate work items. CL-01 and CL-02 were updated on 10 December; CL-20 was also updated on 10 December.

### Verification classification

| Classification | Current result | Evidence / limitation |
| --- | --- | --- |
| Locally/repository verified | Release branches converge at `f4b32257`; PR #27/#28 merged; CI workflow reports success | GitHub branch, PR, commit and Actions APIs. No local checkout/browser test was run in this automation. |
| CI verified | **3/3** release-branch runs successful on exact SHA `f4b32257` | Run links above. CI success is not a human acceptance result. |
| Deployment verified | **Not verified this run** | Vercel project/deployment lookup returned no matching project/deployment in the connected Vercel account; GitHub deployment collection was not accessible through the approved fetch endpoint. Do not infer production deployment from merged PR or green CI. |
| Unverified | CL-07 server-side cohort isolation; CL-09 marking calibration; CL-10 restore/rollback; CL-14 privacy/support acceptance; CL-16–CL-19 new learning-intelligence workflows; full CL-20 journey gate | No attached passing acceptance artifacts found in the matrix evidence. |
| Blocked / approval-dependent | CL-01 final curriculum/claims and asset-rights approval; CL-11 ownership/sign-off; CL-14 policy approval | Requires designated teaching/product/owner approvals and documented decisions. |
| Human UAT | CL-02–CL-06, CL-12, CL-13, CL-15 and CL-20 still need appropriate learner/lecturer/device or pilot evidence | Requires synthetic learner/lecturer rehearsal and then consented classroom participants where specified. Physical Android/iOS testing is not evidenced. |

### Concrete next verification steps

1. **CL-20 release journey:** execute a synthetic account journey from sign-in → diagnostic → submission → marking → feedback → lecturer review → fresh reassessment. Capture revision, environment, test account role, timestamps and redacted screenshots/logs. Add a CI artifact/required check for automated portions; keep human sign-off separate.
2. **CL-07 cohort isolation:** test learner A, learner B in another cohort, assigned lecturer, unassigned lecturer and revoked user against API endpoints and storage objects. Every unauthorized read/write must fail server-side, not merely disappear from the UI.
3. **CL-08 assessment recovery:** submit, interrupt network, refresh, resume on another device, retry the same submission and change item/rubric version. Assert one canonical attempt, preserved history and explicit source version.
4. **CL-09 marking calibration:** create anonymised labelled cases for paraphrase, partial credit, plausible-but-wrong keyword answers and equivalent spreadsheet formulas. Compare blind lecturer marks with automated marks; define tolerance and mandatory moderation cases before enabling consequential marking.
5. **CL-10 recovery:** restore a synthetic learner submission, rubric and mark into an isolated environment; verify hashes, audit history, access controls and rollback procedure.
6. **CL-04 mobile UAT:** test current iOS Safari and Android Chrome on physical devices: keyboard/viewport, attachment, draft, submit, refresh, offline/reconnect, duplicate taps and receipt retrieval.
7. **Branch protection:** enable required CI and review checks on main/dev/preview only after confirming the correct maintainers and required-check names; do not change access or reviewer policy without approval.
8. **Branch cleanup:** compare each historical branch against main and delete only branches with no unique commits or required release evidence.

### Deployment access and release limitation

The connected Vercel project search and deployment listing returned no matching ComputeLab project/deployments. Therefore the prior 4 December production deployment reference is historical only; this run cannot confirm whether the 10 December release reached the production alias. Required next evidence: Vercel project access for the connected team, then deployment details showing the production alias, deployment ID, state and Git SHA. Until then, production deployment and live route behavior remain **unverified**.

### Priority order — work that can proceed without owner decisions

1. Add automated CL-20 journey contract and redacted evidence artifact; do not claim the human gate is satisfied.
2. Add CL-07 negative authorization tests using synthetic roles/cohorts.
3. Expand CL-08 interrupted-save, idempotency and version-history tests.
4. Build CL-09 synthetic calibration fixtures and reporting (do not enable consequential auto-marking).
5. Create CL-10 isolated restore/rollback rehearsal tooling.
6. Prepare CL-04 Android/iOS test script and synthetic attachment pack.
7. Produce a safe branch-cleanup candidate list after ancestry checks; do not delete protected evidence or alter branch protections without review.
8. Obtain Vercel project access before any deployment promotion claim.

**Access statement:** GitHub repository, branches, issues, PRs, commits and Actions metadata were accessible. The Vercel connection did not return the ComputeLab project. No production database, real student/lecturer credentials, physical devices or classroom participants were available. No live cohort, cross-device production journey, backup restore, curriculum sign-off or scored pilot is claimed as verified.


---

## Weekly Review Addendum — 18 December 2026

This addendum preserves the canonical CL-01–CL-20 task IDs and the prior 20-task scope. It supersedes time-sensitive branch/CI/issue observations above only where explicitly stated.

### Progress against 11 December baseline

- Evidence-covered tasks: **8/20 (40%)**, unchanged from the 11 December conservative baseline. No newly inspected evidence was sufficient to promote another task to evidence-covered/accepted status.
- Fully accepted tasks: **0/20**; all 20 canonical CL issues remain open.
- Scope: **20 → 20**; no denominator change. PRs, commits, workflow runs and duplicate references are evidence for existing tasks, not additional tasks.

### Repository snapshot

- Active branches returned by GitHub branch search: `dev`, `main`, `preview`. No additional branches were returned (the branch search cursor was exhausted).
- The previous review recorded all three at `f4b322571e8782e6924f8f5f326db333ba48ac96`. New commits now exist after that baseline:
  - `ba0e503c9e8e127d6dd064f01711cc15175ec250`
  - `9fc2f73a17f8991fe21a2a2b69eb8cb729bac860`
  - `c1977c8327fda4070eda94c51645701713cf6152`
- Latest repository commit search result: [ba0e503c](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/commit/ba0e503c9e8e127d6dd064f01711cc15175ec250). The branch search endpoint returned branch names only, not head SHAs, so exact current head-to-branch mapping and ahead/behind counts could not be confirmed in this run. Do not assume the three branches remain synchronized.

### CI results

GitHub Actions push-event lookup returned successful ComputeLab CI runs for each of the following exact revisions:

- [ba0e503c — run 49034878468](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/49034878468), plus runs 49034874143 and 49032550268.
- [9fc2f73a — run 49032364498](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/49032364498).
- [c1977c83 — run 48735797407](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/48735797407).
- Baseline merge revision [f4b32257 — run 48501735555](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/48501735555); preview and dev runs 48501384122 and 48501168556 also succeeded.

These are successful CI results on the named SHAs. They do not establish that every current branch head has passed unless the branch-to-SHA mapping is confirmed.

### Issues, PRs and deduplication

- GitHub issue search returned **20 open canonical issues**, CL-01 through CL-20. [Open issues](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/issues?q=is%3Aissue+is%3Aopen).
- The connected GitHub search endpoint did not reliably distinguish PRs from issues when queried with the PR qualifier; its results contained the CL issue records. Therefore the current open-PR count is **not verified** in this run. [Pull requests page](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pulls).
- Continue one canonical CL issue per acceptance outcome. Link commits, PRs, CI runs and deployment evidence to the existing issue; do not create duplicate tickets for the same requirement.

### Verification classification

| Class | Current evidence |
| --- | --- |
| Repository verified | Three named active branches returned; latest commit search includes ba0e503c. Exact branch head SHA mapping remains unavailable from the branch search response. |
| CI verified | Successful push-triggered ComputeLab CI for ba0e503c, 9fc2f73a, c1977c83 and the prior f4b32257 release revision. |
| Deployment verified | **None this run.** Vercel explicitly reports no project linked to this repository/commit for both production and preview lookups. |
| Unverified | CL-07 server-side cohort isolation; CL-08 cross-device attempt recovery/idempotency; CL-09 marking calibration; CL-10 restore/rollback; CL-16–CL-19 learning-intelligence, transfer, exposure and replay workflows; complete CL-20 release journey. |
| Blocked / approval-dependent | CL-01 claims and curriculum/asset-rights approval; CL-11 named teaching/product ownership and approvals; CL-14 privacy/support policy approval. |
| Human UAT | CL-04 physical Android/iOS submission; CL-12 independent lecturer delivery; CL-13 scored N5 cohort pilot; CL-15 first-week rehearsal; learner/lecturer usability and end-to-end CL-20 sign-off. |

### Concrete verification actions

1. Fetch each branch ref SHA directly and compare `dev...main`, `preview...main`; record ahead/behind counts and inspect unique commits before any merge or cleanup.
2. For CL-20, run synthetic sign-in → diagnostic → submission → marking → feedback → lecturer review → fresh reassessment; attach revision-bound logs and screenshots, and make the automated evidence artifact a required release check. Human sign-off remains separate.
3. For CL-07, test learner, assigned lecturer, unrelated-cohort lecturer and revoked account against server endpoints and storage; prove unauthorized access is denied server-side.
4. For CL-08, interrupt a submission, retry it, resume on another device and verify one canonical attempt plus immutable item/rubric versions.
5. For CL-09, compare anonymised paraphrase, partial-credit, keyword-rich wrong-answer and equivalent-formula fixtures against blind lecturer labels; route uncertain cases to moderation.
6. For CL-10, restore a synthetic submission, rubric and mark into an isolated environment; verify audit history, hashes and rollback.
7. For CL-04, test physical Android Chrome and iOS Safari: keyboard/viewport, attachment, draft, submit, refresh, offline/reconnect, duplicate tap and receipt.
8. For CL-12/15, have a second lecturer deliver the pack and rehearse enrolment, absence, disputed mark and lesson-change scenarios with recorded outcomes.

### Work that can proceed without owner decisions

1. Add synthetic CL-07 authorization-negative tests.
2. Expand CL-08 retry/idempotency and version-history tests.
3. Build CL-09 labelled calibration fixtures without enabling consequential automated marking.
4. Add isolated CL-10 restore/rollback tooling.
5. Implement automated portions of the CL-20 journey evidence gate while preserving a separate human approval.
6. Prepare physical-device UAT scripts and synthetic Office attachments.
7. Reconcile branch heads using explicit SHAs; do not reset branches or delete historical branches without ancestry checks.

### Access limitations

GitHub branch names, commit search, open issues, file content and Actions run metadata were accessible. The branch search response did not provide head SHAs. The PR-qualified search returned issue-shaped CL records and could not establish an accurate open-PR count. Vercel returned: **no Vercel project is linked to this repository or commit**, for both production and preview. No local checkout/browser, production database, learner/lecturer credentials, physical devices or classroom participants were available. Accordingly, live deployment, production route behavior, server-side cohort isolation, cross-device recovery, restore rehearsal and human UAT are not claimed as verified.


---

## Weekly Review Addendum — 25 December 2026

This addendum preserves all canonical task IDs CL-01–CL-20 and the existing syllabus matrix. It supersedes only the time-sensitive repository/CI/PR observations in the 18 December addendum.

### Progress against 18 December baseline

- Evidence-covered tasks: **8/20 (40%)**, unchanged. PR #31 adds meaningful automated and local-preview evidence for learner recovery/navigation, but CL-01, CL-02, CL-04, CL-08 and CL-20 remain open for their distinct acceptance conditions; the evidence is not counted as five completed tasks.
- Fully accepted tasks: **0/20**. All 20 canonical CL issues remain open.
- Scope: **20 → 20**, no denominator change. PRs, branches, test runs and screenshots remain evidence attached to existing CL issues, not additional tasks.

### Active branches and current revision evidence

GitHub branch search returned four branch names:
- `main`
- `dev`
- `preview`
- `fix/learner-recovery-1222`

The branch-search response supplies names only, not head SHAs. Therefore exact current head-to-branch mapping, branch protection state and ahead/behind counts are **not verified** this run. Do not assume the release branches remain synchronized. PR #31 identifies reviewed feature commit `6a624dac6910d1d5f4440015c7b1e335a85cbedb`; verify its live head ref before merge.

Latest previously identified main merge remains `ba0e503c9e8e127d6dd064f01711cc15175ec250` (PR #30). Its successful CI run is [49034878468](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/49034878468). Earlier CI also passed on `9fc2f73a17f8991fe21a2a2b69eb8cb729bac860` ([run 49032364498](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/49032364498)) and `c1977c8327fda4070eda94c51645701713cf6152` ([run 48735797407](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/48735797407)).

### New open PR and CI evidence

[PR #31 — Make the next learner action recoverable in a local-only practice preview](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/31) is **open and draft**, created 22 December 2026. It contributes to existing issues #1, #2, #4, #8 and #20; do not create duplicate tickets.

Reviewed feature revision: `6a624dac6910d1d5f4440015c7b1e335a85cbedb`.

- [Push CI run 50983532384](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/50983532384) — completed successfully on the exact reviewed revision.
- PR description reports PR CI run [50983540532](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/50983540532), 90 passed / zero skipped, both build modes, Chromium replay at four widths, touch replay at Chromium 360×800 and WebKit 390×844, local save/read-back, stale-tab, archive recovery, keyboard navigation, offline reload, and private review export. Synthetic captures are in [artifact 17515132815](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/50983540532/artifacts/17515132815), reported with 14-day retention. These details are PR-reported evidence; the connected Actions lookup independently confirmed the successful push run, not the full browser execution.
- PR reports the protected preview returned HTTP 200 with shared records disabled and shared operations rejected by client/router/upload guards. This is **PR-reported preview smoke evidence**, not proof of production deployment or server-side role isolation.
- Known residual: at the narrowest tested viewport the primary action still requires scrolling. Real-phone recovery, cross-account authorization, durable server receipts and independent lecturer delivery remain unverified.
- Preview is intentionally local-only/synthetic until identity and cohort controls are established. Do not promote the PR as proof of CL-07 or lecturer delivery.

### Issues and deduplication

GitHub issue search returns the canonical CL issue set #1–#20 as open. [Open issues](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/issues?q=is%3Aissue+is%3Aopen). PR search returns one open PR: [#31](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/31). Existing issue links in PR #31 are the correct deduplication map: #1, #2, #4, #8 and #20. No additional CL task IDs or duplicate issues should be created for this work.

### Verification classification

| Class | Current result |
| --- | --- |
| Repository / locally verified | GitHub returned four active branch names; PR #31 is open draft; feature commit `6a624dac...` is identified. No local checkout was run in this automation. Branch head SHAs remain unavailable from branch search. |
| CI verified | Push CI run 50983532384 succeeded on exact revision `6a624dac...`. Prior CI successes remain on `ba0e503c...`, `9fc2f73a...` and `c1977c83...`; these do not prove every current branch head is green. |
| Deployment verified | No Vercel project for this repository was returned. PR #31 reports protected preview HTTP 200, but no Vercel deployment ID, production alias or exact deployed SHA was independently returned. Production deployment is **not verified**. |
| Unverified | CL-07 server-side cross-account/cohort isolation; CL-08 durable cross-device recovery and idempotency; CL-09 lecturer calibration; CL-10 restore/rollback; CL-14 policy acceptance; CL-16–CL-19; durable receipts; production journey. |
| Blocked / approval-dependent | CL-01 final teaching/product claims and asset-rights approval; CL-11 curriculum/ownership sign-off; CL-14 privacy/support policy approval; PR #31 merge/release review. |
| Human UAT | Physical Android/iOS recovery and attachments; independent lecturer delivery; scored N5 cohort; first-week rehearsal; end-to-end learner/lecturer acceptance. Local browser automation does not satisfy these. |

### Concrete verification and next actions

1. Fetch exact heads for `main`, `dev`, `preview`, and `fix/learner-recovery-1222`; compare refs and inspect unique commits before merge. Do not reset or delete branches based on names alone.
2. Review PR #31 diff and all CI/artifacts; confirm the reported 90-pass suite and both build modes from the run itself. Resolve the narrow-viewport primary-action usability issue or explicitly document accepted behavior before merge.
3. Verify local-only guards are enforced at server/API and storage boundaries, not only UI/router layers. Test unrelated cohort, revoked account, lecturer and learner roles; ensure no shared record/answer-key leakage.
4. For CL-08, test real cross-device durable receipt, interrupted upload, retry/idempotency, stale tab and source-version retention against a configured backend. The local-only preview is not evidence of production persistence.
5. Keep CL-20's automated journey artifact as a required CI gate, but require a separately recorded human approval for lecturer and learner acceptance.
6. Prepare physical Android Chrome and iOS Safari tests: keyboard/viewport, course switching, attachment, draft, interrupted save, reload, offline/reconnect, duplicate submission and receipt retrieval.
7. Continue CL-09 calibration fixtures and CL-10 isolated restore/rollback tooling without enabling consequential automated marking or touching real student data.
8. Obtain Vercel project visibility and verify a deployment record with project, deployment ID, production alias, state and exact Git SHA before claiming release.

### Access limitations

GitHub branch-name search, issues, PR search, file content and commit-specific Actions metadata were available. The branch search did not return head SHAs. Vercel team context was accessible, but its linked-project list contained no `sankofa-computelab` project and project search returned zero matches. Thus no current Vercel deployment record, production alias or deployed SHA could be verified. No local checkout, real learner/lecturer accounts, production database, physical devices or classroom participants were available. Do not claim production deployment, server-side isolation, durable cross-device recovery, backup restoration or human UAT as complete.


---

## Weekly Review Addendum — 1 January 2027

This addendum preserves the original syllabus matrix and canonical task IDs CL-01–CL-20. It supersedes only time-sensitive repository, CI, issue/PR and deployment observations from 25 December 2026.

### Progress against 25 December baseline

- Evidence-covered tasks: **8/20 (40%)**, unchanged from 25 December.
- Fully accepted tasks: **0/20**. The new issue #32 records additional recovery and device acceptance work, but maps to existing CL-03, CL-04, CL-05 and CL-20; it is not a new task.
- Scope: **20 → 20 canonical tasks**, no denominator change. GitHub currently has **21 open issues** because issue #32 is a supplementary verification ticket, not CL-21. Keep it deduplicated against the existing CL issues.

### Exact active branch heads

GitHub branch search returned four active branch names: `main`, `dev`, `preview`, and `integration/studio-acceptance`.

Individual branch lookup verified:
- `main`: `9fb774556e750e7fa0d75926cbdd98dd0b5ff6dd` (25 December matrix review commit).
- `dev`: `473f7dac0476015de48b147bd2fb442eb7f0a97d` (30 December merge of PR #33).
- `preview`: `ba0e503c9e8e127d6dd064f01711cc15175ec250` (12 December merge of PR #30).
- `integration/studio-acceptance`: active branch name returned; direct branch endpoint rejected slash-containing ref path, so its current head SHA is **not independently verified**. PR #33 records its merged head as `65d470f4610db799e4be6fa2592688847dd3a86d`.

Release branches are **not synchronized**: dev is ahead of main through PR #33, while preview remains on the older 12 December revision. PR #34 is the open dev-to-main promotion PR. Do not claim main/preview contain the 30 December integration.

### CI — exact revisions

- [Run 52654430139](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/52654430139): **success**, push on `dev`, exact SHA `473f7dac0476015de48b147bd2fb442eb7f0a97d`, created 30 December 2026.
- [Run 51745306802](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/51745306802): **success**, push on `main`, exact SHA `9fb774556e750e7fa0d75926cbdd98dd0b5ff6dd`, created 25 December 2026.
- [Run 49034878468](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/actions/runs/49034878468): **success**, push on `preview`, exact SHA `ba0e503c9e8e127d6dd064f01711cc15175ec250`, created 12 December 2026.

These are successful runs on the named heads; no new run was found for preview after 12 December. The successful dev CI does not establish production deployment.

### Pull requests

- [PR #33 — Integration/studio acceptance](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/33): **merged 30 December 2026** into dev. Merge commit / dev head: `473f7dac0476015de48b147bd2fb442eb7f0a97d`; merged head reported as `65d470f4610db799e4be6fa2592688847dd3a86d`.
- [PR #34 — Dev](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/34): **open**, base `main`, head `dev`; head SHA `473f7dac0476015de48b147bd2fb442eb7f0a97d`, base SHA `9fb774556e750e7fa0d75926cbdd98dd0b5ff6dd`. The PR body is still generic boilerplate with unchecked verification/rollout fields. Treat promotion as not ready for approval until exact acceptance evidence, deployment/rollback plan and UAT limitations are recorded.
- No other open PR was returned by repository-scoped open-PR search.

### Issues and deduplication

Repository-scoped issue search returned **21 open issues**:
- Canonical CL-01–CL-20: all remain open.
- [Issue #32 — Verify local practice recovery across device restarts and landscape layouts](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/issues/32), opened 29 December 2026. It explicitly maps to existing CL-03, CL-04, CL-05 and CL-20. Do not create another task or duplicate issue.

Issue #32 reports PR #31's 90 local tests and preview HTTP 200, while keeping acceptance open. Its concrete outstanding checks are:
1. Landscape touch and keyboard focus at mobile/tablet layouts (CL-05).
2. Distinct offline answers after a cold restart in Android Chrome and iPhone Safari (CL-03/CL-04).
3. Synthetic local-only practice only; verify no shared writes or lecturer-delivery claims.
4. Retain preview denial until the acceptance evidence is reviewed.

PR #31 remains referenced in the prior addendum; its implementation evidence is not an acceptance substitute. Do not count issue #32 or PR #31 as separate completed tasks.

### Verification classification

| Class | Current evidence |
| --- | --- |
| Locally / repository verified | GitHub metadata confirms branch heads for main, dev and preview, PR #33 merge, PR #34 open and issue #32. No local clone or local test execution was performed in this scheduled review. |
| CI verified | Dev SHA `473f7dac...` passed run 52654430139; main SHA `9fb77455...` passed run 51745306802; preview SHA `ba0e503c...` passed run 49034878468. |
| Deployment verified | **None this run.** Vercel project search for `sankofa-computelab` and `sankofa-computelab.vercel.app` returned zero projects; deployment lookup for the app returned zero records. No deployment ID, production alias or deployed SHA can be verified. |
| Unverified | PR #34 promotion and its full checks; integration branch current head; production route; server-side cohort isolation; durable cross-device persistence/receipts; marking calibration; backup restore/rollback; all human acceptance criteria. |
| Blocked / approval-dependent | PR #34 requires meaningful promotion evidence rather than boilerplate. CL-01/CL-11 curriculum, claims and asset-rights approval; CL-14 privacy/support policy approval. Vercel project access is missing for deployment verification. |
| Human UAT | Android Chrome and iPhone Safari cold-restart/offline recovery; landscape touch/focus; physical attachment/submission; independent lecturer delivery/moderation; scored N5 cohort and first-week rehearsal. |

### Regression and release risks

- **Branch drift:** dev (`473f7dac...`) is ahead of main (`9fb77455...`) and preview (`ba0e503c...`). Preview is materially stale relative to the latest integration.
- **Promotion evidence gap:** PR #34's generic unchecked template does not establish acceptance or rollback readiness.
- **Device recovery gap:** issue #32 explicitly leaves cold-restart/offline answer persistence and landscape/focus checks outstanding.
- **Deployment gap:** no Vercel project or deployment records are visible through the connected Vercel account. Do not call the current app production-deployed based on historical URL knowledge or CI.

### Work that can proceed without owner decisions

1. Review PR #34 diff and checks; replace boilerplate with a revision-specific release summary, exact CI links, linked CL issue IDs, rollback steps and honest UAT/deployment status.
2. Compare `main...dev` and `preview...dev`; inventory unique commits and changed files. Do not force-push, reset or delete branches.
3. Review PR #33 integration changes against the existing matrix; preserve task IDs and attach evidence to existing CL issues.
4. Extend automated tests for landscape focus, offline cold restart, distinct N5/N6 answer state, stale-tab recovery and no-shared-write preview guards.
5. Prepare a reproducible Android Chrome / iPhone Safari UAT protocol with expected results, synthetic fixtures and evidence capture.
6. Continue CL-07 authorization boundary tests, CL-08 idempotent persistence tests, CL-09 lecturer calibration fixtures, CL-10 synthetic restore/rollback rehearsal and CL-20 journey evidence gate.
7. Obtain Vercel project visibility and verify a real deployment record (project, deployment ID, target, alias, state and exact Git SHA) before making any production claim.

### Access limitations

GitHub repository metadata, branch lookups (except direct slash-containing integration ref), issue search, PR search, matrix content and commit-specific Actions runs were accessible. Vercel project searches for both app name and production domain returned zero projects; deployment search returned zero records. No local checkout/test execution, production database, learner/lecturer accounts, physical devices or classroom participants were available. Production deployment, server-side security, durable cross-device behavior, backup recovery and human UAT must remain unverified until their respective evidence is supplied.
