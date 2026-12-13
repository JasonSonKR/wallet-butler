// public/favicon.svg 의 하트·색을 기준으로 capacitor-assets 입력 PNG 를 만든다(임시 아이콘).
// 사용: node scripts/make-store-assets.mjs && npx capacitor-assets generate --ios --android --iconBackgroundColor '#F43F5E' --splashBackgroundColor '#FFF8F7'
import sharp from 'sharp';

const BRAND = '#F43F5E';
const BG = '#FFF8F7';
const HEART =
  'M32 50c-1.1 0-2.2-.4-3-1.2L14.6 34.7A11.6 11.6 0 0 1 32 18.6a11.6 11.6 0 0 1 17.4 16.1L35 48.8c-.8.8-1.9 1.2-3 1.2Z';

// 64x64 좌표계의 하트를 size 캔버스 중앙에 scale 배로 놓는다(하트 무게중심 ≈ (32,34)).
const heart = (size, scale, fill) => {
  const k = (size / 64) * scale;
  return `<path transform="translate(${size / 2 - 32 * k} ${size / 2 - 34 * k}) scale(${k})" d="${HEART}" fill="${fill}"/>`;
};
const svg = (size, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`);
const rect = (size, fill, rx = 0) => `<rect width="${size}" height="${size}" rx="${rx}" fill="${fill}"/>`;

// iOS 1024: 알파 없음(flatten), 모서리는 OS 가 깎는다.
await sharp(svg(1024, rect(1024, BRAND) + heart(1024, 1.0, '#FFFFFF')))
  .flatten({ background: BRAND }).removeAlpha().png().toFile('assets/icon-only.png');
// Android adaptive: 전경은 capacitor-assets 가 안전 영역(16.7% inset)을 따로 주므로 iOS 아이콘과 같은 크기로 둔다.
await sharp(svg(1024, heart(1024, 1.0, '#FFFFFF'))).png().toFile('assets/icon-foreground.png');
await sharp(svg(1024, rect(1024, BRAND))).png().toFile('assets/icon-background.png');
// 스플래시 2732: 앱 배경색 + 둥근 아이콘.
const icon = 640;
const k = icon / 64;
await sharp(svg(2732,
  rect(2732, BG) +
  `<g transform="translate(${(2732 - icon) / 2} ${(2732 - icon) / 2}) scale(${k})">${rect(64, BRAND, 18)}${heart(64, 1.0, '#FFFFFF')}</g>`))
  .flatten({ background: BG }).removeAlpha().png().toFile('assets/splash.png');
