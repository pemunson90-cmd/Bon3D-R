# Mourning Wood prototype checkpoint

## Active expansion checkpoint: completed locally

Pat authorized a larger forest on this follow-up: another grove/canopy branch, distinct traversal challenge and a lore encounter, with preserved opening/return routes. Current branch remains `codex/bon3d-forest-20261201`, HEAD `23e578702f2654ef61f21f87e17d8e0985ece4d3` (`Preserve Bon3D forest offline prototype and evidence`), observed already present at resumption. This turn has not committed or pushed.

Before edits, the working HTML and source/evidence were preserved without overwrite at `checkpoints/milestone-04-before-expansion/`. HTML SHA256 remains `b66b1323be98b981feb3189d229e9ecdc34e7e83495d634676d8f38dad79c6eb`; source/evidence ZIP SHA256 is `cde4978ead06872ffdf6097e77af2de35f025359f3a8dac7b7bb99d89b28f579`.

Expansion source is integrated: a 108 m square terrain envelope, newly sculpted Bellweather Grove, ordered bounce/glide echoes, visible Widow Wicker and Rowan's survey-marked stump, reversible walking-bridge/memorial-draft rewards, silent-gesture dialogue, map and save migration. Existing opening and six spores remain. The grove can be played first without falsely completing the original growth puzzle. Reconsider/cancel preserves the current reward; bridge withdrawal recovers a stranded stone safely. Map painting is cached and camera scratch objects reused, without claiming measured device performance.

Working artifact: `Mourning-Wood.html`, **913,099 bytes**, SHA256 `4ac045adc99e54b2a8e279cdcd57c684318df917a6805318daaf554b99134c5c`. Identity `FOREST STUDY 02 / BELLWEATHER GROVE / 2026.12.01`; precise source hashes in `evidence/build.json`. Milestone 05 preserves the UI/simulation build before new scenery was connected; milestone 06 preserves integrated scenery and a source ZIP; milestone 07 preserves final artifact and source/evidence. Earlier checkpoints remain untouched.

Final evidence: original loop passed at 65.82 simulated seconds and all six spores by 99 seconds; new ordinary-control route passed in 84 simulated seconds, including a missed flight and actual retry, bridge return, grove-first original return, reversible choice, and memorial flight back to the canopy. Dialogue lifecycle and stone persistence fixtures passed. All 174 old/new CPU geometry probes passed, maximum sampled difference 0.0561 m. Offline build passed. See [QA.md](QA.md) for exact commands, one corrected driver assertion, fixtures versus ordinary input, and evidence links. Do not rerun these without source changes or new findings.

Browser, GPU presentation, sound listening, Fold7, physical controller, frame rate and owner acceptance remain unobserved. No browser access was attempted. Nothing was deployed and the campaign/runtime remains untouched. Current source changes and new files are all inside this subtree.

Next executable action: permitted human play of both loops and both grove reward routes, following README/QA; record backend, camera, control, audio and device observations. If Git writes remain unavailable, Dot can stage only `STAGING-PATHS.txt` on this candidate, using the guarded instructions preserved below. No work continues asynchronously.

Final preservation: `checkpoints/milestone-07-source-and-evidence.zip`, SHA256 `fa5147dffe84b35a4f62595d489b199917c775e595c94afac88b9ec4bc790812`. Package integrity confirms current source hashes, embedded dependencies/license, all referenced UI IDs, and unchanged baseline HTML/source archives. See `evidence/expansion-package-integrity.json`.

Current Git attempt: `git add --pathspec-from-file=prototypes/forest/STAGING-PATHS.txt` failed with `.git/index.lock: Permission denied` on this follow-up too. No files staged, no new commit or push. `evidence/expansion-git-staging.txt` records the result. Dot should use the refreshed allowlist and the same named branch only. This is an ordinary filesystem permission failure; no bypass or permission change was attempted.

## Previous delivery record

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
