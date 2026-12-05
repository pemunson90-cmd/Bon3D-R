/** Renderer-independent recovery. A full reload avoids duplicate input/audio listeners. */
export function showGraphicsRecovery(message: string, title = 'Graphics could not start') {
  let overlay = document.getElementById('boot');
  if (!overlay) { overlay = document.createElement('div'); overlay.id = 'boot'; document.body.appendChild(overlay); }
  overlay.replaceChildren();
  overlay.className = 'recovery';
  overlay.setAttribute('role', 'alertdialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'recovery-title');
  overlay.setAttribute('aria-describedby', 'recovery-description');
  const panel = document.createElement('section');
  const heading = document.createElement('h1'); heading.id = 'recovery-title'; heading.textContent = title;
  const description = document.createElement('p'); description.id = 'recovery-description';
  description.textContent = 'Retry to return to the main menu. Saved progress and settings are kept. Any progress that was not saved will be lost on reload.';
  const actions = document.createElement('div'); actions.className = 'recovery-actions';
  const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'Retry to main menu';
  retry.addEventListener('click', () => location.reload());
  const fallback = document.createElement('button'); fallback.type = 'button'; fallback.textContent = 'Retry with WebGL2';
  fallback.addEventListener('click', () => {
    const url = new URL(location.href); url.searchParams.set('gl', '1');
    if (url.href === location.href) location.reload(); else location.assign(url.href);
  });
  actions.append(retry, fallback);
  const details = document.createElement('details');
  const summary = document.createElement('summary'); summary.textContent = 'Technical details';
  const error = document.createElement('pre'); error.textContent = message;
  details.append(summary, error); panel.append(heading, description, actions, details); overlay.append(panel);
  // The renderer and its input poll may not exist. Native controls work without either.
  overlay.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const targets = [retry, fallback, summary];
    const index = targets.indexOf(document.activeElement as typeof retry);
    if (event.shiftKey && index <= 0) { event.preventDefault(); summary.focus(); }
    else if (!event.shiftKey && (index < 0 || index === targets.length - 1)) { event.preventDefault(); retry.focus(); }
  });
  retry.focus();
}
