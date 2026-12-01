# Active Necropolis prototype checkpoint

2026-12-01. Owner: Pat. This is the sole active checkpoint for the independent Necropolis candidate. The historical `docs/HANDOFF.md`, accepted baseline, PDD and other candidate lanes remain unchanged.

## State

- Checkout: `C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-necro-20261201`.
- Named candidate branch: `codex/bon3d-necro-20261201`. HEAD: `07f9a863bb56c8155aa5f7c257e669888c6e9634`. Work is uncommitted. No new commit or push is claimed.
- Assigned scope: PDD section 16 atlas entry 2 only. An isolated playable district-and-transit prototype. Prototype choices are reversible and not accepted canon.
- Actual usable changes: civic plaza and clock landmark; roof/gable routes and jump perch; lower canal route with torso duct and standing alternative; Dead Letter Office interior, clerk service and gallery; two-letter mini-objective; persistent roof lift shortcut; Financial Crypt foot access and third rail stop unlocked together; immediately usable Central/Undertaking train; changed resident dialogue; optional commuter token; map/notebook; independent saves, recovery and export/import; keyboard/touch/controller controls; procedural audio and original meshes.
- Source and artifact: `prototypes/necro/`. Existing `src/`, `build/`, package scripts and preview output were not modified. Nothing was integrated into main, deployed or written to another checkout.
- Final offline artifact: `prototypes/necro/playable/Necropolis.html`, build `necro-0.1.0`, 1,197,386 bytes. SHA256 `4e65d9a16548fa53ba9767c47dc226d403a7244a90d32146b927420f6f791d4c`. Manifest: `prototypes/necro/playable/build.json`.
- Created and integrated within candidate: yes. Packaged browser-playable output: yes. Ordinary-input simulation and UI logic exercised: yes. Current GPU render, human play, audio, Fold7 and physical controller observed: no. Owner accepted: no. Deployed: no.

## Evidence and recovery

- Final explicit bounded verification passed: fresh civic route plus focused transit/save/form/jump cases; shipping UI logic in a stubbed DOM/no-op renderer; CPU Three scene and camera-volume probes. Fresh route: 5,797 fixed ticks, zero recoveries. Exact output and source hashes: `prototypes/necro/evidence/latest-verification.json`.
- Production/offline packaging passed. `prototypes/necro/evidence/final-build.txt` retains the build output. No full preview suite or automatic test hook ran.
- Detailed observations, limits and acceptance route: `prototypes/necro/QA.md`, `DESIGN.md` and `evidence/simulation-observations.md`.
- Milestone 1 remains at `prototypes/necro/checkpoints/Necropolis-m1.html` with `necro-m1-source.zip` and its build manifest. Final source archive: `prototypes/necro/checkpoints/necro-final-source.zip`. Hash ledger: `prototypes/necro/checkpoints/SHA256SUMS.txt`. Archives complement source files and are not Git commits.
- Local dependency recovery read the installed world-checkout toolchain and copied it into ignored `prototypes/necro/node_modules`. No other checkout was changed; no package download or paid service was used.
- Existing Codex turn-ended notification configuration is left intact; notification delivery is not verified. No notification service or global hook was installed.

## Blockers and next executable actions

Git staging failed with `Unable to create .../.git/index.lock: Permission denied`. No alternate write path, permission bypass, commit or push was attempted. The existing browser-denial boundary was honored. No browser session or origin workaround was attempted.

Dot can inspect and preserve this exact candidate using only the following staging paths:

```text
prototypes/necro/
docs/HANDOFF_NECRO_20261201.md
```

Ignored `node_modules/` and `dist/` must remain unstaged. The standalone artifact, source, evidence and checkpoints are intentional deliverables. Inspect status and branch first; stop if the checkout or branch differs. Do not use `git add .`, force, reset, clean, main merge, Actions or deploy.

```powershell
git status --short
git branch --show-current
git diff --name-only
git add -- prototypes/necro docs/HANDOFF_NECRO_20261201.md
git diff --cached --stat
git diff --cached --name-only
git commit -m "Prototype Necropolis districts and Franken Line transit"
git push origin HEAD:refs/heads/codex/bon3d-necro-20261201
git rev-parse HEAD
git ls-remote origin refs/heads/codex/bon3d-necro-20261201
```

Verify the last two commit IDs agree. Only the named candidate branch is authorized for this push. Review external browser access through its ordinary approval path; do not bypass the prior denial.

For owner play, open `prototypes/necro/playable/Necropolis.html` directly, or run `node prototypes/necro/serve.mjs` and use `http://127.0.0.1:5182/` when that origin is permitted. The helper binds only to localhost and serves only this artifact. No server is currently left running. WebGPU and WebGL2 fallback are implemented but unobserved. The README contains controls and offline/save instructions.

Next product action: observe the proposed manual route, including upper/lower alternatives, interior counter/gallery, pre- and post-permit train travel, camera clearance and device controls. Record actual renderer, device and artifact hash. Refine only from observations or a concrete failing case. No further broad test run is needed on this unchanged source. No work continues asynchronously after the turn.
