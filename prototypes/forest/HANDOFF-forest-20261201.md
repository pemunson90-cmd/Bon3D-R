# Mourning Wood prototype checkpoint

## Final state

- Candidate: `codex/bon3d-forest-20261201`; HEAD remains `07f9a863bb56c8155aa5f7c257e669888c6e9634`. No new commit or push.
- Scope implemented: atlas #1 only, isolated under `prototypes/forest/`. Existing preview source, runtime, root documents and build files are unchanged. No other checkout was modified. No main integration or deployment.
- Usable changes: sculpted forest basin, central ancient tree, torso root passage, high canopy, seedstone/body-pressure scale, visible vane/shutter, persistent grown ascent, crown reward and eastern return to trailhead. Six optional spores and a stream updraft remain available after completion.
- Connected layers: keyboard, touch and standard-gamepad mappings, camera, map, contextual target/prompts, guide, original synthesized sound, isolated save/recovery and completion. Characters, starting abilities and systems remain provisional.
- Artifact: `Mourning-Wood.html`, **888,962 bytes**, SHA256 `b66b1323be98b981feb3189d229e9ecdc34e7e83495d634676d8f38dad79c6eb`. Identity `FOREST STUDY 01 / 2026.12.01`; Three 0.187.0; WebGPU with WebGL2 fallback. Source hashes: `evidence/build.json`.
- Evidence: final build passed; ordinary-input loop at 65.82 simulated seconds, all spores and stream lift by 99 seconds. 129 CPU scene/collision probes passed, maximum sampled difference 0.00205 m. Focused placement/save fixtures and mocked device-event checks passed. See [QA.md](QA.md).
- Unobserved: GPU rendering, screenshots, live browser play, Fold7, physical controller, audio listening, frame rate and owner acceptance. Browser denials were respected. Simulation does not establish actual device play.
- Recovery: first artifact/source snapshot, refined loop artifact, final licensed artifact and final source snapshot are retained under `checkpoints/`. The exact final file allowlist is `STAGING-PATHS.txt`; package hashes are under `evidence/`.
- Local tools only: existing packages copied read only into ignored `node_modules`; observed Three 0.187.0, Vite 8.4.0. No package download, cloud job, paid API, new service or Claude session.

## Git blocker and Dot continuation

Normal `git add -- prototypes/forest` failed with:

```text
fatal: Unable to create 'C:/Users/Archi/Documents/Codex Homebase C/Bon3D-R-astra-forest-20261201/.git/index.lock': Permission denied
```

Nothing was staged. No alternate index, `.git` copy, remote API workaround or permission bypass was attempted. Dot's exact file allowlist is [STAGING-PATHS.txt](STAGING-PATHS.txt); it excludes scratch output and dependencies. Only the named forest candidate is authorized.

When Dot has ordinary Git write access, from this checkout:

```powershell
git branch --show-current
git status --short
git diff --cached --stat
git add --pathspec-from-file=prototypes/forest/STAGING-PATHS.txt
git diff --cached --stat
git commit -m "Add isolated Mourning Wood playable prototype"
git push origin HEAD:refs/heads/codex/bon3d-forest-20261201
git rev-parse HEAD
git ls-remote origin refs/heads/codex/bon3d-forest-20261201
```

Proceed only on the named candidate with exactly the reviewed forest paths staged. If unrelated files are already staged, leave them alone and resolve that scope before committing. Compare remote/local SHAs after push. No force, main merge or deployment.

## Next executable action

Manually open `Mourning-Wood.html` when browser access is permitted, or run `node prototypes/forest/serve.mjs` and open `http://127.0.0.1:5186/`. Follow [README.md](README.md), then record actual backend, camera, sound, touch/controller and feel observations. Fix concrete findings only in this subtree, rebuild, and repeat affected checks only.

Created, integrated, packaged and simulated are established separately from rendered, owner accepted and deployed. No work or server continues asynchronously after this turn. The existing documented turn-ended notifier was left unchanged; notification delivery is not independently verified.

## Historical initial checkpoint

The following launch record is preserved as history and is superseded by the final state above.

- Candidate: `codex/bon3d-forest-20261201`, base `07f9a863bb56c8155aa5f7c257e669888c6e9634`.
- Scope: atlas #1 only, isolated under `prototypes/forest/`. Existing preview source, runtime, root documents and build files remain untouched. No canon or main integration.
- Current milestone: independent simulation/layout, procedural scene and sound/content modules in progress; offline entry, UI shell and isolated bundler authored.
- Intended usable loop: root route, movable weight, redirected wind, grown ascent, central canopy reward, return path to trailhead.
- Browser constraint: existing denied browser gates will not be retried or bypassed. Rendering, device controls, audio and feel require later authorized human checks.
- Dependencies: locally installed packages copied read only from the existing world checkout into this checkout's ignored `node_modules`; no installation, service, cloud job or paid API.
- Next executable action: assemble the source modules and create the first packed `Mourning-Wood.html`, then exercise the bounded interaction route with ordinary simulation inputs.

This is the unique active checkpoint for the forest lane. Final evidence and exact Dot staging paths will replace this in-progress status before stopping.
