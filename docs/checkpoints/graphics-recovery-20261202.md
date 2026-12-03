# Graphics recovery checkpoint

Start: clean `524568480b4bb1ea1d38903f66c447a0c8301c14` on `codex/dot-queue-bon3d-region-20261202`, existing Region worktree. No main or other worktree changes.

Renderer initialization failure previously wrote raw error HTML and only logged the rejected boot. It had no retry action. Device-loss UI had only Reload and asserted that progress was saved.

Implemented a renderer-independent DOM recovery panel for both paths. An opaque cream-on-dark panel sits above the canvas and UI, scrolls on short screens, wraps diagnostic text and provides 48px native buttons. Keyboard focus enters the retry action and stays within the panel. Retry reloads to the existing main menu; the fallback action preserves the URL and selects existing WebGL2 mode. Neither action clears saves/settings or starts New Game. Error text uses textContent. Unsaved progress is explicitly distinguished from saved progress. No renderer rewrite.

Static verification only: typecheck and diff whitespace checks passed; traced rejected boot to panel, graphics loss to stopped loop/audio and panel, retry to reload, fallback to existing gl=1 branch, and success to normal title/Continue. Recovery styles are inline in index.html, independent of game stylesheet completion. No new runtime test, rendered inspection, physical device or controller claim. The pre-renderer panel uses native keyboard/touch controls; controller-only recovery is an open device acceptance issue.

Next: verify Lilith's double-wave telegraph against the authored attack, then a small related UI legibility fix. Recovery layout/focus and retry should receive a targeted browser/device check when authorized.
