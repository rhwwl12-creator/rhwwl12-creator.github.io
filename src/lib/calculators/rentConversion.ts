import { clampNumber } from '../format';

export interface DepositToRentInput {
  currentDeposit: number;
  newDeposit: number;
  currentMonthlyRent?: number;
  conversionRatePercent: number;
  bokBaseRatePercent?: number; // 기본 3.0% -> 법정 상한 5.0%
}

export interface DepositToRentResult {
  depositReduction: number;
  conversionRatePercent: number;
  legalCapPercent: number;
  addedMonthlyRent: number;
  newMonthlyRent: number;
  legalMaxMonthlyRent: number;
  monthlyDiffFromLegalCap: number;
  exceedsLegalCap: boolean;
}

export interface RentToDepositInput {
  currentDeposit: number;
  currentMonthlyRent: number;
  targetMonthlyRent: number;
  conversionRatePercent: number;
}

export interface RentToDepositResult {
  monthlyRentReduction: number;
  requiredAdditionalDeposit: number;
  newTotalDeposit: number;
}

export interface ActualRateInput {
  beforeDeposit: number;
  beforeRent: number;
  afterDeposit: number;
  afterRent: number;
  bokBaseRatePercent?: number;
}

export interface ActualRateResult {
  depositDelta: number;
  rentDelta: number;
  actualRatePercent: number;
  legalCapPercent: number;
  exceedsLegalCap: boolean;
  isValid: boolean;
}

export function getLegalConversionCap(bokBaseRatePercent = 3.0): number {
  const safeBok = clampNumber(bokBaseRatePercent, 0, 20);
  // 주택임대차보호법 제7조의2: min(10%, 한국은행 기준금리 + 2.0%)
  return Number(Math.min(10, safeBok + 2.0).toFixed(2));
}

export function convertDepositToRent(input: DepositToRentInput): DepositToRentResult {
  const currentDeposit = clampNumber(Math.round(input.currentDeposit), 0, 50_000_000_000);
  const newDeposit = clampNumber(Math.round(input.newDeposit), 0, 50_000_000_000);
  const currentMonthlyRent = clampNumber(Math.round(input.currentMonthlyRent ?? 0), 0, 100_000_000);
  const conversionRatePercent = clampNumber(input.conversionRatePercent, 0, 30);
  const legalCapPercent = getLegalConversionCap(input.bokBaseRatePercent ?? 3.0);

  const depositReduction = Math.max(0, currentDeposit - newDeposit);
  const addedMonthlyRent = Math.round((depositReduction * (conversionRatePercent / 100)) / 12);
  const legalAddedMonthlyRent = Math.round((depositReduction * (legalCapPercent / 100)) / 12);

  const newMonthlyRent = currentMonthlyRent + addedMonthlyRent;
  const legalMaxMonthlyRent = currentMonthlyRent + legalAddedMonthlyRent;
  const monthlyDiffFromLegalCap = newMonthlyRent - legalMaxMonthlyRent;
  const exceedsLegalCap = depositReduction > 0 && conversionRatePercent > legalCapPercent;

  return {
    depositReduction,
    conversionRatePercent,
    legalCapPercent,
    addedMonthlyRent,
    newMonthlyRent,
    legalMaxMonthlyRent,
    monthlyDiffFromLegalCap,
    exceedsLegalCap,
  };
}

export function convertRentToDeposit(input: RentToDepositInput): RentToDepositResult {
  const currentDeposit = clampNumber(Math.round(input.currentDeposit), 0, 50_000_000_000);
  const currentMonthlyRent = clampNumber(Math.round(input.currentMonthlyRent), 0, 100_000_000);
  const targetMonthlyRent = clampNumber(Math.round(input.targetMonthlyRent), 0, 100_000_000);
  const conversionRatePercent = clampNumber(input.conversionRatePercent, 0, 30);

  const monthlyRentReduction = Math.max(0, currentMonthlyRent - targetMonthlyRent);
  if (monthlyRentReduction === 0 || conversionRatePercent <= 0) {
    return {
      monthlyRentReduction,
      requiredAdditionalDeposit: 0,
      newTotalDeposit: currentDeposit,
    };
  }

  const requiredAdditionalDeposit = Math.round(
    (monthlyRentReduction * 12) / (conversionRatePercent / 100)
  );
  return {
    monthlyRentReduction,
    requiredAdditionalDeposit,
    newTotalDeposit: currentDeposit + requiredAdditionalDeposit,
  };
}

export function calculateActualConversionRate(input: ActualRateInput): ActualRateResult {
  const depositDelta = Math.round(input.beforeDeposit - input.afterDeposit);
  const rentDelta = Math.round(input.afterRent - input.beforeRent);
  const legalCapPercent = getLegalConversionCap(input.bokBaseRatePercent ?? 3.0);

  if (depositDelta === 0) {
    return {
      depositDelta: 0,
      rentDelta,
      actualRatePercent: 0,
      legalCapPercent,
      exceedsLegalCap: false,
      isValid: false,
    };
  }

  const actualRatePercent = Number((((rentDelta * 12) / depositDelta) * 100).toFixed(2));
  return {
    depositDelta,
    rentDelta,
    actualRatePercent,
    legalCapPercent,
    exceedsLegalCap: actualRatePercent > legalCapPercent,
    isValid: true,
  };
}
