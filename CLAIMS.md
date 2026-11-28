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

## Approval ownership

OhhttooeeXCIV is the designated product and teaching approver for the six claims above, N5 curriculum coverage and reuse decisions. This records the owner designation. Curriculum validation, asset-level reuse decisions and approval of claim wording are pending.

## Component library candidates

CapabilityDisclosure accepts a label and an array of titled descriptions and destinations. It uses native keyboard-operable details and summary elements and the existing surface, text, border and accent tokens. Compare it with the library's SingleOpenAccordion before proposing a shared export. The course Select and IconTile are secondary candidates once another consuming screen demonstrates the need. Keep ComputeLab curriculum copy in the application.
