// THE LOGO on the wall: icon D (three dots: paper, ink and violet, printed over each other on the jot bar's green), the
// same drawing as ui/icon.svg. On the Mac and iPad it sits at the top of the left column where the seven shelf rings
// were (Starky, 2026-12-12: the old app icon goes in the app, the rings stay out of the app icon). The shelf list under
// it still shows one shelf at a time. Decoration: the bar already says STKRS in words.
export const LOGO_SIZE = 168;

export function logoSvg(size = LOGO_SIZE) {
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">`
    + '<rect width="64" height="64" rx="14" fill="#E2E600"/>'
    + '<g style="isolation:isolate">'
    + '<circle style="mix-blend-mode:multiply" cx="21" cy="27" r="13" fill="#FAFAF7"/>'
    + '<circle style="mix-blend-mode:multiply" cx="34" cy="38" r="11.4" fill="none" stroke="#313D45" stroke-width="3.1"/>'
    + '<path style="mix-blend-mode:multiply" d="M34 25A13 13 0 0 0 34 51Z" fill="#313D45"/>'
    + '<circle style="mix-blend-mode:multiply" cx="44" cy="25" r="13" fill="#6B3FD9"/>'
    + '</g></svg>';
}

export const logoHtml = (size = LOGO_SIZE) => `<div class="side-logo">${logoSvg(size)}</div>`;
