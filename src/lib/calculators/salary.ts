import { clampNumber, floor10 } from '../format';

export type TaxYear = 2026 | 2027;
export type SeveranceMode = 'separate' | 'included';

export interface StatutoryRateConfig {
  year: TaxYear;
  pensionEmployeeRate: number;
  healthEmployeeRate: number;
  longTermCareRate: number;
  employmentEmployeeRate: number;
  pensionMinBase: number;
  pensionMaxBase: number;
  minHourlyWage: number;
  minMonthlyWage: number;
}

export const STATUTORY_RATES: Record<TaxYear, StatutoryRateConfig> = {
  2027: {
    year: 2027,
    pensionEmployeeRate: 0.05, // 총 10.0% 중 근로자 5.0%
    healthEmployeeRate: 0.03595, // 총 7.19% 중 근로자 3.595%
    longTermCareRate: 0.139, // 건강보험료의 13.90%
    employmentEmployeeRate: 0.009, // 실업급여 총 1.8% 중 근로자 0.9%
    pensionMinBase: 410_000, // 2026.07~2027.06 고시 하한
    pensionMaxBase: 6_590_000, // 2026.07~2027.06 고시 상한
    minHourlyWage: 10_700,
    minMonthlyWage: 2_236_300,
  },
  2026: {
    year: 2026,
    pensionEmployeeRate: 0.0475, // 총 9.5% 중 근로자 4.75%
    healthEmployeeRate: 0.03595, // 총 7.19% 중 근로자 3.595%
    longTermCareRate: 0.1314, // 건강보험료의 13.14%
    employmentEmployeeRate: 0.009, // 실업급여 총 1.8% 중 근로자 0.9%
    pensionMinBase: 410_000,
    pensionMaxBase: 6_590_000,
    minHourlyWage: 10_320,
    minMonthlyWage: 2_156_880,
  },
};

export interface SalaryInput {
  annualSalary: number;
  nonTaxableMonthly?: number;
  dependents?: number;
  childrenUnder20?: number;
  severanceMode?: SeveranceMode;
  year?: TaxYear;
}

export interface SalaryResult {
  year: TaxYear;
  annualSalary: number;
  monthlyGross: number;
  nonTaxableMonthly: number;
  taxableMonthly: number;
  nationalPension: number;
  healthInsurance: number;
  longTermCare: number;
  employmentInsurance: number;
  incomeTax: number;
  localIncomeTax: number;
  totalDeduction: number;
  monthlyNet: number;
  annualNet: number;
  effectiveDeductionRate: number;
}

export interface SalaryYearComparison {
  y2027: SalaryResult;
  y2026: SalaryResult;
  monthlyDiff: number; // 2027 - 2026
  annualDiff: number;
  pensionMonthlyDiff: number;
  longTermCareMonthlyDiff: number;
}

export interface SalaryTableRow {
  annualSalary: number;
  monthlyGross: number;
  totalDeduction: number;
  monthlyNet: number;
  nationalPension: number;
  healthAndCare: number;
  employmentInsurance: number;
  incomeAndLocalTax: number;
}

/**
 * 대한민국 종합소득세 8단계 기본 누진세율 산출식
 */
export function calculateProgressiveIncomeTax(taxBase: number): number {
  if (!Number.isFinite(taxBase) || taxBase <= 0) return 0;
  if (taxBase <= 14_000_000) return taxBase * 0.06;
  if (taxBase <= 50_000_000) return 840_000 + (taxBase - 14_000_000) * 0.15;
  if (taxBase <= 88_000_000) return 6_240_000 + (taxBase - 50_000_000) * 0.24;
  if (taxBase <= 150_000_000) return 15_360_000 + (taxBase - 88_000_000) * 0.35;
  if (taxBase <= 300_000_000) return 37_060_000 + (taxBase - 150_000_000) * 0.38;
  if (taxBase <= 500_000_000) return 94_060_000 + (taxBase - 300_000_000) * 0.4;
  if (taxBase <= 1_000_000_000) return 174_060_000 + (taxBase - 500_000_000) * 0.42;
  return 384_060_000 + (taxBase - 1_000_000_000) * 0.45;
}

/**
 * 국세청 근로소득 간이세액 산출식 기반 월 소득세 추정
 */
