# Transit lab active checkpoint

- Scope: isolated world network, boarding, transfers, discovery, shortcuts and unintended-route recovery. Only this directory may change. No network or browser use.
- Branch: codex/bon3d-transit-lab-20261201. Base HEAD: f3363cf62a7ff0a664c85c548f4fd48ac723d7b9.
- Milestone 1 preserved in checkpoints/milestone-1/: source and working offline HTML, 19,611 bytes, SHA256 234edc4f8ddd8a36295fc6dc596d86848c6201087cc659470f5747042a410fab. Ten stations comprise the nine approved atlas destinations plus Dead End. Four main services and three proposed shortcut branches.
- Milestone 2: expanded interface with destination/next-stop signs, route highlighting, boarding preview, station silhouettes, seven dispatches, passport, keyboard focus restoration, in-memory session reset and opt-in journey-record download. Wrong-way and missed-stop recovery share the network model. No browser or remote use.
- Run: node prototypes/transit-lab/build.mjs, then open prototypes/transit-lab/build/Franken-Line.html locally.
- State: both offline builds compiled with local Node only. Initial synthetic network run exposed a verifier helper defect (select while still aboard); failed evidence retained, correction underway. No browser observation, acceptance, deployment or runtime integration. No save access.
- Next: finish bounded network and packaged-interface synthetic checks, correct evidenced defects, record final artifact hash and exact staging paths. Preserve milestone-2 source before verification follow-ups.
- Authority: docs/Bon3D-R_PDD_v0.4.md sections 14 and 16; existing rail code inspected only. This topology is not canon and does not change rail mechanics or region loading.
