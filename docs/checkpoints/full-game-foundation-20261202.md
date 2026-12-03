# Full-game foundation assembly | 2 December 2026, 8:49 PM ET

**Created, integrated and packaged locally. New assembly not yet visually
observed or owner accepted. Full-game production continues.**

Authority: P50/P51 at master spec commit
`d36bc47aad13aae5aa473230cdb7ed7a89026c1b`. Assembly owner M, existing master
worktree/branch `design/master-layout-20261202`. Original C0 and all source lane
branches/artifacts remain intact. No C1 source/artifact is included.

| Selectable component | Authored receiving/source commit | Master assembly commit |
|---|---|---|
| Q1 Quay approach | `667c750ac566ab0129cfecf7d025e95dc68995bd` | `bc480124b7a96117a031962ec91af6a09486804b` |
| Q2 Heart parcel return | `abe2c64d4251921160ec2707869daf4e03dd8a81` | `e2912b0f95a6a2dbb111f2a1430c46d5606ebd6f` |
| R1 viewport interruption | `952159d0899cd30a7dd5691323bb9e3af21362e3` | `fc879a708f186cc14c2c28bae7ea9db33699e976` |
| R2 stale-save guard | `afb381c278f7805c94502e7a362a89fac1ffeb58` | `63ab423003387d9178d3e3ba06048149779f5a75` |
| R3 graphics recovery | `116ceba5dc6e8acd6f1acf3d49ccf0ac7d733197` | `e8c833ea7f75fe67b82442c91026d4354bf0c36b` |
| R4 Lilith cues | `36bc77ae8ff5c1c7d4f254c7a869be84b23c94e8` | `fe663026499454e9313876c042d5f39c5d284684` |
| R5 footer readability | `dcb1fe599d6bb0300fc1dbe2c5010685a3424c67` | `0726cb5dbbbe2434a1f2decb95d965ddd6266680` |

The sole source-composition conflict was the missing earlier C checkpoint file.
Its source-side version was retained; no runtime conflict or deletion occurred.
Whole older boot/profile files were not copied. R3's boot error handling composes
with the current validated profile helper. R2 wraps Game storage without changing
schema or merging saves. The inherited C checkpoint is historical import
provenance; C's final current receipt is on its source branch at
`3f1b4d5cf6f9e3a615ae416697928c4a88caf1ba:docs/receipts/WP-NR1-C-20261202.md`.

## Exact package and reversible identity

Artifact: [Bon3D-R-Full-Game-Foundation-20261202.html](../../build/Bon3D-R-Full-Game-Foundation-20261202.html).
1,281,687 bytes. SHA-256
`58b62cf53b4f39f0d723ee7a11d4b21b797f5bac380defa29cad6aaf51993820`.
The exact packaging commit is resolved with:

```powershell
git log -1 --format=%H design/master-layout-20261202 -- build/Bon3D-R-Full-Game-Foundation-20261202.html
```

The filename/title deliberately says foundation, not finished full game.
`full-game-foundation-20261202.` imports one validated WP-NR1 pair first, then
C0, then the existing C0 fallback order. No C1 import or lane-save union.
Original profiles and artifacts are recovery points. Isolated profile, build
title, packaging filename and this receipt are separate from component commits.

## Essential verification and limits

- Typecheck passed once after source composition. One 68-module standalone build
  passed. Original dependency manifests and lockfile are unchanged.
- 34 checks in four affected files passed in one run: input interruption,
  preview profile import/settings, stale-session writes and connected route/ID
  preservation. These answer the changed common-boundary questions, not visual
  or hardware acceptance. C's affected fragment expectation was carried from
  41 to 42 alongside the selected Q2 source.
- Initial sandbox offline dependency setup lacked one cached tarball. The normal
  local-cache offline install succeeded with scripts disabled and no network.
  No dependency upgrade, hook or new build framework was introduced.
- C's exact standalone `86dc641` has separate WebGPU observed evidence, reviewed
  by M in its actual approach capture. That evidence does not certify this new
  assembly's changed recovery/input/save/cue behavior. R1/R2 earlier evidence
  belongs to their prior source package; R3-R5 still need relevant rendered
  review in a current permitted candidate.
- CK/HN/AC are not included in this foundation package yet. No full ending,
  30-hour claim, physical Fold7/controller, listening or sustained-performance
  acceptance follows from these checks. No push, main merge or deployment.

Next: receive the new lanes' actual-candidate evidence, compose their separate
source and required common hooks, package a new assembly without overwriting
this milestone, and play the changed boundaries. Keep production moving through
the full specification; this checkpoint is not the assignment's stopping point.
