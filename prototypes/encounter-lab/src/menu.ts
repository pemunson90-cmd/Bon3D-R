import type { UiPress } from './input';

/** The same menu choices are reachable by pointer, keyboard and controller. */
export class MenuNavigation {
  constructor(private root: HTMLElement, private onBack: () => void) {
    root.addEventListener('keydown', event => {
      if (['Enter', 'NumpadEnter', 'Space'].includes(event.code) && (event.target as HTMLElement).tagName !== 'SELECT') {
        // Activation comes from the shared input edge so native clicks cannot activate a choice twice.
        event.preventDefault();
      }
      if (event.code !== 'Tab') return;
      event.preventDefault(); event.stopPropagation();
      this.move(event.shiftKey ? -1 : 1);
    });
  }
  private choices(): HTMLElement[] {
    return Array.from(this.root.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled), summary'))
      .filter(element => !element.hidden && element.getClientRects().length > 0);
  }
  focusFirst() { this.choices()[0]?.focus(); }
  private move(direction: number) {
    const choices = this.choices();
    if (!choices.length) return;
    const index = choices.indexOf(document.activeElement as HTMLElement);
    choices[index < 0 ? 0 : (index + direction + choices.length) % choices.length].focus();
  }
  step(ui: UiPress) {
    if (ui.back) { this.onBack(); return; }
    if (ui.up) this.move(-1);
    if (ui.down) this.move(1);
    const focused = document.activeElement as HTMLElement | null;
    if (!focused || !this.root.contains(focused)) { if (ui.confirm || ui.up || ui.down) this.focusFirst(); return; }
    if (focused.tagName === 'SELECT') {
      const select = focused as HTMLSelectElement;
      if (ui.left || ui.right) select.selectedIndex = (select.selectedIndex + (ui.right ? 1 : -1) + select.options.length) % select.options.length;
      if (ui.confirm) this.move(1);
    } else if (ui.confirm) focused.click();
  }
}