export function calculateSimplifiedMonthlyIncomeTax(
  taxableMonthly: number,
  dependents: number,
  childrenUnder20: number,
  monthlyNationalPension: number
): number {
  if (taxableMonthly < 1_060_000) return 0;

  const safeDependents = clampNumber(Math.floor(dependents), 1, 11);
  const safeChildren = clampNumber(Math.floor(childrenUnder20), 0, 10);
  const annualTaxable = taxableMonthly * 12;

  // 1. 근로소득공제 (상한 2,000만 원)
  let earnedIncomeDeduction = 0;
  if (annualTaxable <= 5_000_000) {
    earnedIncomeDeduction = annualTaxable * 0.7;
  } else if (annualTaxable <= 15_000_000) {
    earnedIncomeDeduction = 3_500_000 + (annualTaxable - 5_000_000) * 0.4;
  } else if (annualTaxable <= 45_000_000) {
    earnedIncomeDeduction = 7_500_000 + (annualTaxable - 15_000_000) * 0.15;
  } else if (annualTaxable <= 100_000_000) {
    earnedIncomeDeduction = 12_000_000 + (annualTaxable - 45_000_000) * 0.05;
  } else {
    earnedIncomeDeduction = 14_750_000 + (annualTaxable - 100_000_000) * 0.02;
  }
  earnedIncomeDeduction = Math.min(20_000_000, earnedIncomeDeduction);

  const earnedIncome = Math.max(0, annualTaxable - earnedIncomeDeduction);

  // 2. 인적공제 및 연금보험료공제
  const personalDeduction = safeDependents * 1_500_000;
  const pensionDeduction = monthlyNationalPension * 12;

  // 3. 간이세액표 특별소득공제 산식
  let specialDeduction = 0;
  if (safeDependents === 1) {
    if (annualTaxable <= 30_000_000) {
      specialDeduction = 3_100_000 + annualTaxable * 0.04;
    } else if (annualTaxable <= 45_000_000) {
      specialDeduction = 3_100_000 + annualTaxable * 0.04 - (annualTaxable - 30_000_000) * 0.05;
    } else if (annualTaxable <= 70_000_000) {
      specialDeduction = 3_100_000 + annualTaxable * 0.015;
    } else if (annualTaxable <= 120_000_000) {
      specialDeduction = 3_100_000 + annualTaxable * 0.005;
    }
  } else if (safeDependents === 2) {
    if (annualTaxable <= 30_000_000) {
      specialDeduction = 3_600_000 + annualTaxable * 0.04;
    } else if (annualTaxable <= 45_000_000) {
      specialDeduction = 3_600_000 + annualTaxable * 0.04 - (annualTaxable - 30_000_000) * 0.05;
    } else if (annualTaxable <= 70_000_000) {
      specialDeduction = 3_600_000 + annualTaxable * 0.02;
    } else if (annualTaxable <= 120_000_000) {
      specialDeduction = 3_600_000 + annualTaxable * 0.01;
    }
  } else {
    if (annualTaxable <= 30_000_000) {
      specialDeduction = 5_000_000 + annualTaxable * 0.07;
    } else if (annualTaxable <= 45_000_000) {
      specialDeduction = 5_000_000 + annualTaxable * 0.07 - (annualTaxable - 30_000_000) * 0.05;
    } else if (annualTaxable <= 70_000_000) {
      specialDeduction = 5_000_000 + annualTaxable * 0.05;
    } else if (annualTaxable <= 120_000_000) {
      specialDeduction = 5_000_000 + annualTaxable * 0.03;
    }
    if (annualTaxable > 40_000_000) {
      specialDeduction += (annualTaxable - 40_000_000) * 0.04;
    }
  }

  // 4. 과세표준 및 산출세액
  const taxBase = Math.max(0, earnedIncome - personalDeduction - pensionDeduction - specialDeduction);
  const calculatedAnnualTax = calculateProgressiveIncomeTax(taxBase);

  // 5. 근로소득세액공제 및 한도
  const rawTaxCredit =
    calculatedAnnualTax <= 1_300_000
      ? calculatedAnnualTax * 0.55
      : 715_000 + (calculatedAnnualTax - 1_300_000) * 0.3;

  let creditCap = 740_000;
  if (annualTaxable <= 33_000_000) {
    creditCap = 740_000;
  } else if (annualTaxable <= 70_000_000) {
    creditCap = Math.max(660_000, 740_000 - (annualTaxable - 33_000_000) * 0.008);
  } else if (annualTaxable <= 120_000_000) {
    creditCap = Math.max(500_000, 660_000 - (annualTaxable - 70_000_000) * 0.5);
  } else {
    creditCap = Math.max(200_000, 500_000 - (annualTaxable - 120_000_000) * 0.5);
  }
  const earnedIncomeTaxCredit = Math.min(rawTaxCredit, creditCap);

  // 6. 자녀세액공제 (8세~20세)
  let childTaxCredit = 0;
  if (safeChildren === 1) {
    childTaxCredit = 250_000;
  } else if (safeChildren === 2) {
    childTaxCredit = 550_000;
  } else if (safeChildren >= 3) {
    childTaxCredit = 550_000 + (safeChildren - 2) * 400_000;
  }

  const finalAnnualTax = Math.max(0, calculatedAnnualTax - earnedIncomeTaxCredit - childTaxCredit);
  return floor10(finalAnnualTax / 12);
}

