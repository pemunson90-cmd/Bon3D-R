export interface PublicPassengerGuideLine {
  readonly label: string;
  readonly from: string;
  readonly to: string;
  /** A public boarding location and any requirement, or access directions for a foot route. */
  readonly departure: string;
  readonly returnHint: string;
  /** Boarding eligibility or foot access, independent of any vehicle's current location. */
  readonly available: boolean;
  /** Omit for a passenger service. Use 'foot' for a physical walking connection. */
  readonly kind?: 'service' | 'foot';
}

/** Callers supply only publicly advertised or already disclosed routes. */
export interface PublicPassengerGuideData {
  readonly lines: readonly PublicPassengerGuideLine[];
  readonly heading?: string;
  readonly note?: string;
}

const entities: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

function escapeText(value: string): string {
  return value.replace(/[&<>]/g, character => entities[character]);
}

function detail(label: string, value: string): string {
  return `<div><dt style="display:inline;font-weight:700">${label}</dt> <dd style="display:inline;margin:0">${escapeText(value)}</dd></div>`;
}

function routeHtml(line: PublicPassengerGuideLine, titleTag: 'h3' | 'h4'): string {
  const foot = line.kind === 'foot';
  const status = foot
    ? (line.available ? 'Open to walk' : 'Walking access closed')
    : (line.available ? 'Can board' : 'Boarding unavailable');
  return `<li class="e passenger-guide-route">
    <${titleTag} style="margin:0;font-size:1em;letter-spacing:normal"><b>${escapeText(line.label)}</b> <span class="tag">${status}</span></${titleTag}>
    <dl style="margin:.3em 0 0;line-height:1.4">
      ${detail('From', line.from)}
      ${detail('To', line.to)}
      ${detail(foot ? 'Walking approach' : 'Boarding', line.departure)}
      ${detail('Return', line.returnHint)}
    </dl>
  </li>`;
}

function routeList(lines: readonly PublicPassengerGuideLine[], label: string, nested: boolean): string {
  if (lines.length === 0) return '';
  const headingTag = nested ? 'h3' : 'h2';
  const titleTag = nested ? 'h4' : 'h3';
  return `<section class="passenger-guide-list">
    <${headingTag} style="margin:.64em 0 .27em;font-size:1em">${label}</${headingTag}>
    <ul role="list" style="margin:0;padding:0;list-style:none">
      ${lines.map(line => routeHtml(line, titleTag)).join('')}
    </ul>
  </section>`;
}

/** Read-only markup for the pause menu's existing text item and scroll panel. */
export function publicPassengerGuideHtml(data: PublicPassengerGuideData): string {
  const { lines } = data;
  const heading = data.heading?.trim() ?? '';
  const note = data.note?.trim() ?? '';
  const services = lines.filter(line => line.kind !== 'foot');
  const walks = lines.filter(line => line.kind === 'foot');
  return `<div class="log passenger-guide" style="min-width:0;overflow-wrap:anywhere">
    ${heading ? `<h2 style="margin:0 0 .3em;font-size:1.12em">${escapeText(heading)}</h2>` : ''}
    ${note ? `<p>${escapeText(note)}</p>` : ''}
    ${routeList(services, 'Passenger departures', Boolean(heading))}
    ${routeList(walks, 'On foot', Boolean(heading))}
    ${lines.length === 0 ? '<p>No public departures or walking links listed here yet.</p>' : ''}
  </div>`;
}
