# Active Necropolis expansion checkpoint: completed locally

2026-12-01. Owner-authorized scope: PDD atlas 2 only, second connected neighborhood, vertical/canal routes, another favor and NPC moments. New names, geography and scenes remain reversible and non-canon. This section owns current state; the in-progress record below is historical.

## Current state

- Checkout: `C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-necro-20261201`.
- Branch: `codex/bon3d-necro-20261201`; HEAD remains `07f9a863bb56c8155aa5f7c257e669888c6e9634`. No new commit or push. Prior candidate files were already staged at this turn's start by external work; that index was preserved. Do not assume it contains the final expansion.
- Added Widow's Quay: upper bridge, eight-metre Lantern Terraces loop and separate southern descent, ten-metre optional token deck, dry culvert beneath the old railway, ferry landing, canal return route, fourth Franken Line stop and repairable towpath shortcut. Source surface footprint grows 42.6%, from 9,620 to 13,722 square metres; bounds extend 81 metres southward.
- New independent favor: Ada gives the clinic parcel. Deliver directly to Hester upstairs or use Rusk's lower ferry relay. First choice persists and changes dialogue. Either clears the pressure valve; repair visibly drains the blocked connection and opens both shortcut and rail stop. Four Quay residents and three old-town residents have new state-aware moments.
- Original postal errand, office/gallery, roof lift, canal alternatives, Financial permit, previous stops and keepsake are retained. Its full route still passes in 5,797 fixed ticks.
- Added separate task tracking, local minimap/full survey, alternate lead, height guidance and explicit handover prompts. Fixed the reproduced step-down collision ejection and partial imported parcel saves. Cached camera planes and more batching reduce repeated allocation and scene overhead; no device frame-rate claim.
- Working artifact: `playable/Necropolis.html`, build `necro-0.2.0-quays`, 1,227,288 bytes, built 22:26:15 UTC. SHA256 `a46f9d618d4ceac284e14f3aab0e20e3c567d731f9df471a255ae86652762d88`. Manifest: `playable/build.json`.

## Recovery and evidence

1. `checkpoints/pre-quays-expansion-20261201/`: required first preservation before edits. HTML SHA256 `4e65d9a16548fa53ba9767c47dc226d403a7244a90d32146b927420f6f791d4c`; source ZIP `c551cacbe6372d7fa9205962e77ccd095c48290abdd02b3bc290941053721283`.
2. `checkpoints/quays-m1-connected-20261201/`: early expanded HTML and source. HTML SHA256 `8c17d209fd675a5679ac1d883f74d0df5c5420e8e14c1e27afacf40951545597`; source ZIP `17a0adbb65a49644571123f563433788a754bfb3b41d74baa0c1e19a6118fe1b`.
3. `checkpoints/quays-m2-verified-20261201/`: final HTML, source ZIP, build/verification manifests, this continuation and SHA256 ledger. Earlier checkpoints are retained without overwriting. These archives are not Git commits.

Explicit `node prototypes/necro/verify.mjs` passed at 22:25:49 UTC on local Node v24.14.1. Exact source hashes and output locations are in `evidence/latest-verification.json`, with raw results under `evidence/check-2026-12-01T22-25-49-768Z/`:

- Original route: 5,797 ticks. Direct Quay route with token/upper loop/return trains: 5,629 ticks. Relay with dry culvert/return trains: 4,808 ticks. Each complete route has zero fall recoveries. Additional save, first-choice, gating and malformed-pass cases passed.
- Shipping UI: 2,796 callbacks in a fake DOM/no-op renderer, covering old controls and new task/branch/station/notebook behavior. This is not a frame-rate result.
- CPU scene: 444 meshes, 59,792 triangles, 47 solid/camera volumes, 34 markers. Dynamic repair/marker states and old/new camera probes pass. The original `<500` headless mesh guard is retained after batching removed 105 meshes.
- Final offline build passed with 20 modules. Output: `evidence/quays-final-build.txt`. Earlier build/UI output and failed old mesh-limit result remain. Route driver and actual collision failures are recorded in `quays-probe.mjs`; `QA.md` explains what was corrected.

## Limits and next action

Created and integrated within this candidate: yes. Offline build: yes. Scripted old/new paths and UI/CPU state observed: yes. Browser pixels, actual WebGPU/WebGL2 backend, live feel, audio, Fold7 and physical controller: unobserved. Owner acceptance: pending. Main integration/deployment: none. Prior browser denials were respected without an origin workaround or permission change. No server remains running; no work continues asynchronously after the turn.

Next product action: a permitted owner play session, using `playable/Necropolis.html` directly or the local-only helper `node prototypes/necro/serve.mjs` at `http://127.0.0.1:5182/` when permitted. Follow both routes in `DESIGN.md`; inspect culvert framing, bridge/train clearance, roof descents, branch clarity, task controls on touch landscape, audio and actual device latency. Reuse current simulation evidence unless a concrete change or observation warrants another bounded check.

