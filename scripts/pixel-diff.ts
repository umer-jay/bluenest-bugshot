import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';

// Compare decoded samples without perceptual thresholds or antialias exclusions.
export function comparePng(referenceBytes: Buffer, actualBytes: Buffer) {
  const reference = PNG.sync.read(referenceBytes);
  const actual = PNG.sync.read(actualBytes);
  if (reference.depth > 8 || actual.depth > 8) {
    throw new Error('Use PNGs with at most 8-bit channels; refusing lossy 16-bit normalization.');
  }
  if (reference.width !== actual.width || reference.height !== actual.height) {
    throw new Error(`Dimension mismatch: reference ${reference.width}×${reference.height}, actual ${actual.width}×${actual.height}. No resizing performed.`);
  }
  const { width, height } = reference;
  const diff = new PNG({ width, height });
  const overlay = new PNG({ width, height });
  let changedPixels = 0;
  let absoluteChannelError = 0;
  let maxChannelError = 0;
  for (let i = 0; i < reference.data.length; i += 4) {
    let changed = false;
    for (let c = 0; c < 4; c++) {
      const error = Math.abs(reference.data[i + c]! - actual.data[i + c]!);
      absoluteChannelError += error;
      maxChannelError = Math.max(maxChannelError, error);
      changed ||= error !== 0;
      overlay.data[i + c] = Math.round((reference.data[i + c]! + actual.data[i + c]!) / 2);
    }
    if (changed) changedPixels++;
    diff.data.set(changed ? [255, 0, 255, 255] : [0, 0, 0, 255], i);
  }
  const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  return {
    report: {
      pass: changedPixels === 0,
      width, height, totalPixels: width * height, changedPixels,
      changedPercent: changedPixels / (width * height) * 100,
      absoluteChannelError,
      meanAbsoluteChannelError: absoluteChannelError / reference.data.length,
      maxChannelError,
      referenceSha256: hash(referenceBytes), actualSha256: hash(actualBytes),
      comparison: 'Decoded 8-bit RGBA; exact samples; no masks, resizing or tolerance',
    },
    diff: PNG.sync.write(diff), overlay: PNG.sync.write(overlay),
  };
}

async function main() {
  const [referencePath, actualPath, outputPath, ...extra] = process.argv.slice(2);
  if (!referencePath || !actualPath || !outputPath || extra.length) {
    throw new Error('Usage: pnpm pixel-diff <reference.png> <actual.png> <new-output-directory>');
  }
  const output = resolve(outputPath);
  const [reference, actual] = await Promise.all([readFile(referencePath), readFile(actualPath)]);
  const result = comparePng(reference, actual);
  // Refuse existing directories so an accidental rerun cannot replace source/evidence.
  await mkdir(output);
  await Promise.all([
    writeFile(join(output, 'reference.png'), reference),
    writeFile(join(output, 'actual.png'), actual),
    writeFile(join(output, 'diff.png'), result.diff),
    writeFile(join(output, 'overlay.png'), result.overlay),
    writeFile(join(output, 'report.json'), JSON.stringify(result.report, null, 2) + '\n'),
    writeFile(join(output, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Chirp pixel comparison</title>
<style>body{font:14px system-ui;margin:24px}section{display:flex;gap:24px}figure{margin:0}img{max-width:none}pre{white-space:pre-wrap}</style>
<h1>${result.report.pass ? 'Exact decoded pixel match' : 'Pixel differences remain'}</h1>
<p>Comparison artifact only. Source provenance and implementation review are separate acceptance checks. Magenta marks every changed pixel; black marks unchanged pixels. Overlay averages RGBA samples.</p>
<pre>${JSON.stringify(result.report, null, 2)}</pre>
<section><figure><figcaption>Reference</figcaption><img src="reference.png"></figure><figure><figcaption>Actual</figcaption><img src="actual.png"></figure></section>
<section><figure><figcaption>Exact differences</figcaption><img src="diff.png"></figure><figure><figcaption>50% sample overlay</figcaption><img src="overlay.png"></figure></section>`),
  ]);
  console.log(JSON.stringify({ ...result.report, output }, null, 2));
  process.exitCode = result.report.pass ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Pixel comparison failed');
    process.exitCode = 2;
  });
}
