let stopRecovery: (() => void) | undefined;

/** Renderer-independent recovery. A full reload avoids duplicate input/audio listeners. */
export function showGraphicsRecovery(message: string, title = 'Graphics could not start') {
  stopRecovery?.();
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
  retry.addEventListener('click', () => { stop(); location.reload(); });
  const fallback = document.createElement('button'); fallback.type = 'button'; fallback.textContent = 'Retry with WebGL2';
  fallback.addEventListener('click', () => {
    stop();
    const url = new URL(location.href); url.searchParams.set('gl', '1');
    if (url.href === location.href) location.reload(); else location.assign(url.href);
  });
  actions.append(retry, fallback);
  const details = document.createElement('details');
  const summary = document.createElement('summary'); summary.textContent = 'Technical details';
  const error = document.createElement('pre'); error.textContent = message;
  const help = document.createElement('p');
  help.textContent = 'Use Tab or arrow keys, touch a button, or use the controller stick / D-pad and A.';
  details.append(summary, error); panel.append(heading, description, actions, help, details); overlay.append(panel);
  const targets = [retry, fallback, summary];
  const move = (direction: number) => {
    const index = targets.indexOf(document.activeElement as typeof retry);
    targets[(Math.max(0, index) + direction + targets.length) % targets.length].focus();
  };
  // Stop the suspended game's keyboard handler from consuming native recovery controls.
  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Tab' || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      move(event.key === 'ArrowUp' || event.key === 'ArrowLeft' || (event.key === 'Tab' && event.shiftKey) ? -1 : 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) (targets.includes(document.activeElement as typeof retry) ? document.activeElement as HTMLElement : retry).click();
    }
  };
  const onKeyUp = (event: KeyboardEvent) => event.stopPropagation();
  overlay.addEventListener('keydown', onKeyDown);
  overlay.addEventListener('keyup', onKeyUp);

  // This poll does not use WebGPU, the renderer's frame loop, Input or game state.
  let frame = 0, active = true, armed = false, previousDirection = 0, previousConfirm = false, padId = '';
  function stop() {
    active = false; cancelAnimationFrame(frame);
    overlay!.removeEventListener('keydown', onKeyDown);
    overlay!.removeEventListener('keyup', onKeyUp);
    if (stopRecovery === stop) stopRecovery = undefined;
  }
  stopRecovery = stop;
  const poll = () => {
    if (!active) return;
    if (!overlay!.isConnected) { stop(); return; }
    let pad: Gamepad | null = null;
    try { pad = [...(navigator.getGamepads?.() ?? [])].find(p => p?.connected) ?? null; }
    catch { /* Native keyboard and touch remain available if the browser has no gamepad access. */ }
    if (!pad || document.hidden) { armed = false; padId = ''; }
    else {
      const id = `${pad.index}:${pad.id}`;
      if (id !== padId) { armed = false; padId = id; previousDirection = 0; previousConfirm = false; }
      const pressed = (i: number) => !!pad!.buttons[i]?.pressed || (pad!.buttons[i]?.value ?? 0) > .5;
      const axis = Math.abs(pad.axes[1] ?? 0) > .55 ? pad.axes[1] : pad.axes[0] ?? 0;
      const direction = pressed(12) || pressed(14) ? -1 : pressed(13) || pressed(15) ? 1 : axis < -.55 ? -1 : axis > .55 ? 1 : 0;
      const confirm = pressed(0);
      if (!armed) {
        // An interrupted held press must never reload the game without a fresh choice.
        armed = !pad.buttons.some(b => b.pressed || b.value > .4) && pad.axes.every(a => Math.abs(a) < .2);
      } else {
        if (direction && direction !== previousDirection) move(direction);
        if (confirm && !previousConfirm) (targets.includes(document.activeElement as typeof retry) ? document.activeElement as HTMLElement : retry).click();
      }
      previousDirection = direction; previousConfirm = confirm;
    }
    if (active) frame = requestAnimationFrame(poll);
  };
  retry.focus();
  frame = requestAnimationFrame(poll);
  return stop;
}
