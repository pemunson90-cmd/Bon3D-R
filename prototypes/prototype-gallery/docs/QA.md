# Gallery QA and delivery evidence

Date: 2026-12-01. Environment: local Windows PowerShell, Node 24.14.1.
Dedicated branch: `codex/bon3d-prototype-gallery-20261201`.
Baseline HEAD: `f3363cf62a7ff0a664c85c548f4fd48ac723d7b9`.

The owner authorized local build and synthetic checks, prohibited network use and
reported browser permission denied. No browser was requested, opened or automated;
no alternate rendering/control surface bypass was used. No installation, runtime
test suite, GitHub Action, public service or deployment was involved.

## Artifact

`dist/Bon3DR-Playtest-Gallery.html`: 95,790 bytes.
SHA-256: `e777e84577c9019f10656dd7989b1aa73d369eb127cc1d370c46829695394a18`.
Source fingerprint: `360f286f90234566d0ee34b8fed61eb60dc71dcbcf290520dc1d3875c6fd52ff`.

The build compiles the trusted inline gallery script with Node VM's parser,
validates all embedded candidate metadata/payloads and emits an offline single
file, an example import bundle and build identity metadata. No game build ran.
The [build receipt](qa/build-output.txt) records the full fixture hashes.

## Bounded verification

Commands from the repository root:

```powershell
node prototypes/prototype-gallery/scripts/build.mjs
node --test prototypes/prototype-gallery/tests/*.test.mjs
```

All **23 checks passed**, zero failed or skipped. Full [test receipt](qa/test-output.txt).

| Boundary | Unresolved question answered by these checks |
|---|---|
| Generated UI, 6 checks | Does the packed artifact initialize without any candidate iframe, filter the collection, stage/reject/add/deduplicate imports atomically, accept a valid large raw HTML without JSON re-encoding, export single/split bundles that reimport with the same hashes, launch only on explicit actions, preserve candidate notes, record popup failures/closure, and restore by hash without race or duplicate-text loss? |
| Core, 7 checks | Does SHA-256 match Node on UTF-8 and padding boundaries; does raw/bundled HTML retain exact identity; do schema/type/size/digest violations and lone surrogates reject; do combined filters and safe JSON/Markdown exports preserve metadata without HTML? |
| Fixtures, 4 checks | Can each real fixture script reach completion using its actual keyboard/click handlers, reject its invalid moves/actions, reset, and reflect camera toggle state? |
| Launcher, 6 checks | Is module import inert; is each popup fresh; are opener/CSP/sandbox/permissions set before candidate assignment; is metadata literal; is candidate source confined to iframe.srcdoc; are popup blocking and synchronous startup errors handled? |

The tests are current and scoped to this gallery. They use Node's built-in runner
and small explicit DOM/SVG/window event doubles, not a browser or full DOM engine.
No automatic hooks run tests. There are no new tests in the game runtime.

## Scoped Coherence Pass

- Owner intent to state: explicit local selection prepares only an inert review.
  Adding candidates changes only gallery memory. No preview or launch occurs.
- Inputs to outcome: picker, filters, queue, launch, import/add, notes and exports
  use labeled native controls. Fixture keyboard/button paths reach their stated
  goals and reset. Real touch, keyboard feel and gamepad use remain unobserved.
- Camera/geometry/HUD: the SVG camera fixture changes its calculated camera marker
  and feedback consistently. This does not establish rendered Bon3D camera quality.
- Identity to feedback: notes key off the complete HTML hash; filenames/source IDs
  do not substitute another build. Supplied build and source labels are claims.
- Launch to storage: untrusted content is assigned only after the detached frame
  receives sandbox restrictions. No same-origin grant exists. Gallery code does
  not use localStorage, IndexedDB, game saves or imported postMessage data.
- Audio: fixtures are silent and no audio acceptance is claimed.
- Export to recovery: feedback contains fingerprints and metadata but no HTML;
  bundle export contains inert HTML. Restore validates before mutation, preserves
  session attribution, retains unmatched notes and never launches a candidate.
- Status to observed truth: opened/closed records track window preparation and
  lifetime, not render success or focused play. User verdict is separate.

## Deliberate compatibility limits

Inputs must be standalone UTF-8 HTML or documented inline JSON bundles. No ZIP
extraction, external assets, runtime path resolution, storage persistence, eval,
service workers or game integration is supplied. JSON escaping may make an 8 MiB
raw file too large for a 16 MiB bundle; the raw file remains importable.

Resource CSP and opaque-origin frames isolate ordinary prototype execution but
are not an OS sandbox or network firewall. Frame self-navigation and other
browser-specific network behavior are not claimed to be contained. Same-origin
storage is intentionally unavailable. Fullscreen/gamepad are delegated but actual
browser support is unobserved. Popup blocking produces a visible message.

Large notes reports export completely, but automatic restore is bounded to 4 MiB,
128 total identities, 1,000 launches and 16,000 note characters per candidate.
Oversized-report export receives an explicit notice. Downloads and unsaved-work
prompts depend on the user's browser; clicking Export is not proof of disk delivery.

## Delivery state

Created and packed: yes. Gallery integration of local fixtures: yes.
Fixture logic playable through synthetic ordinary inputs: yes.
Actual browser rendering/security/popup operation: not observed.
Real Fold7, controller, audio and feel: not observed.
Owner acceptance: pending. Deployed/publication: none.
All authored files are inside the authorized gallery directory.
