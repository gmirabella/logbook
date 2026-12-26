import { inkMatrix, inks } from '../src/ink';
import { themes } from '../src/ui';
import { plates, firstPanorama } from '../src/plates';

test('every panorama has a unique name and a valid landscape crop', () => {
  expect(new Set(plates.map((p) => p.name)).size).toBe(plates.length);
  expect(plates.slice(firstPanorama)).toHaveLength(20);
  for (const p of plates.slice(firstPanorama)) {
    const [top, bottom] = p.band!;
    expect(top).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThanOrEqual(1024);
    expect(bottom - top).toBeGreaterThan(320);
  }
});
test('all themes supply distinct ink pairs and preserve opacity', () => {
  expect(Object.keys(inks).sort()).toEqual(themes.map(([id]) => id).sort());
  expect(new Set(themes.map(([id]) => inkMatrix(id).join(','))).size).toBe(themes.length);
  for (const [id] of themes) {
    const m = inkMatrix(id);
    expect(m).toHaveLength(20);
    expect(m.slice(-5)).toEqual([0, 0, 0, 1, 0]);
    expect(m.every(Number.isFinite)).toBe(true);
  }
});
test.each([true, false])(
  'monochrome has equal channels and terminal has green highlights, plate=%s',
  (plate) => {
    const mono = inkMatrix('mono', plate),
      green = inkMatrix('terminal', plate);
    expect(mono.slice(0, 5)).toEqual(mono.slice(5, 10));
    expect(mono.slice(0, 5)).toEqual(mono.slice(10, 15));
    for (let i = 0; i < 3; i++) {
      expect(green[i + 5]).toBeGreaterThan(green[i]);
      expect(green[i + 5]).toBeGreaterThan(green[i + 10]);
    }
  },
);
