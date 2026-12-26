// One on/off pixel per cell. The paper and the light change together.
export const inks: Record<string, [string, string]> = {
  day: ['#192913', '#bacd81'],
  night: ['#08140f', '#a6dcb1'],
  mocha: ['#151423', '#cba6f7'],
  darcula: ['#18191d', '#ffb15e'],
  mono: ['#000000', '#ffffff'],
  terminal: ['#000000', '#62ff75'],
};

export function isMonochrome(theme: string) {
  return theme === 'mono' || theme === 'terminal';
}

// Map the two ink levels of the source plates to the current palette.
// Keep the full luminance range on covers so printed type stays readable.
export function inkMatrix(theme: string, plate = true) {
  const [shadow, light] = inks[theme] ?? inks.mono;
  const matrix: number[] = [];
  for (const start of [1, 3, 5]) {
    const a = parseInt(shadow.slice(start, start + 2), 16) / 255;
    const b = parseInt(light.slice(start, start + 2), 16) / 255;
    const gain = (b - a) * (plate ? 1.23 : 1);
    matrix.push(0.2126 * gain, 0.7152 * gain, 0.0722 * gain, 0, a - (plate ? 0.103 * gain : 0));
  }
  return [...matrix, 0, 0, 0, 1, 0];
}
