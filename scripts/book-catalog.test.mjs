import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const content = JSON.parse(readFileSync(path.join(root, 'src/data/officialBookContent.json'), 'utf8'));
const catalogSource = readFileSync(path.join(root, 'src/data/books.ts'), 'utf8');
const downloadSource = readFileSync(path.join(root, 'src/lib/book-downloads.ts'), 'utf8');

for (const id of [
  'introduccion-al-humanismo-evolutivo-transpersonal',
  'humanismo-evolutivo-transpersonal',
  'introduccion-a-la-filosofia-de-occidente',
  'introduccion-a-la-antropologia',
]) {
  test(`${id} has a detail record and downloadable assets`, () => {
    const book = content[id];
    assert.ok(book);
    assert.equal(book.pdfUrl, `/books/${id}.pdf`);
    assert.equal(book.coverImage, `/design/books/${id}.png`);
    assert.ok(book.description.length && book.prologue.length && book.summary.length);
    assert.match(catalogSource, new RegExp(`id: '${id}'`));
    assert.match(downloadSource, new RegExp(`'${id}':`));

    const pdf = readFileSync(path.join(root, 'public', book.pdfUrl.slice(1)));
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    const cover = readFileSync(path.join(root, 'public', book.coverImage.slice(1)));
    assert.deepEqual([...cover.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  });
}

import { books } from '../src/data/books.ts';

test('nine public positions have registration slots and exclude the private biography', () => {
  assert.deepEqual(books.map((_, i) => String(i + 1).padStart(2, '0')),
    ['01', '02', '03', '04', '05', '06', '07', '08', '09']);
  assert.ok(books.every(book => typeof book.registro === 'string' && book.id !== 'biografia-mcm'));
});
