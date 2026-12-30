export interface AffiliateOffer {
  id: string;
  category:
    | 'salary'
    | 'minimum-wage'
    | 'freelancer'
    | 'severance'
    | 'finance'
    | 'welfare'
    | 'real-estate';
  enabled: boolean;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  url: string;
}

const env = import.meta.env;

export const SITE_CONFIG = {
  siteName: '머니툴즈',
  siteNameEn: 'MoneyTools',
  tagline: '2027·2026 직장인·프리랜서·부동산 급여·세금·금융 통합 계산기',
  siteUrl: (env.PUBLIC_SITE_URL || 'https://rhwwl12-creator.github.io').replace(/\/$/, ''),
  contactEmail: (env.PUBLIC_CONTACT_EMAIL || '').trim(),
  contactUrl: 'https://github.com/rhwwl12-creator/rhwwl12-creator.github.io/issues',
  adsenseClientId: (env.PUBLIC_ADSENSE_CLIENT_ID || 'ca-pub-9116301778704754').trim(),
  adsenseSlots: {
    topBanner: (env.PUBLIC_ADSENSE_SLOT_TOP || '').trim(),
    resultBottom: (env.PUBLIC_ADSENSE_SLOT_RESULT || '').trim(),
    inContent: (env.PUBLIC_ADSENSE_SLOT_CONTENT || '').trim(),
  },
  navItems: [
    { href: '/salary', label: '연봉 실수령액', shortLabel: '연봉' },
    { href: '/minimum-wage', label: '최저임금·주휴수당', shortLabel: '최저임금' },
    { href: '/freelancer-tax', label: '프리랜서 3.3%', shortLabel: '3.3%·환급' },
    { href: '/severance', label: '퇴직금 계산기', shortLabel: '퇴직금' },
    { href: '/unemployment', label: '실업급여 계산기', shortLabel: '실업급여' },
    { href: '/parental-leave', label: '육아휴직 급여', shortLabel: '육아휴직' },
    { href: '/annual-leave', label: '연차수당 계산기', shortLabel: '연차수당' },
    { href: '/rent-conversion', label: '전월세 전환율', shortLabel: '전월세' },
    { href: '/brokerage-fee', label: '부동산 중개수수료', shortLabel: '복비' },
    { href: '/property-tax', label: '취득세·증여세', shortLabel: '취득·증여세' },
    { href: '/finance', label: '대출·적금·복리', shortLabel: '대출·복리' },
  ],
  /**
   * 제휴 마케팅(쿠팡 파트너스·금융 CPA·세무/부동산 제휴 등) 배너 설정
   * 본인 제휴 링크를 등록한 뒤 enabled: true 로 바꾸면 해당 계산기 하단에 자동 노출됩니다.
   */
  affiliateOffers: [
    {
      id: 'freelancer-tax-partner',
      category: 'freelancer',
      enabled: false,
      badge: '제휴 추천 영역',
      title: '5월 종합소득세 · 3.3% 환급 간편 조회',
      description:
        '본인 제휴 링크(세무 환급 서비스, 경비처리 앱 등)를 src/config/site.ts에 연결하면 프리랜서 방문자에게 맞춤 카드로 노출됩니다.',
      ctaLabel: '제휴 링크 연결 대기',
      url: '#',
    },
    {
      id: 'finance-loan-partner',
      category: 'finance',
      enabled: false,
      badge: '제휴 추천 영역',
      title: '금리 비교 · 예적금 특판 모아보기',
      description:
        '본인 금융 제휴 링크를 src/config/site.ts에 연결하면 대출·적금 계산 결과 하단에 자연스럽게 노출됩니다.',
      ctaLabel: '제휴 링크 연결 대기',
      url: '#',
    },
    {
      id: 'salary-career-partner',
      category: 'salary',
      enabled: false,
      badge: '제휴 추천 영역',
      title: '연봉 협상 · 직장인 재테크 필수 도서/도구',
      description:
        '쿠팡 파트너스 또는 금융 제휴 링크를 src/config/site.ts에서 활성화하여 추가 수익원을 구성할 수 있습니다.',
      ctaLabel: '제휴 링크 연결 대기',
      url: '#',
    },
    {
      id: 'welfare-career-partner',
      category: 'welfare',
      enabled: false,
      badge: '제휴 추천 영역',
      title: '국비지원 교육 · 육아·이직 준비 필수 가이드',
      description:
        '이직·국비교육·출산/육아 제휴 링크를 src/config/site.ts에서 활성화하면 실업급여·육아휴직 방문자에게 노출됩니다.',
      ctaLabel: '제휴 링크 연결 대기',
      url: '#',
    },
    {
      id: 'real-estate-partner',
      category: 'real-estate',
      enabled: false,
      badge: '제휴 추천 영역',
      title: '이사 견적 비교 · 주택담보·전세대출 금리 확인',
      description:
        '이사·전세대출·등기 비교 제휴 링크를 src/config/site.ts에서 활성화하면 부동산 계산기 하단에 자동 노출됩니다.',
      ctaLabel: '제휴 링크 연결 대기',
      url: '#',
    },
  ] as AffiliateOffer[],
} as const;

export function getCanonicalUrl(pathname: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${SITE_CONFIG.siteUrl}${normalized === '/' ? '' : normalized}`;
}
