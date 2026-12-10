import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {PNG} from 'pngjs';

// Owned synthetic fixture only. Preserve exact inputs rather than masking or retrying a mismatch.
export async function saveRegionMismatch(before: PNG, actual: PNG,
  rect: {x: number; y: number; width: number; height: number}, directory: string) {
  const expected = new PNG({width: rect.width, height: rect.height});
  for (let y = 0; y < rect.height; y++) {
    before.data.copy(expected.data, y * rect.width * 4,
      ((y + rect.y) * before.width + rect.x) * 4,
      ((y + rect.y) * before.width + rect.x + rect.width) * 4);
  }
  const dimensionsMatch = actual.width === rect.width && actual.height === rect.height;
  let differingPixels = 0;
  let firstDifference: {x: number; y: number; expected: number[]; actual: number[] | null} | null = null;
  for (let y = 0; y < rect.height; y++) for (let x = 0; x < rect.width; x++) {
    const offset = (y * rect.width + x) * 4;
    const reference = expected.data.subarray(offset, offset + 4);
    const observed = x < actual.width && y < actual.height
      ? actual.data.subarray((y * actual.width + x) * 4, (y * actual.width + x + 1) * 4) : null;
    if (!observed || !reference.equals(observed)) {
      differingPixels++;
      firstDifference ??= {x, y, expected: Array.from(reference), actual: observed ? Array.from(observed) : null};
    }
  }
  if (dimensionsMatch && differingPixels === 0) return null;
  const report = {scope: 'credential-free synthetic fixture', rect,
    viewport: {width: before.width, height: before.height},
    actual: {width: actual.width, height: actual.height}, dimensionsMatch,
    differingExpectedPixels: differingPixels, firstDifference};
  await mkdir(directory, {recursive: true});
  await Promise.all([
    writeFile(join(directory, 'viewport.png'), PNG.sync.write(before)),
    writeFile(join(directory, 'expected-crop.png'), PNG.sync.write(expected)),
    writeFile(join(directory, 'actual-crop.png'), PNG.sync.write(actual)),
    writeFile(join(directory, 'comparison.json'), JSON.stringify(report, null, 2) + '\n'),
  ]);
  return report;
}
