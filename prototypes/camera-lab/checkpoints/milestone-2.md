# Milestone 2: replay, coherence and verified bundle

- Built `Camera Lab 0.4.0 | 2026-12-01`. `Camera-Lab.html`: 71,278 bytes, SHA256 `3f2ecf6dfbf869b2333a8bb7aff9b4232a9f140cf4f8359993a1ab0976919155`.
- Added fixed-step input capture, a 90-second bound, initial-state restoration, settings-aware replay, endpoint verification and explicit JSON comparison download. Added pending-edge retention and focus-loss pause/release.
- Corrected markers, floor grids, progress rings, practice labeling, route hints and completed-run timing. No production files changed.
- Final evidence: eight core questions passed; exact 600-step module replay passed; thirteen packed-app questions passed, including exact 188-step replay and a jump press spanning substep render frames. Full details and source hashes are in `evidence/`.
- Snapshot: `milestone-2-source-and-playable.zip` preserves final implementation sources, offline artifact, verification scripts and delivery docs. `archive-hashes.json` records archive hashes.
- Browser, GPU rendering, physical controls and feel remain unverified. Synthetic API doubles do not count as browser observation.
- Next executable action: authorized local human comparison, followed only by an explicitly scoped prototype revision or separate integration assignment. No asynchronous task remains.
