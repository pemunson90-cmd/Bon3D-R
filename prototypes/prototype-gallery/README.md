# Bon3D/R private playtest gallery

Open [dist/Bon3DR-Playtest-Gallery.html](dist/Bon3DR-Playtest-Gallery.html) in a
desktop browser when browser access is permitted. It is a self-contained offline
artifact: no install, server, account or network dependency. The gallery includes
four small playable representative fixtures, not copies from active worktrees.

1. Pick a world or system, search a title/build/fingerprint, and read its brief.
2. Optionally tick candidates into the play queue, in the order you want to try them.
3. Press **Launch isolated** or **Play next queued**. The candidate starts in a
   separate window inside a fresh sandbox. Permit the local file to open a window
   if your browser blocks it. Return to the gallery to write notes.
4. Choose a verdict, record observations and export JSON or Markdown notes.
   Confirm the download is saved before closing. A download request alone is not
   evidence of a saved file.
5. Use **Export candidate bundle** to keep the imported HTML too. Large collections
   provide one explicit download button per part. Each part is independently importable.

The gallery never reads arbitrary disk paths, scans worktrees, launches on import
or displays an HTML preview. Import only material you intend to playtest. The
gallery is suitable for trusted local prototypes, not malware analysis.

## Import a separately finished prototype

Choose **Import a candidate**, then choose `.html`, `.htm` or `.json` files. A raw
HTML file gets a filename-derived title and unassigned world/system labels; edit
these during review. Build identity from a producer belongs in a bundle. Add the
reviewed candidates, then launch explicitly. Selecting or adding a file never runs it.

The [bundled example](dist/representative-fixtures.bon3d-gallery.json) contains all
four fixtures. The format is documented in [docs/BUNDLE_FORMAT.md](docs/BUNDLE_FORMAT.md).
It embeds each complete HTML payload as a string. ZIPs, folders, path manifests and
multi-file runtime resolution are deliberately unsupported. Export single-file
builds from the producing prototype first. Relative or remote scripts/assets cannot
be used under this gallery's resource policy.

Matching UTF-8 HTML hashes are kept once per session, including when titles or claimed
commits differ. Different HTML gets separate notes even with the same title/source ID.
Deduplication preserves existing metadata and feedback. Build labels, branches and
commits are supplied claims. The full computed SHA-256 is in each card's build details
and every notes export. It proves content identity, not authorship or acceptance.

## Notes and session recovery

Nothing is written to localStorage, IndexedDB or game saves. Notes, candidates and
launch records live in gallery memory. The page requests an unsaved-work reminder
when leaving, but browsers do not guarantee that reminder. Export notes regularly.

To resume, open a fresh gallery, import your exported candidate bundle(s), then use
**Restore notes JSON**. Feedback is matched by full HTML fingerprint, and session
name, tester, device, input and queue are restored. Unmatched feedback remains in
exports until its matching candidate is imported. Restoring another session into
a gallery with activity is refused to avoid misattributing one tester's notes to
another. Same-session restores preserve current notes and append differing text.
Selecting another notes file supersedes an unfinished earlier read. Repeating the
same backup does not append its text again. Recovery keeps at most 128 distinct
candidate identities, including archived notes and loaded candidates.

Very long reports still export in full, but automatic restore is bounded to 4 MiB
and 1,000 launch records per candidate. The gallery reports when an export exceeds
those limits; retain that file as a report and begin a fresh session.

Launch timestamps measure window lifetime, not focused play time. A record marked
`opened` means a window was created, not that a renderer worked. Restored historical
records do not reopen windows. If a candidate fails inside its sandbox, mark it
**Blocked / did not run** and describe what you saw. Import and export file names
are included in feedback, so choose names appropriate to your private session.

## Isolation and compatibility

Each explicit launch creates a separate trusted `about:blank` window, disconnects
its opener and adds one frame with `sandbox="allow-scripts allow-pointer-lock"`.
Candidate HTML is assigned only to that frame's `srcdoc`. It never becomes gallery
or launcher document markup. The frame has an opaque origin: no access to gallery
notes, parent documents, other candidates or the normal game's storage. A relaunch
creates fresh state and closes that candidate's prior window. Different candidates
can remain open together. **End all play windows** closes the tracked launches.

Inline scripts/styles and inline data/blob assets are supported. The inherited
content policy restricts external resources, forms and object embeds. The sandbox
does not grant same-origin, popup, download or top-navigation capabilities. Gamepad
and fullscreen are explicitly delegated, but browser/device support remains subject
to local permissions. The packed Bon3D source already catches storage denial and
uses its in-memory save adapter. A prototype that directly requires persistent
storage, external files, eval or service workers must be adapted by its producer.

These browser mechanisms separate storage and origins; they are not an operating
system sandbox or a network firewall. A candidate can navigate its own frame, and
other network APIs have browser-specific behavior. Ordinary candidate network
resource loads are constrained by CSP, but network containment is not claimed.

## Representative fixtures

| Fixture | World / system | Small playable question |
|---|---|---|
| Dead End Rooftops | Dead End / Traversal | Follow connected roofs, collect three clappers and ring the bell. |
| Necropolis Night Post | Necropolis / Transit | Deliver two parcels and return within six rail hops. |
| Mourning Wood Tributary | Mourning Wood / World interaction | Move a seed, plant it and route water to make a crossing. |
| Pillar Camera Course | Dead End / Camera | Compare fixed/retracting camera positions while lighting two beacons. |

These use SVG and simple discrete controls. They demonstrate importing, choosing,
playing and reporting separate experiments; they are not the Three.js game runtime,
world production work, new canon, actual camera acceptance or controller evidence.

## Local build and bounded verification

From this directory, using the installed Node runtime:

```powershell
node scripts/build.mjs
node --test tests/*.test.mjs
```

There are no npm dependencies, install steps, test hooks, services or network calls.
The build packs source and fixture content, validates the demo bundle, compiles the
trusted inline JavaScript and writes `dist/build-metadata.json` with byte counts,
source fingerprint, artifact SHA-256 and fixture hashes. The same source produces
the same artifact; timestamps are not injected into it.

Tests use Node's built-in test runner and minimal synthetic DOM/event doubles.
They do not start a browser, request browser permission or emulate actual browser
security enforcement. [docs/QA.md](docs/QA.md) separates synthetic evidence from
unobserved browser, rendered, touch, controller, audio and owner acceptance.

Current work and exact staging paths: [docs/HANDOFF.md](docs/HANDOFF.md).
Meaningful source snapshots are retained in `checkpoints/`.