export function calculateSalary(input: SalaryInput): SalaryResult {
  const year: TaxYear = input.year === 2026 ? 2026 : 2027;
  const rates = STATUTORY_RATES[year];
  const annualSalary = clampNumber(Math.round(input.annualSalary), 0, 5_000_000_000);
  const nonTaxableMonthly = clampNumber(Math.round(input.nonTaxableMonthly ?? 200_000), 0, 5_000_000);
  const dependents = clampNumber(Math.floor(input.dependents ?? 1), 1, 11);
  const childrenUnder20 = clampNumber(Math.floor(input.childrenUnder20 ?? 0), 0, 10);
  const divisor = input.severanceMode === 'included' ? 13 : 12;

  const monthlyGross = Math.round(annualSalary / divisor);
  const taxableMonthly = Math.max(0, monthlyGross - nonTaxableMonthly);

  let nationalPension = 0;
  if (taxableMonthly > 0) {
    const truncatedBase = Math.floor(taxableMonthly / 1000) * 1000;
    const pensionBase = clampNumber(truncatedBase, rates.pensionMinBase, rates.pensionMaxBase);
    nationalPension = floor10(pensionBase * rates.pensionEmployeeRate);
  }

  const healthInsurance = floor10(taxableMonthly * rates.healthEmployeeRate);
  const longTermCare = floor10(healthInsurance * rates.longTermCareRate);
  const employmentInsurance = floor10(taxableMonthly * rates.employmentEmployeeRate);

  const incomeTax = calculateSimplifiedMonthlyIncomeTax(
    taxableMonthly,
    dependents,
    childrenUnder20,
    nationalPension
  );
  const localIncomeTax = floor10(incomeTax * 0.1);

  const totalDeduction =
    nationalPension +
    healthInsurance +
    longTermCare +
    employmentInsurance +
    incomeTax +
    localIncomeTax;

  const monthlyNet = Math.max(0, monthlyGross - totalDeduction);
  const annualNet = monthlyNet * 12;
  const effectiveDeductionRate = monthlyGross > 0 ? (totalDeduction / monthlyGross) * 100 : 0;

  return {
    year,
    annualSalary,
    monthlyGross,
    nonTaxableMonthly,
    taxableMonthly,
    nationalPension,
    healthInsurance,
    longTermCare,
    employmentInsurance,
    incomeTax,
    localIncomeTax,
    totalDeduction,
    monthlyNet,
    annualNet,
    effectiveDeductionRate,
  };
}

export function compareSalaryYears(
  inputWithoutYear: Omit<SalaryInput, 'year'>
): SalaryYearComparison {
  const y2027 = calculateSalary({ ...inputWithoutYear, year: 2027 });
  const y2026 = calculateSalary({ ...inputWithoutYear, year: 2026 });

  return {
    y2027,
    y2026,
    monthlyDiff: y2027.monthlyNet - y2026.monthlyNet,
    annualDiff: y2027.annualNet - y2026.annualNet,
    pensionMonthlyDiff: y2027.nationalPension - y2026.nationalPension,
    longTermCareMonthlyDiff: y2027.longTermCare - y2026.longTermCare,
  };
}

export function generateSalaryTable(year: TaxYear = 2027): SalaryTableRow[] {
  const salaries: number[] = [];
  for (let s = 24_000_000; s <= 60_000_000; s += 2_000_000) salaries.push(s);
  for (let s = 65_000_000; s <= 100_000_000; s += 5_000_000) salaries.push(s);
  for (let s = 110_000_000; s <= 150_000_000; s += 10_000_000) salaries.push(s);

  return salaries.map((annualSalary) => {
    const res = calculateSalary({
      annualSalary,
      nonTaxableMonthly: 200_000,
      dependents: 1,
      childrenUnder20: 0,
      severanceMode: 'separate',
      year,
    });
    return {
      annualSalary,
      monthlyGross: res.monthlyGross,
      totalDeduction: res.totalDeduction,
      monthlyNet: res.monthlyNet,
      nationalPension: res.nationalPension,
      healthAndCare: res.healthInsurance + res.longTermCare,
      employmentInsurance: res.employmentInsurance,
      incomeAndLocalTax: res.incomeTax + res.localIncomeTax,
    };
  });
}
