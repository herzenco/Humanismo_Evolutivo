import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import test from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const content = JSON.parse(readFileSync(path.join(root, 'src/data/officialBookContent.json'), 'utf8'));
const catalogSource = readFileSync(path.join(root, 'src/data/books.ts'), 'utf8');
const downloadSource = readFileSync(path.join(root, 'src/lib/book-downloads.ts'), 'utf8');

test('Humanismo Evolutivo Transpersonal has a detail record and downloadable assets', () => {
  const id = 'humanismo-evolutivo-transpersonal';
  const book = content[id];
  assert.ok(book);
  assert.equal(book.pdfUrl, '/books/humanismo-evolutivo-transpersonal.pdf');
  assert.equal(book.coverImage, '/design/books/humanismo-evolutivo-transpersonal.png');
  assert.match(catalogSource, new RegExp(`id: '${id}'`));
  assert.match(downloadSource, new RegExp(`'${id}':`));

  const pdf = readFileSync(path.join(root, 'public', book.pdfUrl.slice(1)));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  const cover = readFileSync(path.join(root, 'public', book.coverImage.slice(1)));
  assert.deepEqual([...cover.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
});
