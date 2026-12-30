# 머니툴즈 (MoneyTools) 운영 · 검색등록 · 수익화 가이드

이 프로젝트는 **`rhwwl12-creator` GitHub 계정의 GitHub Pages로 서버비 0원 무료 배포**가 완료되어 있으며, `main` 브랜치에 푸시할 때마다 GitHub Actions가 자동으로 테스트·빌드·재배포합니다.

* **라이브 웹사이트 주소**: `https://rhwwl12-creator.github.io`
* **GitHub 저장소**: `https://github.com/rhwwl12-creator/rhwwl12-creator.github.io`
* **사이트맵 주소**: `https://rhwwl12-creator.github.io/sitemap.xml`
* **광고 슬롯 미리보기**: `https://rhwwl12-creator.github.io/salary?previewAds=1` (또는 하단 푸터의 「광고 슬롯 미리보기」 버튼 클릭)

---

## 1단계. 구글 · 네이버 검색엔진 등록 (트래픽 유입의 핵심, 3분)

검색 결과에 노출되어야 방문자가 모입니다. 아래 두 곳에 본인 구글/네이버 계정으로 로그인해 사이트를 등록하세요.

1. **구글 서치 콘솔 (Google Search Console)**
   * 속성 추가 → **URL 접두어**에 `https://rhwwl12-creator.github.io` 입력
   * 소유권 확인(HTML 메타태그 또는 HTML 파일 업로드 후 `git push`)
   * 왼쪽 메뉴 **Sitemaps** → `sitemap.xml` 입력 후 제출
2. **네이버 서치어드바이저 (Naver Search Advisor)**
   * 웹마스터 도구 → `https://rhwwl12-creator.github.io` 등록 및 소유권 확인
   * **요청 → 사이트맵 제출**: `https://rhwwl12-creator.github.io/sitemap.xml`
   * **요청 → 웹 페이지 수집**: 아래 6개 핵심 페이지를 차례로 수집 요청
     * `https://rhwwl12-creator.github.io/`
     * `https://rhwwl12-creator.github.io/salary`
     * `https://rhwwl12-creator.github.io/minimum-wage`
     * `https://rhwwl12-creator.github.io/freelancer-tax`
     * `https://rhwwl12-creator.github.io/severance`
     * `https://rhwwl12-creator.github.io/finance`

---

## 2단계. Google AdSense 수익화 연결 (본인 명의 가입 & 정산 계좌 등록)

1. [Google AdSense](https://www.google.com/adsense)에 본인 명의 계정과 수익 입금용 은행 계좌를 등록하고 사이트를 신청합니다.
   * *(팁: Google AdSense 정책상 `*.github.io` 기본 주소보다 본인 소유 커스텀 도메인(예: `.kr` / `.com`, 연 1~2만 원 수준)이 승인률과 장기 SEO에서 훨씬 유리할 수 있습니다. 커스텀 도메인을 연결하려면 GitHub 저장소 **Settings → Pages → Custom domain**에 입력하고 `PUBLIC_SITE_URL` 변수만 새 도메인으로 바꾸면 됩니다.)*
2. 발급받은 게시자 ID(`ca-pub-XXXXXXXXXXXXXXXX`)를 아래 두 가지 방법 중 편한 쪽으로 적용하세요.

### 방법 A: 터미널 한 줄로 적용 + 자동 배포 (추천)
```bash
npm run set-adsense -- ca-pub-1234567890123456 https://rhwwl12-creator.github.io 내이메일@gmail.com
git add public/ads.txt public/robots.txt
git commit -m "chore: enable Google AdSense ads.txt"
git push
```
그리고 GitHub 저장소 **Settings → Secrets and variables → Actions → Variables**에서 `PUBLIC_ADSENSE_CLIENT_ID` 변수 값으로 `ca-pub-1234567890123456`을 저장한 뒤 **Actions → Deploy MoneyTools to GitHub Pages → Run workflow**를 누르면 모든 페이지에 애드센스 스크립트와 반응형 광고 슬롯이 자동 활성화됩니다.

### 방법 B: GitHub 웹 화면에서만 변수 설정하기
1. 저장소 **Settings → Secrets and variables → Actions → Variables**에서 아래 변수를 추가:
   * `PUBLIC_ADSENSE_CLIENT_ID`: `ca-pub-XXXXXXXXXXXXXXXX`
   * `PUBLIC_CONTACT_EMAIL`: `본인문의이메일@gmail.com` (선택)
   * `PUBLIC_SITE_URL`: `https://본인커스텀도메인` (커스텀 도메인 사용 시)
2. `public/ads.txt` 파일에 `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` 한 줄을 추가해 커밋하면 자동 배포됩니다.

---

## 3단계. 추가 수익: 제휴 마케팅 (쿠팡 파트너스 · 세무/금융 제휴)

* [src/config/site.ts](src/config/site.ts) 파일의 `affiliateOffers` 항목에서 `url`에 본인 제휴 링크를 입력하고 `enabled: true`로 변경한 뒤 `git push`하면 연봉·프리랜서·금융 계산기 결과 하단에 맞춤 제휴 카드가 자동 표시됩니다.

---

## 유지보수 명령어 요약
* `npm test` — 5대 계산기 수학·법정 요율 단위 테스트 실행
* `npm run build` — 배포용 정적 HTML (`dist/`) 빌드
* `npm run preview` — 로컬 브라우저 미리보기 (`http://localhost:4321`)
* `npm run set-adsense -- --reset` — 로컬 수익화 설정 초기화
