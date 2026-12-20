/* 生成 PWA 图标（纯 Node，无第三方依赖）：node tools/gen-icons.js */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const OUT = path.join(__dirname, "..", "icons");

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const ax = Math.max(dx, 0), ay = Math.max(dy, 0);
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(ax, ay) - r;
}
function sdBox(px, py, cx, cy, hw, hh) {
  const dx = Math.abs(px - cx) - hw, dy = Math.abs(py - cy) - hh;
  return Math.max(dx, dy);
}
const cov = (d) => clamp(0.5 - d, 0, 1);

const C1 = [76, 111, 255];   // #4C6FFF
const C2 = [139, 108, 255];  // #8B6CFF
const C3 = [160, 110, 255];

function grad(t) {
  t = clamp(t, 0, 1);
  if (t < 0.55) {
    const k = t / 0.55;
    return [C1[0] + (C2[0] - C1[0]) * k, C1[1] + (C2[1] - C1[1]) * k, C1[2] + (C2[2] - C1[2]) * k];
  }
  const k = (t - 0.55) / 0.45;
  return [C2[0] + (C3[0] - C2[0]) * k, C2[1] + (C3[1] - C2[1]) * k, C2[2] + (C3[2] - C2[2]) * k];
}

function render(S) {
  const buf = Buffer.alloc(S * S * 4);
  const cx = S / 2, cy = S / 2;
  const card = { cx: cx, cy: cy, hw: S * 0.305, hh: S * 0.2, r: S * 0.085 };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const px = x + 0.5, py = y + 0.5;
      // 背景渐变（左上 → 右下），叠加一点左上高光
      const t = (px / S) * 0.55 + (py / S) * 0.45;
      let col = grad(t);
      const hl = clamp(1 - Math.hypot(px, py) / (S * 0.75), 0, 1);
      col = col.map((v) => v + (255 - v) * hl * 0.16);

      const cardCov = cov(sdRoundRect(px, py, card.cx, card.cy, card.hw, card.hh, card.r));
      // 卡片白底
      const white = [248, 249, 255];
      // 卡片上的"磁条/装饰带"
      const stripeCov = cov(sdBox(px, py, card.cx, card.cy - card.hh * 0.12, card.hw, card.hh * 0.24));
      // 左下小圆角条
      const pillCov = cov(sdRoundRect(px, py, card.cx - card.hw * 0.42, card.cy + card.hh * 0.46, card.hw * 0.3, card.hh * 0.09, card.hh * 0.09));

      // 把卡片区域合成到背景
      const cardColor = [248, 249, 255];
      // 白卡上的条纹用背景渐变
      const mixStripe = stripeCov * cardCov;
      const cardR = cardColor[0] * (1 - mixStripe) + col[0] * mixStripe;
      const cardG = cardColor[1] * (1 - mixStripe) + col[1] * mixStripe;
      const cardB = cardColor[2] * (1 - mixStripe) + col[2] * mixStripe;

      let r = col[0] * (1 - cardCov) + cardR * cardCov;
      let g = col[1] * (1 - cardCov) + cardG * cardCov;
      let b = col[2] * (1 - cardCov) + cardB * cardCov;

      const p = pillCov * cardCov;
      r = r * (1 - p) + col[0] * p;
      g = g * (1 - p) + col[1] * p;
      b = b * (1 - p) + col[2] * p;

      const i = (y * S + x) * 4;
      buf[i] = clamp(Math.round(r), 0, 255);
      buf[i + 1] = clamp(Math.round(g), 0, 255);
      buf[i + 2] = clamp(Math.round(b), 0, 255);
      buf[i + 3] = 255;
    }
  }
  return buf;
}

[192, 512].forEach((size) => {
  const png = encodePNG(size, size, render(size));
  fs.writeFileSync(path.join(OUT, "icon-" + size + ".png"), png);
  console.log("written icon-" + size + ".png", png.length, "bytes");
});
