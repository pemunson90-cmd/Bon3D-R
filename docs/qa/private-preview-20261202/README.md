# Private interactive preview proof | 2 December 2026

**PASS, MetaWeave, 8:10:46 PM to 8:11:15 PM ET (UTC-05:00).** A fresh
Canvas2D sample received a trusted browser keyboard event and visibly moved its
square from cell 0 to cell 1. This proves the private input/render/capture path
for this sample. It is not a Bon3D gameplay, WebGPU, touch, physical-device or
human acceptance result.

Pat authorized this harmless sample preflight in the coordinator continuation,
citing `Sentinel_02b376bca9308191a4bbb3d498118462` and project confirmation
`Sentinel_376a9023200081918ac3e7eedaaa8115`. The sample was authored independently
here. No game source, asset, build, save or previously denied artifact was read
into, opened through, copied to, derived into or served by this preview.

## Evidence

- [Before keyboard input](before-keyboard.jpg): square in cell 0, changes 0.
- [After keyboard input](after-keyboard.jpg): square in cell 1; visible status
  `Cell 1; changes 1; last input keyboard ArrowRight; trusted true`.
- Source: [sample/index.html](sample/index.html). Six cells, one square, keyboard
  and native buttons; no dependencies, persistence or outbound requests. CSP
  blocks connections. Only Right Arrow was exercised for this proof.
- The supported browser action was `samplePage.pressKey(6, "Right")`, where 6
  was the freshly observed accessibility-tree index of the focusable canvas.
  No page evaluation, synthetic dispatchEvent, DOM mutation or raw CDP was used.
- Before and after images are the JPEG bytes returned by
  `samplePage.getScreenshot()`, saved locally without image manipulation.

| File | SHA-256 |
|---|---|
| `sample/index.html` | `e69566f41df4855a53df0462dddab0edbf5c856eea284967e66a9e5d922f15cc` |
| `before-keyboard.jpg` | `b712c00b72820b05a285c7237e4f5f95b74eded29ecbcae43cd6a9fb87f218ac` |
| `after-keyboard.jpg` | `c2e5925d8941fce9b03c1944983b9ca186efc24181a010af0f5a85b253ac4dc1` |
| `connection-attempt.jpg` | `ae9385fd23e526b844bdd0e809d57a120548d4444de3713f89f41e1962e97a99` |

## Repeat the authorized sample

1. Use this exact sample directory as the server root, not the repository or any
   game build directory. Run in a temporary terminal:

   ```powershell
   python -u -m http.server 18743 --bind 127.0.0.1 --directory 'C:/Users/Archi/Documents/Codex Homebase C/Dot-Bon3D-Master-Layout-20261202/docs/qa/private-preview-20261202/sample'
   ```

2. Open `http://127.0.0.1:18743/` through the documented browser tab API. Select
   the drawing and press Right Arrow. The square must move one numbered cell
   and the status must show keyboard ArrowRight, changes 1 and trusted true.
   Capture before and after using the supported screenshot API. Accessibility
   indices are transient: read the current tree before targeting the canvas.
3. Close the created sample tab and stop that terminal with Ctrl+C. The sample
   needs no installation, account, internet, repository server or persistent
   service. No changes to game or personal save storage are involved.

Documentation inspected in the installed browser interface:
`agent.documentation.get("local-web-development")` describes local HTTP apps
at localhost/127.0.0.1 and normal reload; `"screenshots"` documents JPEG capture;
`"browser-troubleshooting"` documents diagnosis of a failed local connection.
The browser getState/getBrowser documentation supplied create/get tab, reload,
accessibility state, pressKey, getScreenshot and close APIs. This is the
documented permitted method for a new authorized sample, not permission to
rehost a previously denied artifact.

## Connection history and stop state

The first hidden Python attempt did not remain running. Its stdout/stderr files
are preserved empty. A foreground sandbox process then listened, but Chrome
timed out; [connection-attempt.jpg](connection-attempt.jpg) preserves that
result. That process was stopped. The same narrow loopback command succeeded
after normal process permission approval, and a normal reload of the same tab
returned HTTP 200 at 8:10:46 PM ET. There was no browser policy denial for this
sample, no security-setting change and no alternate browser route.

The successful server was stopped with Ctrl+C, and the created tab was closed.
There is no ongoing server, worker or polling promised by this receipt.
The exact denied Scareground + Industrial artifact remains prohibited from
opening, rehosting, derivation or alternate-surface routing. This sample does
not establish permission for that artifact, nor prove a future game's renderer,
offline startup, inputs or saves. A future approved package must use its own
permitted origin and produce gameplay evidence tied to its exact bytes.
