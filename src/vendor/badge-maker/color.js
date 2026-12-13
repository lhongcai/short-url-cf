// badge-maker 的颜色处理精简版：徽章只使用命名色和十六进制色，
// 因此不引入 css-color-converter 及 color-name 数据，保持 Worker 包体轻量。

export const namedColors = {
  brightgreen: '#4b0',
  green: '#67ac09',
  yellow: '#d8b800',
  yellowgreen: '#95991a',
  orange: '#ea7233',
  red: '#dd4343',
  blue: '#007ec6',
  grey: '#555',
  lightgrey: '#939393',
};

const aliases = {
  gray: 'grey',
  lightgray: 'lightgrey',
  critical: 'red',
  important: 'orange',
  success: 'brightgreen',
  informational: 'blue',
  inactive: 'lightgrey',
};

const resolvedAliases = {};
Object.entries(aliases).forEach(([alias, original]) => {
  resolvedAliases[alias] = namedColors[original];
});

const hex3 = /^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i;
const hex6 = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

export function isHexColor(s = '') {
  return hex3.test(s) || hex6.test(s);
}

function parseHex(color) {
  if (!color) return null;
  const short = String(color).match(hex3);
  if (short) {
    return [
      Number.parseInt(short[1] + short[1], 16),
      Number.parseInt(short[2] + short[2], 16),
      Number.parseInt(short[3] + short[3], 16),
    ];
  }
  const full = String(color).match(hex6);
  if (full) {
    return [
      Number.parseInt(full[1], 16),
      Number.parseInt(full[2], 16),
      Number.parseInt(full[3], 16),
    ];
  }
  return null;
}

export function normalizeColor(color) {
  if (color === undefined) return undefined;
  const value = String(color).trim();
  if (value in namedColors) return value;
  if (value in aliases) return aliases[value];
  if (isHexColor(value)) return `#${value.replace(/^#/, '').toLowerCase()}`;
  return undefined;
}

export function toSvgColor(color) {
  const normalized = normalizeColor(color);
  if (normalized in namedColors) return namedColors[normalized];
  if (normalized in resolvedAliases) return resolvedAliases[normalized];
  return normalized;
}

export function brightness(color) {
  const rgb = parseHex(color);
  if (!rgb) return 0;
  return +((rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 255000).toFixed(2);
}
