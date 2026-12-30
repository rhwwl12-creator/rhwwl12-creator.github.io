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
   * **요청 → 웹 페이지 수집**: 아래 핵심 페이지들을 차례로 수집 요청
     * `https://rhwwl12-creator.github.io/`
     * `https://rhwwl12-creator.github.io/salary`
     * `https://rhwwl12-creator.github.io/minimum-wage`
     * `https://rhwwl12-creator.github.io/freelancer-tax`
     * `https://rhwwl12-creator.github.io/severance`
     * `https://rhwwl12-creator.github.io/unemployment`
     * `https://rhwwl12-creator.github.io/parental-leave`
     * `https://rhwwl12-creator.github.io/annual-leave`
     * `https://rhwwl12-creator.github.io/rent-conversion`
     * `https://rhwwl12-creator.github.io/brokerage-fee`
     * `https://rhwwl12-creator.github.io/property-tax`
     * `https://rhwwl12-creator.github.io/finance`

---

## 2단계. Google AdSense 수익화 상태 (게시자 ID 연결 완료)

* **연결된 게시자 ID**: `ca-pub-9116301778704754` (`pub-9116301778704754`)
* **적용 완료 항목**:
  * `https://rhwwl12-creator.github.io/ads.txt` (`google.com, pub-9116301778704754, DIRECT, f08c47fec0942fa0`)
  * 모든 페이지 `<head>`에 `<meta name="google-adsense-account" content="ca-pub-9116301778704754" />` 및 자동 광고 `<script>` 반영 완료
* **애드센스 대시보드에서 하실 일**:
  1. [Google AdSense](https://www.google.com/adsense) → **[사이트]** → 사이트 추가 및 **[검토 요청]** 클릭
  2. **[광고] → [사이트 기준]**에서 **자동 광고(Auto Ads)**를 켜두면 승인 즉시 자동 게재됩니다.
  3. *(선택)* 승인 후 특정 위치에 고정 디스플레이 배너를 넣고 싶다면 애드센스에서 생성한 슬롯 ID(숫자)를 GitHub 저장소 변수 `PUBLIC_ADSENSE_SLOT_TOP`, `PUBLIC_ADSENSE_SLOT_RESULT`, `PUBLIC_ADSENSE_SLOT_CONTENT`에 등록하면 바로 활성화됩니다.
  * *(참고: 애드센스 사이트 심사에서 커스텀 도메인을 연결하고 싶다면 GitHub 저장소 **Settings → Pages → Custom domain**에 도메인을 연결하고 `PUBLIC_SITE_URL` 변수만 새 도메인으로 변경하면 됩니다.)*

---

## 3단계. 추가 수익: 제휴 마케팅 (쿠팡 파트너스 · 세무/금융 제휴)

* [src/config/site.ts](src/config/site.ts) 파일의 `affiliateOffers` 항목에서 `url`에 본인 제휴 링크를 입력하고 `enabled: true`로 변경한 뒤 `git push`하면 연봉·프리랜서·금융 계산기 결과 하단에 맞춤 제휴 카드가 자동 표시됩니다.

---

## 유지보수 명령어 요약
* `npm test` — 5대 계산기 수학·법정 요율 단위 테스트 실행
* `npm run build` — 배포용 정적 HTML (`dist/`) 빌드
* `npm run preview` — 로컬 브라우저 미리보기 (`http://localhost:4321`)
* `npm run set-adsense -- --reset` — 로컬 수익화 설정 초기화
