// THE LINE ICONS inside the ring buttons (the Dots mockups): one even 1.5px line, round ends, drawn on a 24 grid. The
// ring round them is the button's own 1.5px edge (ui/styles/base.css .ring-btn), so an icon is only its inner line.

const I = {
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><line x1="15" y1="15" x2="19.5" y2="19.5"/>',
  options: '<line x1="4.5" y1="8.5" x2="19.5" y2="8.5"/><line x1="4.5" y1="15.5" x2="19.5" y2="15.5"/><circle cx="9" cy="8.5" r="2.2" fill="currentColor"/><circle cx="15" cy="15.5" r="2.2" fill="currentColor"/>',
  add: '<line x1="12" y1="6" x2="12" y2="18"/><line x1="6" y1="12" x2="18" y2="12"/>',
  back: '<polyline points="14,6 8,12 14,18"/>',
  pin: '<line x1="12" y1="14" x2="12" y2="20"/><path d="M8.5 4.5h7l-1 5 2.5 4.5H7l2.5-4.5z"/>',
  grow: '<rect x="6.5" y="4" width="11" height="16" rx="2"/><line x1="9.5" y1="9" x2="14.5" y2="9"/><line x1="9.5" y1="12.5" x2="14.5" y2="12.5"/>',
  write: '<path d="M6 18l1-4 8.5-8.5 3 3L10 17z"/><line x1="13.5" y1="7.5" x2="16.5" y2="10.5"/>',
  move: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="14,7 19,12 14,17"/>',
  done: '<polyline points="6,12.5 10.5,17 18,7.5"/>',
  undo: '<path d="M9 9h6a3.5 3.5 0 0 1 0 7h-4"/><polyline points="11.5,6 8.5,9 11.5,12"/>',
  archive: '<rect x="4.5" y="5" width="15" height="4" rx="1"/><path d="M6 9v9.5h12V9"/><line x1="10" y1="12.5" x2="14" y2="12.5"/>',
  attach: '<path d="M16 8l-6.4 6.4a1.9 1.9 0 0 0 2.7 2.7l6.6-6.6a3.7 3.7 0 0 0-5.2-5.2L7 12a5.5 5.5 0 0 0 7.8 7.8l4.7-4.7"/>',
  close: '<line x1="7" y1="7" x2="17" y2="17"/><line x1="17" y1="7" x2="7" y2="17"/>',
  share: '<path d="M9 9.5H7v10h10v-10h-2"/><line x1="12" y1="3.5" x2="12" y2="14"/><polyline points="8.5,7 12,3.5 15.5,7"/>',
  sidebar: '<rect x="4" y="5" width="16" height="14" rx="2"/><line x1="10" y1="5" x2="10" y2="19"/>',
  color: '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>',
  more: '<circle cx="6.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="17.5" cy="12" r="1.2" fill="currentColor"/>',
  project: '<rect x="9.5" y="5.5" width="9" height="9" rx="1.5"/><path d="M6 9v7.5A1.5 1.5 0 0 0 7.5 18H15"/>',
  bin: '<line x1="6" y1="8" x2="18" y2="8"/><path d="M9.5 8V5.5h5V8"/><path d="M7.5 8l1 11.5h7l1-11.5"/>',
  // The writing tools on a page and in the composer (Starky, 2026-12-21: "make them icons for each, not words").
  heading: '<line x1="7" y1="5.5" x2="7" y2="18.5"/><line x1="17" y1="5.5" x2="17" y2="18.5"/><line x1="7" y1="12" x2="17" y2="12"/>',
  bullet: '<circle cx="6" cy="8" r="1.3" fill="currentColor"/><circle cx="6" cy="16" r="1.3" fill="currentColor"/><line x1="10" y1="8" x2="19" y2="8"/><line x1="10" y1="16" x2="19" y2="16"/>',
  checkbox: '<rect x="5" y="5" width="14" height="14" rx="2.5"/><polyline points="8.5,12.5 11,15 15.5,9.5"/>',
  bold: '<path d="M8 5.5h4.8a3.2 3.2 0 0 1 0 6.4H8zM8 11.9h5.6a3.3 3.3 0 0 1 0 6.6H8z" stroke-width="2.2"/>',
  italic: '<line x1="10" y1="5.5" x2="17" y2="5.5"/><line x1="7" y1="18.5" x2="14" y2="18.5"/><line x1="13.5" y1="5.5" x2="10.5" y2="18.5"/>',
};

export const ICON_IDS = Object.freeze(Object.keys(I));

// The icon's svg. An unknown id draws the plus, so a typo never leaves a button blank.
export function icon(id, size = 22) {
  return `<svg class="icon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${I[id] ?? I.add}</svg>`;
}

