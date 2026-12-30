# 머니툴즈 (MoneyTools) 출시 · 검색등록 · 수익화 10분 가이드

이 프로젝트는 **서버 유지비 0원**으로 평생 운영할 수 있는 정적 웹 서비스(Astro SSG)로 완성되어 있습니다.
개발과 테스트는 모두 끝나 있으며, 아래 **4단계(총 10분 소요)**만 직접 진행하시면 실제 인터넷에 공개하고 광고·제휴 수익을 받으실 수 있습니다.

---

## 1단계. 내 컴퓨터에서 바로 미리보기 (1분)

터미널에서 아래 명령어를 실행하면 완성된 사이트를 브라우저에서 확인하실 수 있습니다.

```bash
npm run preview
```

* 브라우저에서 표시되는 주소(기본 `http://localhost:4321`)를 엽니다.
* **광고·제휴 배너 위치 미리보기**: 주소 뒤에 `?previewAds=1`을 붙이거나(예: `http://localhost:4321/salary?previewAds=1`) 페이지 맨 아래 푸터의 **`광고 슬롯 미리보기: OFF`** 버튼을 눌러보세요.
  * *(참고: 실제 방문자와 구글 애드센스 심사 봇에게는 빈 광고 박스가 보이지 않도록 설계되어 심사 탈락을 방지합니다.)*

---

## 2단계. 서버비 0원 무료 배포하기 (3분)

아래 두 곳 중 편한 곳에 가입(GitHub 로그인 가능)해서 배포하세요. 두 서비스 모두 무료 SSL(HTTPS)과 정적 사이트 무료 호스팅을 제공합니다.

### 방법 A: Cloudflare Pages (대역폭 무제한 무료 · 추천)
1. [GitHub](https://github.com)에 새 저장소(Repository)를 만들고 이 폴더를 푸시합니다:
   ```bash
   git remote add origin https://github.com/본인아이디/moneytools.git
   git push -u origin main
   ```
2. [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** 클릭.
3. 방금 올린 `moneytools` 저장소 선택 후 빌드 설정 입력:
   * **Build command**: `npm run build`
   * **Build output directory**: `dist`
4. **Save and Deploy** 클릭 → 1분 뒤 `https://moneytools.pages.dev` 같은 무료 주소가 즉시 열립니다!

### 방법 B: Vercel (가장 간편한 배포)
1. [Vercel](https://vercel.com) 로그인 → **Add New Project** → GitHub 저장소 연결.
2. 프레임워크가 **Astro**로 자동 인식됩니다. 그대로 **Deploy** 클릭하면 끝!

---

## 3단계. 구글 · 네이버 검색엔진 등록 (트래픽 유입의 핵심, 3분)

사이트가 검색 결과에 노출되어야 방문자가 모입니다. 배포된 주소(예: `https://내사이트.pages.dev`)를 아래 두 곳에 등록하세요.

1. **구글 서치 콘솔 (Google Search Console)**
   * 사이트 속성 추가 → HTML 메타태그 또는 DNS 소유권 인증
   * 왼쪽 메뉴 **Sitemaps** 클릭 → `sitemap.xml` 입력 후 제출
2. **네이버 서치어드바이저 (Naver Search Advisor)**
   * 웹마스터 도구 → 사이트 등록 및 소유권 확인
   * **요청 → 사이트맵 제출**에 `https://내사이트.pages.dev/sitemap.xml` 입력
   * **요청 → 웹 페이지 수집**에 `/`, `/salary`, `/minimum-wage`, `/freelancer-tax`, `/severance`, `/finance` 6개 주소 등록

---

## 4단계. Google AdSense & 제휴 마케팅 수익화 연결 (3분)

### A. Google AdSense 신청 및 활성화
1. 배포 전/후에 본인 연락용 이메일을 `src/config/site.ts`의 `contactEmail` 또는 환경변수 `PUBLIC_CONTACT_EMAIL`에 넣어두면 심사 신뢰도가 높아집니다.
2. [Google AdSense](https://www.google.com/adsense)에 본인 명의 계정과 정산 은행 계좌를 등록하고, 배포한 사이트 주소를 심사 신청합니다.
3. 발급받은 게시자 ID(`ca-pub-XXXXXXXXXXXXXXXX`)를 아래 **한 줄 명령어**로 적용합니다:
   ```bash
   npm run set-adsense -- ca-pub-1234567890123456 https://내사이트.pages.dev 내이메일@gmail.com
   npm run build
   ```
   * 이 명령어 하나로 `.env`, `public/ads.txt`, `public/robots.txt`가 자동 갱신됩니다!
   * Cloudflare Pages / Vercel 환경변수(Environment Variables)에도 `PUBLIC_ADSENSE_CLIENT_ID`, `PUBLIC_SITE_URL`, `PUBLIC_CONTACT_EMAIL`을 동일하게 입력하고 재배포하면 모든 페이지에 반응형 애드센스 광고가 자동 활성화됩니다.

### B. 추가 수익: 제휴 마케팅 (쿠팡 파트너스 · 세무/금융 제휴)
* `src/config/site.ts` 파일의 `affiliateOffers` 항목에서 `url`에 본인 제휴 링크를 넣고 `enabled: true`로 바꾸면 연봉·프리랜서·금융 계산 결과 바로 아래에 깔끔한 추천 카드가 자동 노출됩니다.

---

## 유지보수 명령어 요약
* `npm test` — 5대 계산기 수학·법정 요율 단위 테스트 실행
* `npm run build` — 배포용 정적 HTML (`dist/`) 빌드
* `npm run preview` — 빌드된 결과물 로컬 미리보기
* `npm run set-adsense -- --reset` — 수익화 설정 초기화
