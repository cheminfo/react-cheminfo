// tokens-ok: file — a mark is asserted in the colours it draws.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { OUTSIDE_SITE } from '../../core/__tests__/outsideSite.ts';
import { siteById } from '../../core/lookup.ts';
import { ECOSYSTEM_SITES } from '../../core/sites.ts';
import { SiteMark } from '../marks.tsx';
import { NMRIUM_MARK } from '../nmriumMark.tsx';

test('a mark is drawn from the site itself or from its identifier alike', () => {
  const byId = renderToStaticMarkup(<SiteMark siteId="pdb" />);
  const bySite = renderToStaticMarkup(<SiteMark site={siteById('pdb')} />);

  expect(byId).toBe(bySite);
  expect(byId).toContain('width="28" height="28"');
  expect(byId).toContain('fill="#2563eb"');
  expect(byId).toContain('fill="#fbbf24"');
});

test('NMRium keeps its own mark, though it is a page of nmr', () => {
  const html = renderToStaticMarkup(<SiteMark {...NMRIUM_MARK} size={36} />);

  expect(html).toContain('width="36" height="36"');
  // The plum plate, and the orange half of NMRium's symbol on it.
  expect(html).toContain('fill="#2b143e"');
  expect(html).toContain('fill="#ea580c"');
  expect(html).not.toBe(renderToStaticMarkup(<SiteMark siteId="nmr" />));
});

test('a mark with neither the site nor its identifier says so', () => {
  expect(() => renderToStaticMarkup(<SiteMark />)).toThrow(
    'SiteMark needs one of its `site` and `siteId` props',
  );
});

test('token colours let a site retune its own mark', () => {
  const html = renderToStaticMarkup(<SiteMark siteId="pdb" colors="tokens" />);

  expect(html).toContain('fill="var(--brand)"');
  expect(html).toContain('fill="var(--brand-alt)"');
  expect(html).not.toContain('#2563eb');
  expect(html).not.toContain('#fbbf24');
});

test('the plate can be dropped for a mark already on a coloured surface', () => {
  const withPlate = renderToStaticMarkup(<SiteMark siteId="smiles" />);
  const without = renderToStaticMarkup(
    <SiteMark siteId="smiles" plate={false} />,
  );

  expect(withPlate).toContain('<rect');
  expect(without).not.toContain('<rect');
  expect(without).toContain('stroke="#ea580c"');
});

test('a plate as light as the page keeps its hairline', () => {
  const html = renderToStaticMarkup(<SiteMark siteId="lcao" size={16} />);

  expect(html).toContain('width="16" height="16"');
  expect(html).toContain('stroke="#dfe3e8"');
  expect(html).toContain('rx="6.5"');
});

test('every site of the family has a mark that draws', () => {
  for (const site of ECOSYSTEM_SITES) {
    const html = renderToStaticMarkup(<SiteMark siteId={site.id} />);

    expect(html.startsWith('<svg')).toBe(true);
    expect(html).not.toContain('undefined');
  }
});

test('a site no menu lists yet draws its mark from its identifier', () => {
  const molecules = renderToStaticMarkup(<SiteMark siteId="molecules" />);

  expect(molecules).toContain('fill="#be185d"');
  expect(molecules).toContain('fill="#5eead4"');
});

test('fair draws its archive box on its olive plate, the peak in light blue', () => {
  const fair = renderToStaticMarkup(<SiteMark siteId="fair" />);

  expect(fair).toContain('fill="#3f6212"');
  expect(fair).toContain('fill="#7dd3fc"');
  // The handle is cut out of the box rather than painted in the page's brand.
  expect(fair).toContain('fill-rule="evenodd"');
  expect(fair).not.toContain('var(--brand)');
});

test('electrochemistry draws its cell on a violet plate, only the two metal plates in copper', () => {
  const cell = renderToStaticMarkup(<SiteMark siteId="electrochemistry" />);

  expect(cell).toContain('fill="#8c52cf"');
  expect(cell.match(/#fcb473/g)).toStrictEqual(['#fcb473']);
  expect(cell).toContain('d="M7 4V24M25 4V24" fill="none" stroke="#fcb473"');
});

test('image draws a nucleus, the outline found around it, and a second object', () => {
  const html = renderToStaticMarkup(<SiteMark siteId="image" />);

  expect(html).toContain('fill="#0c0a3e"');
  expect(html.match(/<circle /g)).toHaveLength(3);
  expect(html).toContain(
    '<circle cx="12.5" cy="13" r="8.75" fill="none" stroke="#22d3ee" stroke-width="2.5"></circle>',
  );
});

test('chembio and wikidata draw the marks they brought with them', () => {
  const chembio = renderToStaticMarkup(<SiteMark siteId="chembio" />);
  const wikidata = renderToStaticMarkup(<SiteMark siteId="wikidata" />);

  expect(chembio).toContain('fill="#c2410c"');
  expect(chembio).toContain('fill="#a3e635"');
  expect(wikidata).toContain('fill="#5c4033"');
  expect(wikidata).toContain('fill="#6b9bf2"');
});

test('a site outside the family is drawn with the glyph it brings', () => {
  const html = renderToStaticMarkup(
    <SiteMark
      site={OUTSIDE_SITE}
      glyph={(accent) => <circle cx="16" cy="16" r="6" fill={accent} />}
    />,
  );

  expect(html).toContain('fill="#0f5132"');
  expect(html).toContain(
    '<circle cx="16" cy="16" r="6" fill="#facc15"></circle>',
  );
});

test('a site outside the family with no glyph says so', () => {
  expect(() => renderToStaticMarkup(<SiteMark site={OUTSIDE_SITE} />)).toThrow(
    'SiteMark has no drawing for spectra: pass its glyph',
  );
});
