import type { JournalRegion } from '../data/regional-journal';

const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));

/** Reuses the Bones & Memories log styling and the menu's existing scroll routes. */
export function regionalJournalHtml(regions: readonly JournalRegion[]): string {
  let html = '<div class="log"><p>Your earned rewards and completed work, by region. Entries appear as you find them. Revisits count once.</p>';
  for (const region of regions) {
    html += `<section aria-label="${esc(region.name)}"><h3>${esc(region.name)} (${region.earned} recorded)</h3>`;
    const fragments = region.entries.filter(entry => entry.fragment && entry.label === 'Bone fragment').length;
    html += '<ul style="list-style:none;padding:0">';
    if (fragments) html += `<li class="e">&#10003; Bone fragments: ${fragments} found</li>`;
    for (const entry of region.entries) {
      if (entry.fragment && entry.label === 'Bone fragment') continue;
      html += `<li class="e">&#10003; ${esc(entry.label)}</li>`;
    }
    html += '</ul>';
    if (!region.earned) html += '<p>No completed entries here yet. Keep exploring.</p>';
    html += '</section>';
  }
  return html + '<p>Unfound discoveries stay off these pages.</p></div>';
}
