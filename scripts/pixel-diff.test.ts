import { describe, expect, it } from 'vitest';
import { PNG } from 'pngjs';
import { comparePng } from './pixel-diff';

function fixture(width = 2, height = 2, pixels?: number[]) {
  const png = new PNG({ width, height });
  png.data.fill(255);
  if (pixels) png.data.set(pixels);
  return PNG.sync.write(png);
}

describe('strict PNG comparison', () => {
  it('passes identical decoded pixels even with different PNG encoding', () => {
    const source = fixture();
    const encoded = PNG.sync.write(PNG.sync.read(source), { deflateLevel: 0 });
    const { report } = comparePng(source, encoded);
    expect(report.pass).toBe(true);
    expect(report.changedPixels).toBe(0);
    expect(report.absoluteChannelError).toBe(0);
    expect(report.referenceSha256).not.toBe(report.actualSha256);
  });

  it('fails a one-level channel change in one pixel without an antialias exception', () => {
    const { report, diff } = comparePng(fixture(), fixture(2, 2, [254, 255, 255, 255]));
    expect(report).toMatchObject({ pass: false, changedPixels: 1, changedPercent: 25, absoluteChannelError: 1, maxChannelError: 1 });
    expect(Array.from(PNG.sync.read(diff).data.subarray(0, 8))).toEqual([255, 0, 255, 255, 0, 0, 0, 255]);
  });

  it('counts alpha differences', () => {
    expect(comparePng(fixture(), fixture(2, 2, [255, 255, 255, 254])).report.changedPixels).toBe(1);
  });

  it('rejects mismatched dimensions rather than cropping or scaling', () => {
    expect(() => comparePng(fixture(), fixture(1, 4))).toThrow('Dimension mismatch');
  });

  it('rejects invalid PNG data', () => {
    expect(() => comparePng(fixture(), Buffer.from('invalid'))).toThrow();
  });
});
