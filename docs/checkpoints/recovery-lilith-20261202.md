# Recovery, Lilith cues and footer candidate

Same private Region worktree, branch `codex/dot-queue-bon3d-region-20261202`. Clean verified start `524568480b4bb1ea1d38903f66c447a0c8301c14`. No main, other worktree, public push, merge or deployment.

## Separate usable source components

- `116ceba5dc6e8acd6f1acf3d49ccf0ac7d733197`: [graphics recovery](graphics-recovery-20261202.md). Readable renderer-independent failure menu, safe text diagnostics, native retry-to-menu and existing WebGL2 fallback. Saves/settings are preserved, and unsaved progress is not falsely claimed saved. Reload recreates the app rather than duplicating listeners.
- `36bc77ae8ff5c1c7d4f254c7a869be84b23c94e8`: [Lilith double-wave cue](lilith-wave-20261202.md). Two charge rings use actual windup/followup timers and wave origin. Pending second pulse stays visible during vulnerable recovery. Equal-valued constants leave the authored attack unchanged; no ability, collision or timing edits.
- `dcb1fe599d6bb0300fc1dbe2c5010685a3424c67`: [menu footers](menu-footer-20261202.md). 12px minimum, full-opacity text and wrapping. Calculated worst-case title-panel contrast is 5.02:1.

## Candidate and evidence

[Local standalone](../../build/Bon3D-R-Recovery-Lilith-20261202-01.html), 1276046 bytes, SHA-256 `036b2ede786c909475ee58a466e24afbafabb799ef2d45f4a3d63034cd914c37`. Content title remains Industrial Readability 02; the unique filename/hash identify this candidate. Prior artifacts remain intact.

[Static receipt](../qa/recovery-lilith-20261202/static-receipt.json). Typecheck and production bundle passed. Source trace covers boot rejection, device loss, normal menu return, fallback selection, both wave emissions and inactive cue removal. Prior standalone, input, save and settings files hash-match the starting commit. No automated gameplay suite or runtime/browser/device test was run, per this tranche's static-verification scope. Created/integrated/compiled locally; visual usability, player acceptance and device behavior are not claimed observed. No deployment.

## Next executable action and handoff

When targeted runtime verification is authorized: in a disposable local browser profile, inject a renderer-init rejection and inspect recovery visibility/focus at narrow and short viewports; retry successfully to title and Continue a synthetic save; exercise WebGL2 retry and graphics-loss recovery. Then inspect Lilith from the normal camera across windup, first pulse, the 0.65-second gap, second pulse and interrupted fight. Confirm contracting charge rings read as pending danger rather than a safe zone, and confirm menu footers fit without hiding actions. Physical Fold7/controller-only recovery and creative acceptance remain owner/device checks. No new creative names or lore were introduced.
