# Agent log

## 2026-12-31 — CI PR-trigger recovery (private candidate)

- Reality: native main `941922b414eaa9a0b1d103c9e0e6fa043ef6c54f`; prior PR #13 exact head `4da5faa3eee66386aa0514b6ea2aeac8d825d9d8`. No pull_request workflow on the merged PR candidate; present workflow is push allowlist/manual dispatch only.
- Existing proof: [exact main push run 51672889906](https://github.com/jussray/steel-city/actions/runs/51672889906) passed `browser-proof`; this does not substitute for a fresh PR run.
- Fix: add unrestricted `pull_request:` to `.github/workflows/steel-city-browser-proof.yml` only. All previous push/manual triggers, permissions, jobs, steps and assertions unchanged. No deploy workflow added.
- Local proof: actual native source blob verified; private trigger contract (joint two-repository suite) baseline 0/2, candidate 2/2, no skips. Workflow equality after removing only the added trigger and exact one-line source delta verified. This is source proof, not hosted runner admission, CI success, deployment, or runtime proof. GitHub PR default verification subject is the merge SHA, to be recorded separately from PR head/base in fresh hosted proof.
- Founder direction: do not permit skipped or missing checks; preserve existing tests and releases, avoid branch conflicts, and prove exact candidates before promotion.
- Rollback: reverse the private patch before integration; after integration, revert the reviewed source commit through the protected lane (no force push or branch deletion).
- Next gate: authorized protected PR, native fresh exact head/base/merge-subject check with actual successful `browser-proof` steps and administrative readback before enforcing its status-check context. No remote write or settings change performed.
