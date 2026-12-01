# Local recovery milestones

- `Anatomy-Lab-milestone-1.html`: historical first pack. Later static validation found packaging corruption. Preserved for provenance, not a working fallback.
- `milestone-1-source.zip`: early source checkpoint, including follow-on changes from independent workers. Not asserted to reproduce the first HTML exactly.
- `Anatomy-Lab-milestone-2.html`: corrected final offline artifact. Same SHA256 as `../Bon3D-R-Anatomy-Lab.html`.
- `milestone-2-source.zip`: final source, vendor files, evidence and corrected HTML. Its root contains the contents of `prototypes/anatomy/` without these checkpoints. The separately included `HANDOFF_ANATOMY_LAB_20261201.md` belongs at `docs/HANDOFF_ANATOMY_LAB_20261201.md` in the checkout. Extract into a new recovery directory first, then review exact staging paths; do not overwrite another checkout.
- `SHA256SUMS.txt`: hashes for both HTML and both ZIP checkpoints.

No Git commit could be written in the producing session. These snapshots and the working source preserve the candidate without modifying Git permissions.

## Expansion checkpoint directories

Each directory contains its own immutable HTML, source-and-evidence ZIP and SHA256SUMS. The ZIP root is the anatomy subtree with checkpoint folders excluded; extract into a new directory for review before restoring. The original milestone files above were not overwritten.

- `pre-expansion-20261201-01/`: exact working 0.1.0 source and build, saved before any expansion edits. Base commit `be6fe01`.
- `expansion-first-playable-20261201-01/`: first integrated 0.2.0 build with all five new routes, recorded before the Retry transient-flag fix.
- `expansion-final-20261201-01/`: final 0.2.0 source, artifact, current handoff and exact evidence after route, input and invariant verification.

The expansion's current continuation is `../HANDOFF_EXPANSION.md`. Git outcomes from the earlier session above are historical, not a claim that this follow-up was committed.
