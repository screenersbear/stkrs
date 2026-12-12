import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LOGO_SIZE, logoSvg, logoHtml } from '../../ui/logic/logo.mjs';

const shapes = (svg) => svg.slice(svg.indexOf('<rect')).replace(/<\/svg>\s*$/, '').replace(/\s+/g, '');

describe('logoSvg', () => {
  it('draws icon D at the set size, hidden from screen readers', () => {
    const svg = logoSvg();
    expect(svg).toContain(`width="${LOGO_SIZE}" height="${LOGO_SIZE}" viewBox="0 0 64 64" aria-hidden="true"`);
    expect(svg).toContain('fill="#E2E600"');
    expect(svg).toContain('fill="#6B3FD9"');
    expect(svg.match(/mix-blend-mode:multiply/g)).toHaveLength(4);
  });

  it('is the same drawing as the app icon (ui/icon.svg)', () => {
    const icon = readFileSync(join(process.cwd(), 'ui', 'icon.svg'), 'utf8');
    expect(shapes(logoSvg())).toBe(shapes(icon.replace(/<!--[\s\S]*?-->/, '')));
  });

  it('takes another size', () => {
    expect(logoSvg(40)).toContain('width="40" height="40"');
  });

  it('keeps a size even when given none or nonsense', () => {
    expect(logoSvg(undefined)).toContain(`width="${LOGO_SIZE}"`);
    expect(logoSvg(0)).toContain('width="0"');
  });
});

describe('logoHtml', () => {
  it('wraps the logo for the left column', () => {
    expect(logoHtml()).toBe(`<div class="side-logo">${logoSvg()}</div>`);
    expect(logoHtml(50)).toContain('width="50"');
  });
});
