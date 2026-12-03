# Private anatomy candidate evidence

Package: [exact bytes and source IDs](package.json). The bounded [native observation](native/README.md) records pickup, grip, release
and Continue ownership, including the observed wording defect. This is a local source/package milestone, not
owner acceptance or a measured full-game duration.

Reproduce the exact isolated preview:

1. From the anatomy worktree, run `npm run single` only after a justified source
   change. The recorded package is already built.
2. Copy `build/Bon3D-R-Anatomy-Core-20261202.html` into `preview/` unchanged.
   The preview copy is ignored by Git to avoid storing the same bundle twice.
3. Serve only `docs/qa/anatomy-core/preview` with the ordinary Python HTTP server,
   bound to `127.0.0.1`, reserved port `5185`.
4. Open `http://127.0.0.1:5185/` through the documented CUA browser API. The QA
   page visibly labels its synthetic prior progress and refuses to overwrite a
   candidate save. Choose one fixture, open the exact HTML, and use Continue.
5. Use ordinary controls. Capture with the documented screenshot API. Do not
   inject page scripts, use a debug driver or substitute generated screenshots.
6. Close the created tab and stop the server after the bounded proof.

Keyboard E / Xbox B / existing context takes and releases a handle. Ordinary
movement draws it along the arrows. C / LB / FORM releases and folds the arms.
A finished draw persists; an unfinished draw safely resets after Continue.

Prior independent evidence: five bounded current checks passed, followed by
route-only checks for changed new geometry/hand reach/solid beams. Final source
was typechecked and bundled. The initial synthetic route begins with completed
opening/civic/forest state but no arms or AC flags. It then uses real simulation
movement and interactions; it is not a browser or physical-controller result.
