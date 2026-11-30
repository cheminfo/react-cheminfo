import { readArchive } from '../archiveFiles.ts';
import type { ArchiveEntry } from '../backupFiles.ts';
import { writeArchive } from '../backupFiles.ts';
import { writeSiteDocument } from '../siteDocument.ts';

import { bytesFor } from './seededArchives.ts';

/**
 * A document of the image site or of draw drawn from a seeded generator: its
 * originals mostly stored, its figure and attachments sometimes; one in four
 * zipped again inside a folder, any of its files stored then, its own JSON
 * files included.
 * @param random - The seeded generator, e.g. `new XSadd(seed).random`.
 * @param index - The document's number, written into its file names.
 * @returns The archive.
 */
export async function seededDocument(
  random: () => number,
  index: number,
): Promise<Blob> {
  const data: ArchiveEntry[] = [
    {
      path: `${index}.image.svg`,
      content: `<svg>${'<g/>'.repeat(Math.floor(random() * 5000))}</svg>`,
      stored: random() < 0.3,
    },
  ];
  for (let frame = Math.floor(random() * 4); frame > 0; frame--) {
    const size = Math.floor(random() * 300_000);
    data.push({
      path: `images/${index}-${frame}/frame.png`,
      content: bytesFor(random, 'random', size),
      stored: random() < 0.8,
    });
  }
  const attachments: ArchiveEntry[] = [];
  for (let table = Math.floor(random() * 3); table > 0; table--) {
    attachments.push({
      path: `tables/${table}.csv`,
      content: 'a,b\n'.repeat(Math.floor(random() * 2000)),
      stored: random() < 0.3,
    });
  }
  const document = await writeSiteDocument(
    {
      data,
      ...(random() < 0.6 ? { view: { zoom: index } } : {}),
      ...(random() < 0.5
        ? { preferences: { id: `w${index}`, name: 'Saved', preferences: {} } }
        : {}),
      attachments,
    },
    { site: random() < 0.7 ? 'image' : 'draw', generator: `site ${index}` },
  );
  if (random() >= 0.25) return document;
  const files = await readArchive(document);
  return writeArchive(
    files.map(({ path, bytes }) => ({
      path: `Downloads/${index}/${path}`,
      content: bytes,
      stored: random() < 0.5,
    })),
  );
}

/**
 * Documents that do not open, or open without their view or preferences: no
 * manifest of the family, its data lost, a view and preferences that do not
 * read or are not there, a manifest that does not read above one that does.
 * @returns The archives.
 */
export async function specialDocuments(): Promise<Blob[]> {
  const figure = { path: 'figure.svg', content: '<svg/>', stored: true };
  return [
    await writeArchive([
      { path: 'manifest.json', content: '{"generator":"x"}' },
    ]),
    await writeArchive([manifestOf({ data: ['figure.svg'] })]),
    await writeArchive([
      manifestOf({
        data: ['figure.svg'],
        view: 'view.json',
        preferences: 'preferences.json',
      }),
      figure,
      { path: 'view.json', content: '{broken', stored: true },
      { path: 'preferences.json', content: '{"format":"x"}', stored: true },
    ]),
    await writeArchive([
      manifestOf({
        data: ['figure.svg'],
        view: 'gone.json',
        preferences: 'gone.json',
      }),
      figure,
    ]),
    await writeArchive([
      { path: 'a/manifest.json', content: '{broken', stored: true },
      {
        path: 'a/b/manifest.json',
        content: manifestOf({ data: ['figure.svg'] }).content,
      },
      { ...figure, path: 'a/b/figure.svg' },
      { path: 'a/b/files/notes.txt', content: 'notes', stored: true },
    ]),
  ];
}

// The image site's manifest, stored, with the fields given.
function manifestOf(fields: object): ArchiveEntry {
  return {
    path: 'manifest.json',
    content: JSON.stringify({
      format: 'cheminfo',
      version: 2,
      site: 'image',
      ...fields,
    }),
    stored: true,
  };
}
