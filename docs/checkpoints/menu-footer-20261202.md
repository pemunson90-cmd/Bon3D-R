# Menu footer legibility

One CSS selector changed: footer text now has a 12px minimum, full-opacity bone2 color, 1.45 line height and long-token wrapping. Previously the 13px minimum UI scale yielded 10.14px footers, further dimmed by 0.75 opacity. Menu actions, navigation, bindings and content are unchanged.

Static contrast calculation for bone2 against the title panel's 0.82 opacity over white gives 5.02:1, above 4.5:1. Opaque menu panels are darker. This is a calculated color check, not a rendered/device observation. No runtime test was run. Wrapping and short-screen menu fit remain targeted device acceptance items.
