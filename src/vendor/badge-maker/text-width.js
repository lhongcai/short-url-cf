// badge-maker 原本依赖 anafanafo 测量 Verdana 字宽，但字宽表约 900KB。
// 这里保留 11px Verdana 的 ASCII 精确宽度，中文/日文/韩文/emoji 按双宽估算，
// 在不引入大体积字宽表的情况下解决中文、大小写、emoji 和特殊字符导致的溢出问题。

const ASCII_WIDTHS = [
  3.87, 4.33, 5.05, 9, 6.99, 11.84, 7.99, 2.95, 5, 5, 6.99, 9, 4, 5, 4, 5,
  6.99, 6.99, 6.99, 6.99, 6.99, 6.99, 6.99, 6.99, 6.99, 6.99, 5, 5, 9, 9, 9, 6,
  11, 7.52, 7.54, 7.68, 8.48, 6.96, 6.32, 8.53, 8.27, 4.63, 5, 7.62, 6.12, 9.27,
  8.23, 8.66, 6.63, 8.66, 7.65, 7.52, 6.78, 8.05, 7.52, 10.88, 7.54, 6.77, 7.54,
  5, 5, 5, 9, 6.99, 6.99, 6.61, 6.85, 5.73, 6.85, 6.55, 3.87, 6.85, 6.96, 3.02,
  3.79, 6.51, 3.02, 10.7, 6.96, 6.68, 6.85, 6.85, 4.69, 5.73, 4.33, 6.96, 6.51, 9,
  6.51, 6.51, 5.78, 6.98, 5, 6.98, 9,
];

const FALLBACK_WIDTH = 10.7; // 与 anafanafo 对未知字符的 em 宽度保持一致
const WIDE_WIDTH = 11; // CJK 与 emoji 的近似宽度

const segmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', { granularity: 'grapheme' })
  : null;
const emojiPattern = /\p{Extended_Pictographic}/u;
const markPattern = /^\p{Mark}+$/u;

/** 东亚宽字符与 emoji 的大致范围，覆盖常见中日韩文字和表情 */
function isWideCodePoint(cp) {
  return cp >= 0x1100 && (
    cp <= 0x115F
    || cp === 0x2329
    || cp === 0x232A
    || (cp >= 0x2E80 && cp <= 0xA4CF && cp !== 0x303F)
    || (cp >= 0xAC00 && cp <= 0xD7A3)
    || (cp >= 0xF900 && cp <= 0xFAFF)
    || (cp >= 0xFE10 && cp <= 0xFE19)
    || (cp >= 0xFE30 && cp <= 0xFE6F)
    || (cp >= 0xFF00 && cp <= 0xFF60)
    || (cp >= 0xFFE0 && cp <= 0xFFE6)
    || (cp >= 0x1F000 && cp <= 0x1FAFF)
    || (cp >= 0x20000 && cp <= 0x3FFFD)
  );
}

function isZeroWidthCodePoint(cp) {
  if (cp <= 0x1F || cp === 0x7F) return true;
  if (cp >= 0x200B && cp <= 0x200F) return true;
  if (cp >= 0x202A && cp <= 0x202E) return true;
  if (cp === 0x2060 || cp === 0x200D) return true;
  if (cp === 0xFE0E || cp === 0xFE0F) return true;
  if (cp >= 0x1F3FB && cp <= 0x1F3FF) return true; // 肤色修饰符属于前一个 emoji
  return markPattern.test(String.fromCodePoint(cp));
}

function widthOfCodePoint(cp) {
  if (cp >= 32 && cp <= 126) return ASCII_WIDTHS[cp - 32];
  if (isZeroWidthCodePoint(cp)) return 0;
  if (isWideCodePoint(cp)) return WIDE_WIDTH;
  return FALLBACK_WIDTH;
}

function splitGraphemes(text) {
  if (segmenter) {
    try {
      return Array.from(segmenter.segment(text), (item) => item.segment);
    } catch {
      // 某些运行时没有完整 ICU 时退回按码点拆分
    }
  }
  return Array.from(text);
}

/**
 * 返回文本在 11px Verdana 下的近似像素宽度。
 * badge-maker 只按 width 布局，不依赖具体字体文件。
 */
export default function textWidth(text) {
  const value = String(text ?? '');
  if (!value) return 0;
  let width = 0;
  for (const grapheme of splitGraphemes(value)) {
    if (emojiPattern.test(grapheme)) {
      width += WIDE_WIDTH;
      continue;
    }
    const codePoints = Array.from(grapheme, (char) => char.codePointAt(0));
    if (codePoints.some(isWideCodePoint)) {
      width += WIDE_WIDTH;
      continue;
    }
    for (const cp of codePoints) width += widthOfCodePoint(cp);
  }
  return width;
}
