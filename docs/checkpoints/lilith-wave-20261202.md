# Lilith double-wave visual alignment

Static inspection found no ground telegraph for waveTele or the delayed second wave. Only the raised-arm pose warned before the first emission; live wave meshes appeared after emission. Sweep has a separate arc and is unchanged.

Added two outlined contracting ground charges at the same x/z and floor height as the actual waves. During waveTele both count down. The first disappears on first emission; the second remains during vulnerable recovery and follows the actual wave2 timer until second emission. Inactive/defeated/friendly states hide the cues. Pink and cream faces have dark edging; timing and ring count carry meaning without relying on color alone.

Authored values remain windup 1.05 seconds, followup 0.65 seconds, floor y=8, wave radius 0.6, speed 6.5, max radius 11 and recovery 2.8 seconds. Only the first three became shared constants. A static normalized comparison replacing these constants with their original literal values matched the complete prior bosses.ts byte-for-byte after newline normalization. Hit geometry, wave handling, phase logic, abilities, input and saves are unchanged.

Typecheck and whitespace checks passed. Source trace covers pre-emission, first emission, pending followup, second emission and inactive cancellation. No simulation, browser or device run was performed in this tranche. Camera visibility, visual distinction from damaging rings and creative acceptance remain pending a targeted playcheck. No attack timing or ability requirement was changed to accommodate the cue.

Next: a small related menu legibility fix, then package the local candidate without runtime claims.
