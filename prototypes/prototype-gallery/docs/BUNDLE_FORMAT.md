# Local bundle and feedback formats

Both formats are UTF-8 JSON, version 1. The gallery validates bundles as data and
does not evaluate HTML during import. A malformed candidate rejects its entire
selected file batch. Successful files are not partially added ahead of failures.

## Candidate bundle

```json
{
  "format": "bon3d-gallery-bundle",
  "version": 1,
  "candidates": [
    {
      "id": "my-camera-lab",
      "title": "Camera comparison",
      "world": "Dead End",
      "system": "Camera",
      "build": "preview-3",
      "summary": "A small camera comparison exported by its producer.",
      "objective": "Walk beside the pillar and compare the two views.",
      "controls": "Use the candidate's on-screen instructions.",
      "source": {
        "branch": "candidate-branch",
        "commit": "producer-supplied-commit",
        "builtAt": "2026-12-01"
      },
      "html": "<!doctype html><html><title>Example</title><body>Replace with the complete exported build.</body></html>"
    }
  ]
}
```

`format`, `version`, `candidates` and each `html` are required. Other shown fields
are optional strings. `source` is optional, with only the shown optional string
fields. Unknown keys, URL/path references, null fields and type coercion are rejected.
An optional `expectedSha256` is exactly 64 hexadecimal digits and must match the
embedded HTML's UTF-8 SHA-256. The example omits it to avoid a fictitious checksum.

The input `id` is preserved as `sourceId`. The runtime identity is the computed
full SHA-256, so source IDs cannot collide or substitute one payload's notes for
another. Empty labels default to a filename-derived title, `Unassigned` world,
`Unclassified` system and `Unlabeled build`. No external manifest lookup occurs.

| Bound | Limit |
|---|---|
| One selected file | 16 MiB |
| One HTML payload | 8 MiB UTF-8 |
| Candidates per bundle | 32 |
| One selected batch | 32 files, 64 MiB total, 64 candidates |
| Gallery session | 64 candidates, 64 MiB total HTML |
| Source ID | 120 characters |
| Title | 160 characters |
| World / system | 100 characters each |
| Build label | 120 characters |
| Summary / objective / controls | 2,000 characters each |
| Branch / commit / builtAt | 200 / 80 / 80 characters |

File decoding is strict UTF-8. BOM and whitespace in raw HTML are preserved and
count toward the fingerprint. The executed text is the hashed text. No HTML
rewriting, sanitization, script stripping or runtime integration is attempted.
Bundles are portable transport for complete inline exports, not ZIP archives.
Unpaired UTF-16 surrogate escapes in bundle HTML are rejected, so UTF-8 encoding
cannot silently substitute bytes and alias two distinct accepted payloads.

Exporting a large collection prepares explicit per-part download buttons, bounded
by 32 candidates and 16 MiB per part. JSON escaping can expand a single HTML payload
beyond the bundle limit; in that case keep the original HTML and export notes
separately. Importing that valid raw HTML is still supported.

## Feedback JSON

The top-level discriminator is `bon3d-gallery-feedback` with `version: 1` and
`galleryVersion: "0.1.0"`. It contains:

- `session`: ID, title, tester, device, input, startedAt, updatedAt and ordered queue
  of candidate SHA-256 IDs.
- `candidates`: metadata, source claims, full identity/hash, UTF-8 size and original
  filename. There is no `html` property.
- `feedback`: an object keyed by full SHA-256, containing notes, rating, status,
  tags and launch records.

Launch records contain an ID, ISO timestamp strings, outcome (`opened`, `closed`
or `blocked`) and durationSeconds. `blocked` is an unsuccessful window preparation;
it is not a candidate render failure diagnosis. The rating `blocked` is the tester's
manual verdict. `played` status means an isolated window opened, not acceptance.

Restore accepts up to 4 MiB, 128 referenced candidate identities, 1,000 launches per
candidate and 16,000 note characters per candidate. It validates the complete input
before updating any feedback or session metadata. Cross-session merge with existing
activity is refused; same-session merge retains current launch records and notes.
Unmatched identity metadata is retained without executable content. Restore never
creates candidates, launches, persistent saves or network requests.
The total identity bound includes already loaded candidates and archived notes;
later candidate additions obey the same bound. A newer selected notes file takes
precedence over any unfinished older read. Duplicate backup text is retained once.

Reports export in full even when cumulative use exceeds the restore byte or launch
limits. An export notice identifies those reports as exceeding automatic restore
limits. They remain readable JSON/Markdown records; start a fresh session after
archiving such a report.

Markdown exports carry the same useful human-readable metadata, notes and launch
records. Imported strings are escaped, including HTML and link syntax. Markdown
is for reading; JSON is the resumable format.
