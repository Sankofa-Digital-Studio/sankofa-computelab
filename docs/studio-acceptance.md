# sankofa-computelab acceptance through bEtaMobiX

Track remaining work in [issue #32](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/issues/32). The input to this integration is [PR #31](https://github.com/Sankofa-Digital-Studio/sankofa-computelab/pull/31) at `6a624dac6910d1d5f4440015c7b1e335a85cbedb`. Record the exact deployed integration revision separately before testing.

The integration includes the current compliance matrix. The in-memory moderation test explicitly selects shared mode. The application still derives the preview boundary from VERCEL_ENV.

## Verification

Run npm test in the default environment and with VERCEL_ENV=preview. Build with VERCEL_ENV=preview. Confirm a synthetic shared POST returns 403. Verify retry, stale-tab protection, N5 and N6 isolation, landscape controls and cold offline reopening. Only use fictional work.

## Evidence and status

Open bEtaMobiX Custom Test Studio and use Import test cases at `/intake/index.html`. Use a current, repository-qualified manifest. Keep CI reports and the 24-case acceptance plan in separate sessions. The project runners execute automated checks. Studio imports their reports locally.

Use an authorized wireless Studio session on the phone. Record case ID, source, tested SHA, route, device model, browser and OS version, UTC time, outcome and redacted evidence. Never include secrets or private records. Leave unperformed checks pending. Export with filters cleared before switching sessions or closing the browser.

Physical acceptance remains open. A passing build does not establish release readiness.
