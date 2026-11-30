// What benchmark/svgTag.js reads, built at start from seeded bytes: the
// figure the image site saves for J1 (PI-Ag_2-2_0010.tif), laid out as the
// site lays it out — its root, its metadata holding the document's source and
// the index of its files, the picture in <image id="raster"> as a PNG of
// 4 930 655 bytes in a data: URL of 6 574 230 characters, and the outlines of
// its 143 objects: 6 643 965 characters, J1's 6 644 300 — and the values of
// a drawing's attributes. Every text is decoded from UTF-8, as the site reads
// a project's figure, so each is one flat string: one byte a character when
// every character is Latin-1 (J1's metadata writes nm²), two bytes when one
// is not (an en dash in the name).

import { XSadd } from 'ml-xsadd';

/** The bytes of J1's figure's picture. */
const PICTURE_BYTES = 4_930_655;

/** The objects J1 outlines. */
const OBJECTS = 143;

/** The H and V steps of each outline: J1's figure writes 67 824 characters after its picture. */
const STEPS = 51;

/** How many attribute values the drawing's suite reads at a time. */
const VALUES = 20_000;

const PNG_START = [
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 8, 0, 0,
  0, 8, 0, 8, 2, 0, 0, 0,
];

/**
 * J1's figure, as one-byte and as two-byte text.
 * @returns {{ 'one-byte': string, 'two-byte': string }} The two figures.
 */
export function buildFigures() {
  const random = new XSadd(20261130);
  const href = `data:image/png;base64,${pictureBase64(random)}`;
  const outlines = outlinePath(random);
  const digest = hexOf(random, 64);
  return {
    'one-byte': decoded(figureMarkup(href, outlines, digest, 'PI-Ag_2-2_0010')),
    'two-byte': decoded(
      figureMarkup(href, outlines, digest, 'PI-Ag_2-2_0010 – copy'),
    ),
  };
}

/**
 * The values of a drawing's attributes, as an XML reader hands them over one
 * at a time: with no entity at all, or each holding one or two.
 * @returns {{ plain: string[], entities: string[] }} 20 000 values of each kind.
 */
export function drawingValues() {
  const random = new XSadd(1130);
  const plain = [];
  const entities = [];
  const words = ['none', 'round', 'translate(12 40)', '#e69f00', 'url(#halo)'];
  const marks = ['&amp;', '&lt;', '&#10;', '&quot;', '&nbsp;'];
  for (let index = 0; index < VALUES; index++) {
    const number = (random.getFloat() * 2048).toFixed(2);
    const word = words[index % words.length];
    plain.push(index % 3 === 0 ? `M${number} ${number}L${number}Z` : word);
    entities.push(`${word} ${marks[index % marks.length]} ${number}`);
  }
  return { plain, entities };
}

function figureMarkup(href, outlines, digest, name) {
  const files = `[{"name":"${name}.tif","bytes":8391182,"sha256":"${digest}"}]`;
  const data = `{"format":"image.cheminfo.org/document","version":1,"name":"${name}","notes":"","images":[{"name":"${name}.tif","source":{"kind":"files","files":${files},"assembly":{"kind":"single"}},"annotations":[],"id":"i1"}],"nextImage":2,"current":"i1","workflow":{"format":"image.cheminfo.org/workflow","version":1,"steps":[{"id":"s1","op":"filter.gaussian","v":1,"on":true,"params":{"sigma":{"value":1.0752618984,"unit":"nm"},"size":null,"border":"reflect101"}},{"id":"s2","op":"threshold","v":1,"on":true,"params":{"method":"otsu","level":0.5,"objects":"dark","scope":"plane"}},{"id":"s3","op":"objects.watershed","v":1,"on":true,"params":{"objects":"auto","seedDistance":{"value":6.9892023396,"unit":"nm"},"neighbourhood":"star","minArea":{"value":23.6295953187,"unit":"nm²"},"maxArea":null,"excludeEdges":true},"in":{"seedsFrom":"s1"}}],"nextId":4,"recipe":"count-objects","createdWith":{"app":"image.cheminfo.org","version":"0.0.0","commit":"a1b2c3d"}},"display":{"channels":{"c0@16":{"visible":true,"lut":"grey","min":10538,"max":52380,"gamma":1}},"mode":"add","showClipping":false,"mask":{"color":"#E69F00","opacity":0.5},"saturated":0.0035},"figure":{"overlays":[],"annotations":true,"channelLegend":"auto","lutLegend":"auto","planeLabel":"auto","credit":"auto","layout":"single"}}`;
  const view = `{"selectedStep":"s3","plane":{"z":0,"t":0},"window":null,"panes":1,"paneSteps":[]}`;
  const source = `<cheminfo:source xmlns:cheminfo="https://www.cheminfo.org/ns/source/2" site="image" href="https://image.cheminfo.org/" generator="image.cheminfo.org 0.0.0" digest="${digest}"><cheminfo:data version="1" encoding="json">${data}</cheminfo:data><cheminfo:view version="1" encoding="json">${view}</cheminfo:view></cheminfo:source>`;
  const index = `<image:files xmlns:image="https://image.cheminfo.org/ns#">{"i1":${files}}</image:files>`;
  const picture = `<image id="raster" href="${href}" x="0" y="0" width="2048" height="2048" preserveAspectRatio="none" image-rendering="pixelated" style="image-rendering:pixelated"></image>`;
  const filter = `<defs><filter id="results-halo_R_3kd_" filterUnits="userSpaceOnUse" x="-7" y="-7" width="2062" height="2062" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="1" result="spread"></feMorphology><feFlood flood-color="#000000" flood-opacity="0.6"></feFlood><feComposite in2="spread" operator="in" result="halo"></feComposite><feMerge><feMergeNode in="halo"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge></filter></defs>`;
  const objects = `<g id="overlays"><g data-layer="objects"><g data-step="s3">${filter}<g filter="url(#results-halo_R_3kd_)"><path d="${outlines}" fill="none" fill-rule="evenodd" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="miter"></path></g></g></g></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 2048 2048" width="2048" height="2048"><metadata>${source}${index}</metadata><g data-panel="merge" transform="translate(0 0)">${picture}${objects}<g id="annotations"></g></g></svg>`;
}

// A PNG's signature and header, then seeded bytes, in base64.
function pictureBase64(random) {
  const bytes = new Uint8Array(PICTURE_BYTES);
  bytes.set(PNG_START);
  for (let index = PNG_START.length; index < bytes.length; index++) {
    bytes[index] = random.getUint32() & 0xff;
  }
  const parts = [];
  for (let start = 0; start < bytes.length; start += 0x8000) {
    parts.push(String.fromCodePoint(...bytes.subarray(start, start + 0x8000)));
  }
  return btoa(parts.join(''));
}

// The outlines of the objects, as pixel edges: a run of H and V steps each.
function outlinePath(random) {
  let path = '';
  for (let object = 0; object < OBJECTS; object++) {
    let x = 20 + Math.floor(random.getFloat() * 2000);
    let y = 20 + Math.floor(random.getFloat() * 2000);
    path += `M${x} ${y}`;
    for (let step = 0; step < STEPS; step++) {
      x += Math.floor(random.getFloat() * 9) - 4;
      y += 1;
      path += `H${x}V${y}`;
    }
    path += 'Z';
  }
  return path;
}

function hexOf(random, length) {
  let hex = '';
  for (let index = 0; index < length; index++) {
    hex += Math.floor(random.getFloat() * 16).toString(16);
  }
  return hex;
}

function decoded(text) {
  return new TextDecoder().decode(new TextEncoder().encode(text));
}
