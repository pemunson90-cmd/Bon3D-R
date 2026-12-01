# Frame lab active checkpoint

- Date: 2026-12-01. Branch: `codex/bon3d-frame-lab-20261201`. Base/current HEAD:
  `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`. No new commit.
- Pat's expansion is implemented in the isolated lab: worst-case comparisons, player presets,
  clear frame-time graph, better stress visuals and same-input responsiveness. No game adoption.
- Working offline artifact: **0.4.0**, `dist/frame-lab.html`, 1,772,572 bytes, SHA256
  `90fb52e46432545ed0accb92b29dc5dd40772dd6f9faeb18449db16736f8b081`.
- Preserved first: `checkpoints/04-before-pat-expansion/` holds the original 0.3.0 source/build.
  Milestone `05-expanded-frame-response/` holds the expanded integration; final source/artifact
  is in `checkpoints/06-verified-worst-case/`. Earlier checkpoints remain unchanged.
- Implemented: Responsive/Balanced/Steady30/Crisp presets; eleven pacing scenarios, including
  recurring stalls, oscillation, sustained overload and jitter; budget graphs with fixed scales,
  spike marks, freeze, scrub and P99/worst/late metrics; region skies, lighting and landmark accents;
  two decorative families within 12,000 allocated slots; live handler/tick/submit beacon receipts.
- New response model: identical timestamped input tape and workload feed all four presets.
  CPU work can block callbacks, bounded GPU queue can block submission, ideal display chooses
  completed frames. Coalesced, hidden, suspended and unprocessed values are counted separately.
  Unequal tick counts are valid; every run checks its own canonical probe. No device claim.
- Verified: offline build; five model/worst-case groups; three synthetic graph groups; four
  expanded app wiring groups; two live-input state/latch groups. Exact commands, SHA receipts
  and model outputs are in QA.md, evidence/ and replay/expansion-verification.json.
- Observed only through local source/model/stubs. Browser, GPU image, physical input latency,
  display pacing, Fold7 heat/feel, responsive visual readability and owner acceptance remain open.
  Browser denial was respected; no alternative browser surface was used.
- Git: prior exact-path staging was denied at index.lock. No retry or permissions change.
  Current exact files are in evidence/staging-paths.txt; see GIT_HANDOFF.md. No push/deployment.
- Next executable action: authorized local integrator reviews and stages the named paths on
  this branch if metadata access is restored. Optional local host:
  `node prototypes/frame-lab/scripts/serve.mjs 5186`. It never opens a browser. Browser/device
  acceptance requires restored permission. No application/code work remains for this scope.
- All delivered files remain under prototypes/frame-lab. Runtime, main, other workspaces,
  user saves and global configuration are unchanged. No agent or server continues after delivery.
