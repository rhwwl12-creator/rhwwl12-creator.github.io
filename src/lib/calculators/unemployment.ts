import { clampNumber } from '../format';
import type { TaxYear } from './salary';

export type UnemploymentAgeGroup = 'under_50' | '50_or_disabled';
export type InsuredPeriodKey = 'under_1y' | '1_to_3y' | '3_to_5y' | '5_to_10y' | 'over_10y';

export const UNEMPLOYMENT_RATES: Record<
  TaxYear,
  { dailyMin: number; dailyMax: number; minHourly: number }
> = {
  2027: {
    dailyMin: 68_480, // 2027 최저시급 10,700 * 8시간 * 80%
    dailyMax: 70_568, // 2027 상한액 연동 기준 (하한액 약 103%)
    minHourly: 10_700,
  },
  2026: {
    dailyMin: 66_048, // 2026 최저시급 10,320 * 8시간 * 80%
    dailyMax: 68_100, // 2026 확정 상한액
    minHourly: 10_320,
  },
};

export const BENEFIT_DAYS_TABLE: Record<UnemploymentAgeGroup, Record<InsuredPeriodKey, number>> = {
  under_50: {
    under_1y: 120,
    '1_to_3y': 150,
    '3_to_5y': 180,
    '5_to_10y': 210,
    over_10y: 240,
  },
  '50_or_disabled': {
    under_1y: 120,
    '1_to_3y': 180,
    '3_to_5y': 210,
    '5_to_10y': 240,
    over_10y: 270,
  },
};

export const INSURED_PERIOD_LABELS: Record<InsuredPeriodKey, string> = {
  under_1y: '1년 미만',
  '1_to_3y': '1년 이상 ~ 3년 미만',
  '3_to_5y': '3년 이상 ~ 5년 미만',
  '5_to_10y': '5년 이상 ~ 10년 미만',
  over_10y: '10년 이상',
};

export interface UnemploymentInput {
  quitYear?: TaxYear;
  ageGroup: UnemploymentAgeGroup;
  insuredPeriod: InsuredPeriodKey;
  monthlyAvgSalary: number;
  dailyWorkHours?: number;
}

export interface UnemploymentResult {
  quitYear: TaxYear;
  dailyAvgWage: number;
  rawDailyBenefit: number;
  adjustedDailyMin: number;
  dailyMax: number;
  dailyBenefit: number;
  appliedBound: 'min' | 'max' | 'normal';
  benefitDays: number;
  monthlyEstimate30Days: number;
  totalBenefit: number;
}

export interface UnemploymentTableRow {
  periodLabel: string;
  daysUnder50: number;
  daysOver50: number;
  totalMaxUnder50: number;
  totalMaxOver50: number;
}

export function calculateUnemployment(input: UnemploymentInput): UnemploymentResult {
  const quitYear: TaxYear = input.quitYear === 2026 ? 2026 : 2027;
  const rates = UNEMPLOYMENT_RATES[quitYear];
  const monthlyAvgSalary = clampNumber(Math.round(input.monthlyAvgSalary), 0, 100_000_000);
  const dailyWorkHours = clampNumber(input.dailyWorkHours ?? 8, 1, 8);

  const dailyAvgWage = Math.round((monthlyAvgSalary * 3) / 91);
  const rawDailyBenefit = Math.round(dailyAvgWage * 0.6);
  const adjustedDailyMin = Math.round(rates.dailyMin * (dailyWorkHours / 8));

  let dailyBenefit = rawDailyBenefit;
  let appliedBound: 'min' | 'max' | 'normal' = 'normal';

  if (monthlyAvgSalary <= 0) {
    dailyBenefit = 0;
  } else if (rawDailyBenefit < adjustedDailyMin) {
    dailyBenefit = adjustedDailyMin;
    appliedBound = 'min';
  } else if (rawDailyBenefit > rates.dailyMax) {
    dailyBenefit = rates.dailyMax;
    appliedBound = 'max';
  }

  const benefitDays = BENEFIT_DAYS_TABLE[input.ageGroup][input.insuredPeriod];
  const monthlyEstimate30Days = dailyBenefit * 30;
  const totalBenefit = dailyBenefit * benefitDays;

  return {
    quitYear,
    dailyAvgWage,
    rawDailyBenefit,
    adjustedDailyMin,
    dailyMax: rates.dailyMax,
    dailyBenefit,
    appliedBound,
    benefitDays,
    monthlyEstimate30Days,
    totalBenefit,
  };
}

export function generateUnemploymentTable(year: TaxYear = 2027): UnemploymentTableRow[] {
  const maxDaily = UNEMPLOYMENT_RATES[year].dailyMax;
  const periods: InsuredPeriodKey[] = ['under_1y', '1_to_3y', '3_to_5y', '5_to_10y', 'over_10y'];

  return periods.map((p) => {
    const daysUnder50 = BENEFIT_DAYS_TABLE.under_50[p];
    const daysOver50 = BENEFIT_DAYS_TABLE['50_or_disabled'][p];
    return {
      periodLabel: INSURED_PERIOD_LABELS[p],
      daysUnder50,
      daysOver50,
      totalMaxUnder50: daysUnder50 * maxDaily,
      totalMaxOver50: daysOver50 * maxDaily,
    };
  });
}
