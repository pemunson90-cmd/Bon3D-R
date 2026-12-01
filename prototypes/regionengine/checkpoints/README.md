# Local milestone recovery

Expanded follow-up checkpoints, all created without overwriting an existing checkpoint:

- `v01-before-scale-20261201/`: complete working v0.1 source and HTML saved before expansion.
- `v02-expanded-m2-20261201/`: first integrated twelve-region/queue-viewport source and build.
- `v02-final-m3-20261201/`: final expanded source, HTML, artifact manifest and SHA256SUMS.txt.

Use each named directory's checksum manifest. The older root `SHA256SUMS.txt` records the
historical v0.1 delivery; its mutable `build/RegionEngine.html` path now refers to the new build.
The preserved v0.1 copy has its original hash in `v01-before-scale-20261201/`.

Earlier history follows.

- `RegionEngine-m1.html`: first generated offline package, SHA recorded below. Retained unchanged.
  Later syntax verification discovered replacement-token corruption. It is unusable and superseded.
- `regionengine-m1-source.zip`: first local source checkpoint, captured after the packer correction
  and shell coherence fixes. It does not reproduce the faulty M1 HTML byte-for-byte.
- `regionengine-final-source.zip`: final candidate source, fixtures, scripts, decisions, QA and
  evidence. The runnable HTML remains at `../build/RegionEngine.html`; its source hashes are in
  `../build/artifact.json`. Rebuild with the repository's local dependencies as documented.
- `SHA256SUMS.txt`: hashes of final source archive, early checkpoints, standalone HTML and manifest.

No checkpoint substitutes for a Git commit. Git metadata was read-only in this session. Historical
failures have not been deleted or relabeled as passing evidence. Use only the final build for play.
