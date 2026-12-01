# Early packing failure and correction

The initial bundle command completed and produced the milestone-1 HTML. A subsequent syntax inspection of the packed script failed with `SyntaxError: missing ) after argument list`. The source bundle contained JavaScript regular expressions with dollar/backtick sequences. Passing that bundle as the replacement string to `String.replace` interpreted those sequences as replacement tokens and inserted the surrounding HTML into JavaScript.

Correction: the HTML packer now uses replacement callback functions, which insert the bundle literally. The artifact integrity check parses the actual inline script, verifies matching source hashes and rejects remaining external asset elements. The failed early file remains preserved in checkpoints/milestone-1.zip as historical evidence. Do not launch that milestone; use build/Ghost-Lab.html after the corrected integrity pass.

No browser was launched to diagnose or correct this issue.
