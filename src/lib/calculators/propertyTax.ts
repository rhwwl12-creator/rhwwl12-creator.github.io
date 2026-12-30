import { clampNumber, floor10 } from '../format';

export type HouseAreaType = 'under_85' | 'over_85';
export type HouseCountType =
  | '1_house'
  | '2_house_non_adj'
  | '2_house_adj'
  | '3_plus_non_adj'
  | '3_plus_adj';
export type FirstTimeReductionMode = 'none' | 'general_2m' | 'special_3m';

export interface AcquisitionTaxInput {
  price: number;
  areaType: HouseAreaType;
  houseCount: HouseCountType;
  firstTimeReductionMode?: FirstTimeReductionMode;
}

export interface AcquisitionTaxResult {
  price: number;
  acqRatePercent: number;
  localEduRatePercent: number;
  ruralSpecialRatePercent: number;
  rawAcquisitionTax: number;
  firstTimeReductionApplied: number;
  isFirstTimeEligible: boolean;
  acquisitionTax: number;
  localEducationTax: number;
  ruralSpecialTax: number;
  totalTax: number;
  effectiveRatePercent: number;
}

export type GiftRelation =
  | 'spouse'
  | 'adult_child'
  | 'minor_child'
  | 'ascendant'
  | 'other_relative'
  | 'non_relative';

export interface GiftTaxInput {
  giftAmount: number;
  priorGifts10Years?: number;
  relation: GiftRelation;
  marriageChildbirthDeduction?: boolean;
  generationSkipping?: boolean;
}

export interface GiftTaxResult {
  totalGiftAmount: number;
  baseDeduction: number;
  marriageDeduction: number;
  totalDeduction: number;
  taxBase: number;
  appliedBracketRatePercent: number;
  calculatedTax: number;
  generationSkippingSurcharge: number;
  filingTaxCredit: number; // 기한 내 자진신고 3%
  finalGiftTax: number;
}

const GIFT_RELATION_DEDUCTION: Record<GiftRelation, number> = {
  spouse: 600_000_000,
  adult_child: 50_000_000,
  minor_child: 20_000_000,
  ascendant: 50_000_000,
  other_relative: 10_000_000,
  non_relative: 0,
};

export function calculateAcquisitionTax(input: AcquisitionTaxInput): AcquisitionTaxResult {
  const price = clampNumber(Math.round(input.price), 0, 100_000_000_000);
  const reductionMode: FirstTimeReductionMode = input.firstTimeReductionMode ?? 'none';

  let acqRatePercent = 1.0;
  let localEduRatePercent = 0.1;
  let ruralSpecialRatePercent = 0;

  if (input.houseCount === '1_house' || input.houseCount === '2_house_non_adj') {
    if (price <= 600_000_000) {
      acqRatePercent = 1.0;
    } else if (price <= 900_000_000) {
      acqRatePercent = Number(((price / 100_000_000) * (2 / 3) - 3).toFixed(4));
    } else {
      acqRatePercent = 3.0;
    }
    localEduRatePercent = Number((acqRatePercent * 0.1).toFixed(4));
    ruralSpecialRatePercent = input.areaType === 'over_85' ? 0.2 : 0;
  } else if (input.houseCount === '2_house_adj' || input.houseCount === '3_plus_non_adj') {
    acqRatePercent = 8.0;
    localEduRatePercent = 0.4;
    ruralSpecialRatePercent = input.areaType === 'over_85' ? 0.6 : 0;
  } else {
    acqRatePercent = 12.0;
    localEduRatePercent = 0.4;
    ruralSpecialRatePercent = input.areaType === 'over_85' ? 1.0 : 0;
  }

  const rawAcquisitionTax = Math.floor(price * (acqRatePercent / 100));
  const isFirstTimeEligible =
    reductionMode !== 'none' && input.houseCount === '1_house' && price <= 1_200_000_000;

  const reductionCap =
    reductionMode === 'special_3m' ? 3_000_000 : reductionMode === 'general_2m' ? 2_000_000 : 0;

  const firstTimeReductionApplied = isFirstTimeEligible
    ? Math.min(rawAcquisitionTax, reductionCap)
    : 0;

  const acquisitionTax = Math.max(0, rawAcquisitionTax - firstTimeReductionApplied);

  // 지방교육세는 생애최초 취득세 감면 비율만큼 연동 경감
  const rawLocalEduTax = Math.floor(price * (localEduRatePercent / 100));
  const localEducationTax =
    rawAcquisitionTax > 0 && firstTimeReductionApplied > 0
      ? Math.floor(rawLocalEduTax * (acquisitionTax / rawAcquisitionTax))
      : rawLocalEduTax;

  const ruralSpecialTax = Math.floor(price * (ruralSpecialRatePercent / 100));
  const totalTax = acquisitionTax + localEducationTax + ruralSpecialTax;
  const effectiveRatePercent = price > 0 ? Number(((totalTax / price) * 100).toFixed(2)) : 0;

  return {
    price,
    acqRatePercent,
    localEduRatePercent,
    ruralSpecialRatePercent,
    rawAcquisitionTax,
    firstTimeReductionApplied,
    isFirstTimeEligible,
    acquisitionTax,
    localEducationTax,
    ruralSpecialTax,
    totalTax,
    effectiveRatePercent,
  };
}

export function calculateGiftTax(input: GiftTaxInput): GiftTaxResult {
  const giftAmount = clampNumber(Math.round(input.giftAmount), 0, 100_000_000_000);
  const priorGifts = clampNumber(Math.round(input.priorGifts10Years ?? 0), 0, 100_000_000_000);
  const totalGiftAmount = giftAmount + priorGifts;

  const baseDeduction = GIFT_RELATION_DEDUCTION[input.relation];
  const marriageDeduction =
    input.marriageChildbirthDeduction && input.relation === 'adult_child' ? 100_000_000 : 0;
  const totalDeduction = baseDeduction + marriageDeduction;
  const taxBase = Math.max(0, totalGiftAmount - totalDeduction);

  let appliedBracketRatePercent = 0;
  let calculatedTax = 0;

  if (taxBase > 0) {
    if (taxBase <= 100_000_000) {
      appliedBracketRatePercent = 10;
      calculatedTax = Math.round(taxBase * 0.1);
    } else if (taxBase <= 500_000_000) {
      appliedBracketRatePercent = 20;
      calculatedTax = Math.round(taxBase * 0.2 - 10_000_000);
    } else if (taxBase <= 1_000_000_000) {
      appliedBracketRatePercent = 30;
      calculatedTax = Math.round(taxBase * 0.3 - 60_000_000);
    } else if (taxBase <= 3_000_000_000) {
      appliedBracketRatePercent = 40;
      calculatedTax = Math.round(taxBase * 0.4 - 160_000_000);
    } else {
      appliedBracketRatePercent = 50;
      calculatedTax = Math.round(taxBase * 0.5 - 460_000_000);
    }
  }

  const generationSkippingSurcharge = input.generationSkipping
    ? Math.round(calculatedTax * 0.3)
    : 0;
  const beforeCredit = calculatedTax + generationSkippingSurcharge;
  const filingTaxCredit = Math.round(beforeCredit * 0.03);
  const finalGiftTax = floor10(Math.max(0, beforeCredit - filingTaxCredit));

  return {
    totalGiftAmount,
    baseDeduction,
    marriageDeduction,
    totalDeduction,
    taxBase,
    appliedBracketRatePercent,
    calculatedTax,
    generationSkippingSurcharge,
    filingTaxCredit,
    finalGiftTax,
  };
}