Git staging was attempted again and failed to create `.git/index.lock`: Permission denied. No permission change, alternate write path, commit, push or remote-verification claim. A combined shell command for documentation/archive was also rejected by tool policy; documentation and packaging were then separated into explicit file-edit/archive operations.

Dot must use this same checkout and branch. Exact expansion staging path: `prototypes/necro/`. The already staged `docs/HANDOFF_NECRO_20261201.md` belongs to the previous candidate; review it alongside this current checkpoint. Stop if any unrelated staged path exists, preserving it rather than committing it blindly. Keep ignored node_modules/dist unstaged. Review source, artifact, evidence and checkpoint changes before committing. Never force, reset, clean, delete checkpoints, modify another workspace, touch main, deploy or change permissions.

```powershell
git status --short
git branch --show-current
git add -- prototypes/necro
git diff --cached --name-only
git diff --cached --stat
git commit -m "Expand Necropolis with Widows Quay routes and favor"
git push origin HEAD:refs/heads/codex/bon3d-necro-20261201
git rev-parse HEAD
git ls-remote origin refs/heads/codex/bon3d-necro-20261201
```

Only the named candidate may be pushed if permitted; verify local/remote SHAs agree. The configured turn-ended notification mechanism was left intact; notification delivery is unverified.

---

# Historical expansion-in-progress checkpoint

Owner follow-up: expand atlas 2 with a second connected neighborhood, additional vertical/canal routes, another delivery/favor and several NPC moments. Keep the old postal route. All new choices remain reversible, not canon.

- Branch: `codex/bon3d-necro-20261201`; HEAD `07f9a863bb56c8155aa5f7c257e669888c6e9634`.
- Initial inspection: prior candidate files are now staged by external work since the previous turn; three earlier checkpoint artifacts remain untracked. Do not unstage, replace or discard that index state. No existing runtime paths are modified.
- First required preservation completed before edits: `checkpoints/pre-quays-expansion-20261201/`. Original standalone `Necropolis-0.1.0.html` SHA256 `4e65d9a16548fa53ba9767c47dc226d403a7244a90d32146b927420f6f791d4c`; source ZIP SHA256 `c551cacbe6372d7fa9205962e77ccd095c48290abdd02b3bc290941053721283`. Directory also preserves build manifest and prior handoff. Nothing there will be overwritten.
- In progress: Widow's Quay south of the original rail cutting, residential square/terraces, canal underpass, direct-to-nurse versus ferryman-relay parcel branch, valve/towpath restoration and a fourth local rail stop. Old simulation route/IDs/save schema retained.
- Workers: world owns shared geometry/rendering; simulation owns favor state and new route evidence; content owns dialogue and design notes. Root owns HUD, navigation, packaging, integrated evidence and this checkpoint.
- First expanded artifact built and preserved: `checkpoints/quays-m1-connected-20261201/Necropolis.html`, build `necro-0.2.0-quays`, 1,221,315 bytes, SHA256 `8c17d209fd675a5679ac1d883f74d0df5c5420e8e14c1e27afacf40951545597`. Source ZIP SHA256 `17a0adbb65a49644571123f563433788a754bfb3b41d74baa0c1e19a6118fe1b`. This is an integration milestone, not a verified rendered build. Scenery and route refinement continue in source. The old 0.1.0 recovery copy remains intact.
- New checks recorded at this checkpoint: Node syntax checks for main, simulation and content passed; explicit build passed with 20 modules (`evidence/quays-m1-build.txt`). Actual shipping UI logic passed 2,796 simulated callbacks with fake DOM/no-op renderer, including both task tabs, two delivery leads, keeper/nurse/valve interaction, fourth-stop boarding and notebook tracking (`evidence/quays-ui-first.txt`). CPU scene probe stopped at the old one-ward `<500` mesh assertion (`evidence/quays-scene-first.txt`); later assertions in that run were not reached. World batching/counts are under review.
- New route status: direct delivery, southern roof return, valve, shortcut and Quay-to-Central ride reached their intended states. The first driver retried boarding sooner than the existing 0.5-second cooldown; its wait was corrected. The lower branch then exposed a real overlap-resolution defect at the canal/ramp junction. Simulation worker is correcting nearest-face resolution and preserving the failure in `evidence/quays-probe.mjs`. Full integrated old/new replay remains pending.
- Browser/device boundary: prior browser denial remains in force. No browser launch, GPU observation, audio audition or device claim. Use local installed Node/Three/Vite only. No permission changes, cloud, paid API, deployment or main integration.
- Next executable action: finish shared scenery and ordinary-input route probes for both delivery branches, then integrate the bounded old-route/new-route/UI/scene check and preserve the next uniquely named checkpoint. Root is extending the shipping UI simulation for task switching and the fourth rail destination.

This file owns the current expansion status; the previous unique handoff remains a record of 0.1.0. No asynchronous continuation is claimed when a turn stops.
