# Franken Line transit lab

Open [build/Franken-Line.html](build/Franken-Line.html) directly in a local browser to play. It is a single offline file with no install, server, account, asset downloads or network requests. Browser use was not attempted during development because permission remains denied. The packed interface was exercised synthetically.

This is a playable station and network prototype, version `transit-lab 0.2.0`. It has nine approved atlas destinations, the existing Dead End departure, four main services, three discoverable shortcut branches and seven dispatches. All implementation, evidence and checkpoints live in this folder. The current game runtime, rail vehicle mechanics, region loading and player saves are untouched.

## Play

1. At Dead End, **Read station board**. The H service appears on the map and departure board.
2. Select the sign **Toward Mourning Wood / Next: Necropolis**, check the boarding preview, then board.
3. **Arrive** opens the doors at the next station. **Alight** collects its stamp and allows board reading, transfers and branch opening. **Stay on** continues in the same direction without collecting that station's stamp.
4. Follow the dispatch cards or pin your own destination. Pinning changes the route card; travel still requires selecting and boarding a service.
5. At Necropolis, read the board to discover the main services. Every sign includes a line letter, terminal direction and immediate next stop.
6. Visit Mourning Wood and Scareground, then read either endpoint's board and **Open Canopy branch**. Ride it back to make a two-leg return into one.

Touch and mouse use the same buttons. Keyboard uses Tab, Shift+Tab and Enter/Space. The diagram can scroll horizontally on narrow screens; the destination select provides every map choice without panning. There is no gamepad mapping in this lab.

Board the wrong service or stay past your stop to try recovery. The destination stays pinned, the next safe stop is named, and **Replan from here** provides a signed route after alighting. Recovery uses ordinary services, not teleportation. Stamps and discovered connections remain intact.

There is no automatic departure timer. Each leg advances through the Arrive action so reading, choosing and correcting a journey remain the player's decisions. Session state is in memory only. New session asks for confirmation. Reloading the file starts fresh. Download journey record exports a descriptive JSON file only when requested; it does not write a game save and there is no import path.

## Network proposal

| Service | Stops in order, both directions |
| --- | --- |
| H / Hearth | Dead End, Necropolis, Mourning Wood |
| C / Coast | Necropolis, Scareground, Dead Sea Resort, De Nile |
| F / Furnace | Necropolis, The Industrial Reanimation, Bone Appétit |
| A / Astral | Necropolis, Bone Chilling Heights, The Great Beyond |
| K1 / Canopy branch | Mourning Wood, Scareground |
| K2 / Pantry branch | De Nile, Bone Appétit |
| K3 / Summit branch | The Industrial Reanimation, Bone Chilling Heights |

Read a local board to learn each service that stops there, including its full chain of stops. Dashed branches can be known while still closed. A branch needs both endpoint stamps and an inspected endpoint board, then an explicit Open action. Main services never require a shortcut, so no discovery can trap the player. The route card minimizes the prototype's leg costs across known, open services. Main legs cost 2 planning units and branch legs cost 1; these are routing weights, not fares or elapsed time.

The atlas names and regional motifs come from `docs/Bon3D-R_PDD_v0.4.md` section 16. Exact adjacency, lines, dispatches, platform numbering and opening rules are reversible prototype proposals. Dead End is the existing departure context from the approved Dead End to Necropolis to Mourning Wood roadmap. It is not a tenth newly approved atlas region. No new lore is asserted.

## Local build and bounded verification

Run from the repository root, with existing local Node. No package installation is needed.

```powershell
node prototypes/transit-lab/build.mjs
node prototypes/transit-lab/verify-network.mjs
node prototypes/transit-lab/verify-interface.mjs
```

The builder packs plain ES modules and CSS into a classic inline script suitable for direct file opening. It syntax-checks the combined script and writes the artifact SHA256. The network verifier checks ordinary state transitions and representative journeys. The interface verifier runs the exact packed script with a minimal synthetic DOM adapter, invokes its real click/change/keyboard handlers, and checks displayed instructions. It is not a browser or screenshot tool and does not simulate layout.

Sources: `src/atlas.mjs` for destinations and services, `src/network.mjs` for state and routing, `src/ui.mjs` for player interaction and generated diagram/landmarks, `src/style.css` and `src/shell.html` for presentation. No imports from the current game runtime.

See [HANDOFF.md](HANDOFF.md) for the active continuation checkpoint, [QA_REPORT.md](QA_REPORT.md) for exact evidence and limits, and [STAGING_PATHS.txt](STAGING_PATHS.txt) for the named delivery paths. Milestones 1 and 2 preserve earlier source and runnable artifacts. `checkpoints/milestone-3-final.zip` preserves final source, packed build, verifiers, evidence and current docs. Git staging was denied; [GIT_HANDOFF.md](GIT_HANDOFF.md) records the branch guard and named staging command for an authorized local continuation. No commit or push was made.

Created and integrated within this standalone lab; packaged as an offline artifact; synthetically exercised. Browser appearance, real touch/keyboard feel, audio, controller and owner acceptance are not established. There is no deployment or production integration.
