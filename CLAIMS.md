# Learner claims and review evidence

This first hourglass pass starts with six broad learner promises, narrows them to one overview disclosure, and checks the result across six real routes on a 390 × 844 Chromium viewport.

| Claim | Evidence in the app | Remaining approval |
| --- | --- | --- |
| Curriculum coverage | Mastery pathway presents selected level-specific practice | Teaching approver to validate scope against the current syllabus |
| Marking | Practice Hub provides timed quiz scoring and practical self-marking | Teaching approver to validate assessment language |
| Evidence | Assignments describes local receipts and attachments | Product approver to confirm the classroom handoff |
| Progress | My Progress displays history saved by this browser | Product approver to confirm the storage wording |
| Lecturer review | Feedback identifies the same-device message boundary | Product approver to confirm support arrangements |
| Notifications | College Notices identifies local device testing and the live delivery dependency | Product approver to confirm delivery scope |

The production preview opened all six destinations from the disclosure. This checks navigation and discoverability. Submission, persistence and lecturer review require their own end-to-end evidence. Curriculum sign-off and site-wide point-of-use copy review remain open.

> **N5 Gate 01 Student Flow (`#n5-gate`) & Phase 3 Backend**: Implements the student-side Gate 01 cycle (WebCrypto local auth/passphrase lock, 50-minute timed gate, rubric & leak diagnostics, targeted recovery drills, 3-question reassessment, and downloadable SHA-256 submission receipt) alongside Phase 3 private Vercel Blob archival (`sankofa-computelab-evidence`), Python/Node OOXML rubric grading (`/api/artifacts/upload`, `/api/py_grade`), and cross-device Lecturer Console moderation sync (`/api/cohort/*`, `/api/lecturer/*`).

## Wording approval and hosted evidence

The product owner approved the six revised learner disclosures on 5 December 2026. Campus-manager curriculum endorsement follows pilot release. Two to three campus managers will review the shipped curriculum.

- [Mastery Pathway](https://sankofa-computelab.vercel.app/#learning) displayed selected practice and a device-local evidence label. Attachment persistence and review export still need a hosted demonstration.
- [Practice Hub](https://sankofa-computelab.vercel.app/#practice) restored all six N6 quiz answers after refresh and scored the submitted attempt 6/6. [My Progress](https://sankofa-computelab.vercel.app/#progress) displayed 100% for the attempt.
- [Feedback](https://sankofa-computelab.vercel.app/#feedback) showed Save local note. Save and reload were not exercised.
- [College Notices](https://sankofa-computelab.vercel.app/#notices) displayed a notice and reported that the device notification test needed browser permission. Delivery was not exercised.

The wider point-of-use audit and hosted N5, Office evidence and lecturer round-trip checks remain open. The revised disclosure limits the claims made on the overview while that evidence is gathered.

## Legacy verification reference

The [Compu Master student browser flow](https://github.com/Sankofa-Digital-Studio/compu-master/blob/main/docs/student-browser-verification-flow.md) records observable outcomes for learner identity, gate start, saved results, recovery and assigned support. Use those checkpoints for the remaining hosted N5 run. Check that the overview offers one action for a fresh learner, a learner resuming an attempt and a learner with released feedback. Confirm each action opens the correct attempt or feedback record. Legacy routes and event names belong to Compu Master. This reference is a test design for [CL-02](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/issues/2).

## Component library candidates

CapabilityDisclosure accepts a label and an array of titled descriptions and destinations. It uses native keyboard-operable details and summary elements and the existing surface, text, border and accent tokens. Compare it with the library's SingleOpenAccordion before proposing a shared export. The course Select and IconTile are secondary candidates once another consuming screen demonstrates the need. Keep ComputeLab curriculum copy in the application.


## 22 December candidate audit for local practice

The 5 December overview approval above remains in place. The opening table is historical. [CL-11 ownership](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/issues/11#issuecomment-7086497238) assigns OhhttooeeXCIV the product and teaching review. Record a separate decision for new wording. Use synthetic profiles only. On Vercel Preview shared APIs are disabled. Production behaviour and the implementation notes above do not demonstrate shared service availability.

| Claim and route | What to reproduce on the candidate | Limit |
| --- | --- | --- |
| [Courses](https://nated-compu-lab-git-fix-learner-recovery-1222-sanfoka-digital.vercel.app/#learning) | Switch between N5 and N6. Resume a partly answered diagnostic. | Selected material, campus review pending |
| [Marking](https://nated-compu-lab-git-fix-learner-recovery-1222-sanfoka-digital.vercel.app/#practice/quiz) | Refresh an answer, submit once, then count six memos. | Practice only, formal calibration pending |
| [Evidence](https://nated-compu-lab-git-fix-learner-recovery-1222-sanfoka-digital.vercel.app/#learning) | Attach a sample, reopen it, compare bytes and export the review. | Local copy, no verified lecturer receipt |
| [Progress](https://nated-compu-lab-git-fix-learner-recovery-1222-sanfoka-digital.vercel.app/#progress) | Reopen score history in this browser. | No cross-device guarantee |
| [Feedback](https://nated-compu-lab-git-fix-learner-recovery-1222-sanfoka-digital.vercel.app/#feedback) | Save a course note, reload and follow a matching local reply. | Delivery to another person unconfirmed |
| [Notices](https://nated-compu-lab-git-fix-learner-recovery-1222-sanfoka-digital.vercel.app/#notices) | Open notices, deny the device test and inspect the outcome. | No delivery claim |

[Chromium replay](scripts/check-diagnostic.mjs) and [Gate 01 replay](scripts/check-n5-gate.mjs) run on a local preview build. [Touch replay](scripts/check-touch.mjs) uses browser emulation. Link passing runs for the exact revision before crediting a check. Hosted interaction, physical recovery and manager endorsement require their own observations.

Gate and Topic Hub language now distinguishes a local roster match, a self-check and a practice receipt. A recorded file path, local alert or console reply cannot prove retrieval or delivery. Keep CL-01 open for the remaining screens, export wording and dated owner acceptance. For each manager record build, campus, syllabus edition, topic, match or gap, correction, retest, decision and date. Keep student information out of the record.
