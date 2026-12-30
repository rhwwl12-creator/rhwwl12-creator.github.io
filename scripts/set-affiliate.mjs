#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteConfigPath = path.resolve(__dirname, '..', 'src', 'config', 'site.ts');
const VALID_CATEGORIES = ['salary', 'freelancer', 'finance', 'welfare', 'real-estate'];

const args = process.argv.slice(2);

function printUsage() {
  console.log(`머니툴즈 제휴 배너 설정 CLI

사용법:
  1) 현재 제휴 슬롯 상태 보기:
     npm run set-affiliate -- --list

  2) 제휴 배너 활성화:
     npm run set-affiliate -- <카테고리> "<배너 제목>" "<버튼 문구>" "<https://제휴링크>" "[설명 문구]"
     * 카테고리: ${VALID_CATEGORIES.join(' | ')}

  3) 제휴 배너 비활성화:
     npm run set-affiliate -- --disable <카테고리>

예시:
  npm run set-affiliate -- real-estate "이사 견적 1분 무료 비교" "무료 견적 보기" "https://example-partner.kr/move" "포장이사·원룸이사 비용을 한 번에 비교해 보세요."
`);
}

function escapeSingleQuoted(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
}

function findOfferBlock(content, category) {
  const regex = new RegExp(
    `(\\{[^{}]*category:\\s*'${category}'[^{}]*\\})`,
    'm'
  );
  const match = regex.exec(content);
  return match ? match[1] : null;
}

function listOffers(content) {
  console.log('=== 머니툴즈 제휴 배너 현황 (src/config/site.ts) ===');
  for (const cat of VALID_CATEGORIES) {
    const block = findOfferBlock(content, cat);
    if (!block) continue;
    const enabled = /enabled:\s*true/.test(block);
    const title = /title:\s*'([^']*)'/.exec(block)?.[1] ?? '';
    const url = /url:\s*'([^']*)'/.exec(block)?.[1] ?? '';
    console.log(`- [${cat}] ${enabled ? 'ON ' : 'OFF'} | ${title} | ${url}`);
  }
}

if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  printUsage();
  process.exit(0);
}

const content = fs.readFileSync(siteConfigPath, 'utf8');

if (args[0] === '--list') {
  listOffers(content);
  process.exit(0);
}

if (args[0] === '--disable') {
  const category = args[1];
  if (!VALID_CATEGORIES.includes(category)) {
    console.error(`❌ 올바른 카테고리가 아닙니다: ${category} (가능: ${VALID_CATEGORIES.join(', ')})`);
    process.exit(1);
  }
  const block = findOfferBlock(content, category);
  if (!block) {
    console.error(`❌ '${category}' 제휴 블록을 찾지 못했습니다.`);
    process.exit(1);
  }
  const updatedBlock = block
    .replace(/enabled:\s*(true|false)/, 'enabled: false')
    .replace(/url:\s*'[^']*'/, "url: '#'");
  fs.writeFileSync(siteConfigPath, content.replace(block, updatedBlock), 'utf8');
  console.log(`✅ [${category}] 제휴 배너를 비활성화했습니다.`);
  process.exit(0);
}

const [category, title, ctaLabel, url, description] = args;

if (!VALID_CATEGORIES.includes(category)) {
  console.error(`❌ 올바른 카테고리가 아닙니다: ${category} (가능: ${VALID_CATEGORIES.join(', ')})`);
  process.exit(1);
}
if (!title || !ctaLabel || !url) {
  console.error('❌ 제목, 버튼 문구, 제휴 URL을 모두 입력해 주세요.');
  printUsage();
  process.exit(1);
}
if (!/^https:\/\/.+/.test(url)) {
  console.error('❌ 제휴 링크는 반드시 https:// 로 시작하는 유효한 URL이어야 합니다.');
  process.exit(1);
}

const block = findOfferBlock(content, category);
if (!block) {
  console.error(`❌ '${category}' 제휴 블록을 찾지 못했습니다.`);
  process.exit(1);
}

let updatedBlock = block
  .replace(/enabled:\s*(true|false)/, 'enabled: true')
  .replace(/badge:\s*'[^']*'/, "badge: '추천 파트너'")
  .replace(/title:\s*'[^']*'/, `title: '${escapeSingleQuoted(title)}'`)
  .replace(/ctaLabel:\s*'[^']*'/, `ctaLabel: '${escapeSingleQuoted(ctaLabel)}'`)
  .replace(/url:\s*'[^']*'/, `url: '${escapeSingleQuoted(url)}'`);

if (description) {
  updatedBlock = updatedBlock.replace(
    /description:\s*\n?\s*'[^']*'/,
    `description: '${escapeSingleQuoted(description)}'`
  );
}

fs.writeFileSync(siteConfigPath, content.replace(block, updatedBlock), 'utf8');
console.log(`✅ [${category}] 제휴 배너가 활성화되었습니다!`);
console.log(`   제목: ${title}`);
console.log(`   링크: ${url}`);
console.log('👉 배포하려면 아래 명령어를 실행하세요:');
console.log('   git add src/config/site.ts && git commit -m "chore: enable affiliate offer" && git push');
