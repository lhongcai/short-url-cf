#!/usr/bin/env python3
"""生成站点图标与 OG 分享图，并写入 src/generated-assets.js。

图标是动态生成后随 Worker 一起打包的，部署时不需要用户准备任何图片。
修改图标设计后才需要重新运行本脚本：
    python3 scripts/generate-icons.py
依赖 Pillow；生成结果已经提交，普通部署无需安装 Pillow。
"""
import base64
import io
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_JS = os.path.join(ROOT, 'src', 'generated-assets.js')
FONT_BOLD = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
FONT_REGULAR = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FONT_INDEX_SC = 2

DARK = (11, 16, 32, 255)
AMBER = (251, 191, 36)
ORANGE = (249, 115, 22)
SITE_NAME = os.environ.get('ICON_SITE_NAME', '简短分享').strip() or '简短分享'


def gradient(size, c1=AMBER, c2=ORANGE):
    small = Image.new('RGB', (64, 64))
    pixels = small.load()
    for y in range(64):
        for x in range(64):
            t = (x + y) / 126.0
            pixels[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
    return small.resize((size, size), Image.BICUBIC)


def rounded_mask(size, radius):
    mask = Image.new('L', (size, size), 0)
    draw = ImageDraw.Draw(mask)
    r = max(1, int(radius))
    draw.rectangle([r, 0, size - r - 1, size - 1], fill=255)
    draw.rectangle([0, r, size - 1, size - r - 1], fill=255)
    draw.ellipse([0, 0, 2 * r, 2 * r], fill=255)
    draw.ellipse([size - 2 * r - 1, 0, size - 1, 2 * r], fill=255)
    draw.ellipse([0, size - 2 * r - 1, 2 * r, size - 1], fill=255)
    draw.ellipse([size - 2 * r - 1, size - 2 * r - 1, size - 1, size - 1], fill=255)
    return mask


def link_icon(size, rounded=True):
    """深色圆角底 + 橙色双环，和原项目的链环图标保持同一含义。"""
    scale = max(4, 2048 // max(size, 1)) if size < 512 else 4
    render = size * scale
    image = Image.new('RGBA', (render, render), (0, 0, 0, 0))
    background = Image.new('RGBA', (render, render), DARK)
    if rounded:
        image.paste(background, (0, 0), rounded_mask(render, render * 0.225))
    else:
        image.paste(background, (0, 0))

    ring = Image.new('L', (render, render), 0)
    ring_draw = ImageDraw.Draw(ring)
    radius = render * 0.155
    width = max(1, int(render * 0.078))
    offset = render * 0.115
    for cx, cy in ((render / 2 - offset, render / 2 + offset), (render / 2 + offset, render / 2 - offset)):
        box = [cx - radius, cy - radius, cx + radius, cy + radius]
        ring_draw.ellipse(box, outline=255, width=width)
    image.paste(gradient(render).convert('RGBA'), (0, 0), ring)
    return image.resize((size, size), Image.LANCZOS)


def png_base64(image):
    buffer = io.BytesIO()
    image.save(buffer, format='PNG', optimize=True)
    return base64.b64encode(buffer.getvalue()).decode('ascii')


def ico_base64(image):
    buffer = io.BytesIO()
    image.save(buffer, format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])
    return base64.b64encode(buffer.getvalue()).decode('ascii')


def font(path, size):
    return ImageFont.truetype(path, size, index=FONT_INDEX_SC)


def fit_font(draw, text, path, max_size, min_size, max_width):
    for size in range(max_size, min_size - 1, -2):
        candidate = font(path, size)
        width, _ = draw.textsize(text, font=candidate)
        if width <= max_width:
            return candidate
    return font(path, min_size)


def build_og():
    width, height = 1200, 630
    base = Image.new('RGB', (width, height))
    small = Image.new('RGB', (64, 64))
    pixels = small.load()
    for y in range(64):
        for x in range(64):
            t = (x + y) / 126.0
            pixels[x, y] = (
                int(7 + (26 - 7) * t),
                int(11 + (16 - 11) * t),
                int(24 + (52 - 24) * t),
            )
    base.paste(small.resize((width, height), Image.BICUBIC), (0, 0))

    glows = Image.new('RGBA', (300, 158), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glows)
    glow_draw.ellipse([-40, -60, 130, 110], fill=(245, 158, 11, 95))
    glow_draw.ellipse([190, -20, 360, 150], fill=(124, 58, 237, 120))
    glow_draw.ellipse([80, 110, 260, 250], fill=(6, 182, 212, 70))
    glows = glows.filter(ImageFilter.GaussianBlur(24)).resize((width, height), Image.BICUBIC)
    base = Image.alpha_composite(base.convert('RGBA'), glows).convert('RGB')

    grid = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    grid_draw = ImageDraw.Draw(grid)
    for x in range(0, width, 64):
        grid_draw.line([(x, 0), (x, height)], fill=(255, 255, 255, 12))
    for y in range(0, height, 64):
        grid_draw.line([(0, y), (width, y)], fill=(255, 255, 255, 12))
    base = Image.alpha_composite(base.convert('RGBA'), grid).convert('RGB')

    draw = ImageDraw.Draw(base)

    # 右侧装饰环，呼应图标
    rings = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    ring_draw = ImageDraw.Draw(rings)
    ring_draw.ellipse([810, 40, 1180, 410], outline=(251, 191, 36, 34), width=2)
    ring_draw.ellipse([900, 210, 1100, 410], outline=(249, 115, 22, 26), width=2)
    base = Image.alpha_composite(base.convert('RGBA'), rings).convert('RGB')
    draw = ImageDraw.Draw(base)

    icon = link_icon(120, rounded=True)
    base.paste(icon, (96, 92), icon)

    title_font = fit_font(draw, SITE_NAME, FONT_BOLD, 64, 38, 640)
    draw.text((248, 104), SITE_NAME, font=title_font, fill=(248, 250, 252))
    draw.text((250, 190), '短链接与内容分享服务', font=font(FONT_REGULAR, 26), fill=(203, 213, 225))

    draw.line([(96, 269), (1104, 269)], fill=(148, 163, 184, 80), width=1)
    draw.text((96, 318), '长网址缩短，文本与页面分享', font=font(FONT_BOLD, 44), fill=(255, 255, 255))
    draw.text((96, 398), '密码保护 · 有效期 · 阅后即焚 · 访问统计', font=font(FONT_REGULAR, 25), fill=(148, 163, 184))

    draw.rectangle([96, 472, 204, 478], fill=ORANGE)
    draw.text((96, 512), 'Cloudflare Worker + D1', font=font(FONT_REGULAR, 23), fill=(148, 163, 184))

    badge = '快捷、安全、可自部署'
    badge_font = font(FONT_REGULAR, 23)
    badge_width, _ = draw.textsize(badge, font=badge_font)
    draw.text((1104 - badge_width, 512), badge, font=badge_font, fill=(203, 213, 225))

    buffer = io.BytesIO()
    base.save(buffer, format='JPEG', quality=90, optimize=True, progressive=True)
    return base, base64.b64encode(buffer.getvalue()).decode('ascii')


def emit(assets):
    lines = [
        '// 本文件由 scripts/generate-icons.py 自动生成，请勿手工修改。',
        '// 图标与分享图已随代码提交，部署时不需要用户准备图片。',
        '',
    ]
    for name, value in assets.items():
        lines.append('export const %s = [' % name)
        for index in range(0, len(value), 120):
            lines.append("  '%s'," % value[index:index + 120])
        lines.append("].join('');")
        lines.append('')
    with open(OUT_JS, 'w', encoding='utf-8') as handle:
        handle.write('\n'.join(lines).rstrip() + '\n')


def main():
    if not os.path.exists(FONT_BOLD) or not os.path.exists(FONT_REGULAR):
        sys.exit('缺少 Noto Sans CJK 字体，请先安装 fonts-noto-cjk。')
    os.makedirs(os.path.dirname(OUT_JS), exist_ok=True)

    assets = {
        'FAVICON_ICO_B64': ico_base64(link_icon(256, rounded=True)),
        'FAVICON_16_PNG_B64': png_base64(link_icon(16, rounded=True)),
        'FAVICON_32_PNG_B64': png_base64(link_icon(32, rounded=True)),
        'ICON_192_PNG_B64': png_base64(link_icon(192, rounded=False)),
        'ICON_512_PNG_B64': png_base64(link_icon(512, rounded=False)),
        'APPLE_TOUCH_180_PNG_B64': png_base64(link_icon(180, rounded=False)),
        'MSTILE_150_PNG_B64': png_base64(link_icon(150, rounded=False)),
    }
    og_image, og_base64 = build_og()
    assets['OG_JPG_B64'] = og_base64
    emit(assets)
    og_image.save('/tmp/short-url-og-preview.jpg', quality=90)
    print('已生成 %s' % OUT_JS)
    for name, value in assets.items():
        print('  %-24s %6d 字节 base64' % (name, len(value)))


if __name__ == '__main__':
    main()
