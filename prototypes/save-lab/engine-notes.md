# Candidate persistence protocol

This engine is a prototype, not a replacement of `src/sim/save.ts`. It consumes
the same KV interface and normal save identifiers through the lab's namespace
adapter. The caller must supply that adapter; this module never opens browser
storage itself. The game payload remains `schemaVersion: 1`.

## Behavior

- Reading is side-effect free. A corrupt main falls back to a valid backup.
  Recovery is reported and requires explicit Restore to repair storage.
- A missing save, a corrupt save, an unsupported version, and unavailable storage
  have separate results. Unsupported versions never silently select older data.
- Writes validate the payload before touching storage. Fractional health is
  rejected. Older schema-1 payloads with no play time receive zero. IDs, arrays,
  unknown compatible payload fields, and authored progression flags are retained.
- A lab envelope has a separate format/version, sequence and checksum. Its
  payload is still normal SaveData. Saving compatible plain schema 1 explicitly
  upgrades storage to this envelope. This is not an official game schema 2.
- A valid previous main is copied to backup before the next main is committed.
  Corrupt bytes about to be replaced are preserved in an append-only journal at
  the normal corrupt slot. Earlier baseline quarantine text is preserved too.
  A candidate-only fourth logical key, `bon3dr.save.corrupt.bak`, protects the
  journal itself. Both journal slots have checksums, and rotation preserves the
  last intact journal before an append. The fourth key is always namespaced by
  the same lab adapter.
- Restore keeps the valid backup and journals the damaged main before committing.
- Rollback journals its target before rotating the main into backup. If stopped
  after rotation or during a torn main write, a retry recovers its target from
  the journal. A successful rollback can be reversed by another rollback.
- If a write throws after the main commit, exact readback can confirm success.
  An unreadable result is indeterminate, never reported as a successful save.

## Integration limits

The protocol assumes a single writer. Normal localStorage has atomic individual
KV writes. The lab additionally simulates torn writes as corrupt payloads and
keeps the last valid save and the earlier recovery journal reachable through
those write boundaries. It does not provide cross-tab locking, arbitrary
multi-slot destruction recovery, or a filesystem durability guarantee. FNV-1a
is an accidental-corruption check, not authentication.

The recovery journal has a one-megacharacter limit. On overflow or quota failure,
the operation stops before replacing save slots. No cleanup or deletion occurs.
Future integration needs a reviewed export/retention policy and multi-writer
policy. The existing game must route candidate load/write results through a
bridge; directly giving a lab envelope to the unchanged baseline loader will
correctly fail its schema-1 validation.

Progression repair, capability derivation, checkpoint fallback, geometry, and
campaign paths belong to the actual Game implementation. This engine neither
reimplements them nor grants new progress. Keep their restore evidence separate
from storage-protocol evidence.
