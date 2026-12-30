#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');
const adsTxtPath = path.join(rootDir, 'public', 'ads.txt');
const robotsTxtPath = path.join(rootDir, 'public', 'robots.txt');

const args = process.argv.slice(2);

function printUsage() {
  console.log(`사용법:
  npm run set-adsense -- <ca-pub-XXXXXXXXXXXXXXXX> [사이트URL] [문의이메일]
  npm run set-adsense -- --reset

예시:
  npm run set-adsense -- ca-pub-1234567890123456 https://moneytools.pages.dev myname@gmail.com
`);
}

if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  printUsage();
  process.exit(0);
}

if (args[0] === '--reset') {
  if (fs.existsSync(envPath)) {
    fs.unlinkSync(envPath);
  }
  fs.writeFileSync(
    adsTxtPath,
    `# Google AdSense ads.txt
# 애드센스 승인 후 아래 명령어를 실행하면 자동으로 채워집니다:
# npm run set-adsense -- ca-pub-XXXXXXXXXXXXXXXX https://your-domain.pages.dev your@email.com
`,
    'utf8'
  );
  fs.writeFileSync(
    robotsTxtPath,
    `User-agent: *
Allow: /

Sitemap: https://moneytools.pages.dev/sitemap.xml
`,
    'utf8'
  );
  console.log('✅ 수익화 설정(.env, public/ads.txt, public/robots.txt)을 초기 상태로 되돌렸습니다.');
  process.exit(0);
}

const rawClientId = args[0].trim();
const siteUrl = (args[1] || 'https://moneytools.pages.dev').trim().replace(/\/$/, '');
const contactEmail = (args[2] || 'contact@example.com').trim();

if (!/^ca-pub-\d{10,20}$/.test(rawClientId)) {
  console.error('❌ 올바른 Google AdSense 게시자 ID 형식이 아닙니다. 예: ca-pub-1234567890123456');
  process.exit(1);
}

const pubId = rawClientId.replace(/^ca-/, '');

const envContent = `# MoneyTools 운영 및 수익화 환경변수 (자동 생성됨)
PUBLIC_SITE_URL=${siteUrl}
PUBLIC_CONTACT_EMAIL=${contactEmail}
PUBLIC_ADSENSE_CLIENT_ID=${rawClientId}
# 개별 광고 단위 슬롯 ID를 발급받은 경우 아래에 입력하세요 (비워두면 자동 반응형으로 동작)
PUBLIC_ADSENSE_SLOT_TOP=
PUBLIC_ADSENSE_SLOT_RESULT=
PUBLIC_ADSENSE_SLOT_CONTENT=
`;

const adsTxtContent = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0
`;

const robotsTxtContent = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;

fs.writeFileSync(envPath, envContent, 'utf8');
fs.writeFileSync(adsTxtPath, adsTxtContent, 'utf8');
fs.writeFileSync(robotsTxtPath, robotsTxtContent, 'utf8');

console.log('✅ 수익화 설정이 완료되었습니다!');
console.log(`   - .env 작성 완료 (${rawClientId})`);
console.log(`   - public/ads.txt 작성 완료: google.com, ${pubId}, DIRECT, f08c47fec0942fa0`);
console.log(`   - public/robots.txt 사이트맵 갱신: ${siteUrl}/sitemap.xml`);
console.log('👉 이제 `npm run build`를 실행해 배포용 dist/ 폴더를 다시 생성하세요.');
