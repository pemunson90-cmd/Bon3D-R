// Only this module may attach candidate HTML, and only inside a new sandboxed window.
export const SANDBOX = 'allow-scripts allow-pointer-lock';
export const OFFLINE_POLICY = "default-src 'none'; script-src 'unsafe-inline' blob: data:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; worker-src blob:; frame-src 'self' about: blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'";

export function launchCandidate(candidate, host = window) {
  const popup = host.open('', '_blank', 'popup=false');
  if (!popup) return { opened: false, reason: 'The launch window was blocked. Allow a new window for this local file, then press Launch again.' };
  try {
    popup.opener = null;
    const doc = popup.document;
    doc.title = 'Playtest | ' + candidate.title;
    const policy = doc.createElement('meta');
    policy.httpEquiv = 'Content-Security-Policy';
    policy.content = OFFLINE_POLICY;
    doc.head.append(policy);
    const referrer = doc.createElement('meta');
    referrer.name = 'referrer';
    referrer.content = 'no-referrer';
    doc.head.append(referrer);
    const style = doc.createElement('style');
    style.textContent = 'html,body{margin:0;height:100%;background:#101922;color:#f2eee3;font:14px system-ui}body{display:flex;flex-direction:column}header{padding:10px 16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap;border-bottom:1px solid #42504d}strong{color:#d9f695}span{flex:1}small{display:block;color:#c8d0ca}button{padding:10px 16px;background:#d9f695;color:#152020;border:0;border-radius:6px;font:inherit;cursor:pointer}iframe{display:block;flex:1;width:100%;border:0;background:#101922;min-height:0}';
    doc.head.append(style);
    const header = doc.createElement('header');
    const title = doc.createElement('strong');
    title.textContent = candidate.title;
    const context = doc.createElement('span');
    context.textContent = candidate.build + ' | SHA-256 ' + candidate.sha256.slice(0, 12);
    const hint = doc.createElement('small');
    hint.textContent = 'Isolated, temporary play. Return to the gallery for notes. No game saves are shared.';
    context.append(hint);
    const close = doc.createElement('button');
    close.type = 'button';
    close.textContent = 'End playtest';
    close.addEventListener('click', () => popup.close());
    header.append(title, context, close);
    doc.body.append(header);
    const frame = doc.createElement('iframe');
    frame.setAttribute('title', candidate.title + ' isolated playtest');
    frame.setAttribute('sandbox', SANDBOX);
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('allow', "camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; fullscreen *; gamepad *");
    frame.setAttribute('allowfullscreen', '');
    // Attribute order matters: sandbox before srcdoc and before connection to the DOM.
    frame.srcdoc = candidate.html;
    doc.body.append(frame);
    popup.focus();
    return { opened: true, window: popup };
  } catch (error) {
    try { popup.close(); } catch { /* Closing an already closed window is harmless. */ }
    return { opened: false, reason: 'Could not prepare an isolated launch: ' + error.message };
  }
}
