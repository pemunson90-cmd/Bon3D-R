# Save continuity fixtures

These are synthetic inputs for the isolated region engine, not real user saves.

- `save-v1.json` exercises the candidate's flat position and old region names.
- `save-v2.json` exercises the candidate's nested position and stable ID aliases.
- `game-v1.json` exercises the existing game's schema shape. Its complete payload,
  including unknown fields, stays in a `legacy` envelope. It is not a claim that
  candidate pickups reproduce the current campaign or its checkpoint geography.

The candidate writes only `bon3dr.regionengine.candidate.v3` and its backup or
quarantine slots. Import is explicit through `migrateSave`; the module never reads,
edits or clears the game's `bon3dr.save.v1` slot. Exports remain ordinary JSON.
Unknown regions and unsafe positions resume at a safe origin; unknown collected
IDs and flags remain preserved. Future schemas refuse loading or replacement.

Payloads are bounded to 256 KiB, 4,096 entries per ID list and 128 characters per
ID. Four distinct damaged payloads can be quarantined. A full or unavailable
quarantine blocks replacement of damaged data, retaining it in its original slot.
