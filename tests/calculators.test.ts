import { describe, expect, it } from 'vitest';
import {
  formatKoreanCurrencyWords,
  formatNumber,
  formatWon,
  parseNumberInput,
} from '../src/lib/format';
import {
  calculateSalary,
  compareSalaryYears,
  generateSalaryTable,
  STATUTORY_RATES,
} from '../src/lib/calculators/salary';
import {
  calculateMinimumWagePay,
  generateWeeklyHoursTable,
} from '../src/lib/calculators/minimumWage';
import {
  calculateFreelancerWithholding,
  generateFreelancerTable,
  simulateFreelancerAnnualRefund,
} from '../src/lib/calculators/freelancerTax';
import { calculateDaysBetween, calculateSeverance } from '../src/lib/calculators/severance';
import {
  calculateCompound,
  calculateLoan,
  calculateSavings,
} from '../src/lib/calculators/finance';

describe('format helpers', () => {
  it('formats Korean currency words accurately', () => {
    expect(formatKoreanCurrencyWords(0)).toBe('0원');
    expect(formatKoreanCurrencyWords(50_000_000)).toBe('5,000만 원');
    expect(formatKoreanCurrencyWords(125_400_000)).toBe('1억 2,540만 원');
    expect(formatKoreanCurrencyWords(2_236_300)).toBe('223만 6,300원');
    expect(formatKoreanCurrencyWords(10_700)).toBe('1만 700원');
    expect(formatKoreanCurrencyWords(5_000)).toBe('5,000원');
    expect(formatWon(2_236_300)).toBe('2,236,300원');
    expect(formatNumber(10700)).toBe('10,700');
    expect(parseNumberInput('50,000,000원')).toBe(50_000_000);
  });
});

describe('2027/2026 salary calculator', () => {
  it('applies 2027 national pension 5.0% and long-term care 13.90% correctly', () => {
    const res = calculateSalary({
      annualSalary: 50_000_000,
      nonTaxableMonthly: 200_000,
      dependents: 1,
      childrenUnder20: 0,
      severanceMode: 'separate',
      year: 2027,
    });

    expect(res.monthlyGross).toBe(4_166_667);
    expect(res.taxableMonthly).toBe(3_966_667);
    // 기준소득월액 천원 미만 절사: 3,966,000 * 0.05 = 198,300
    expect(res.nationalPension).toBe(198_300);
    // 건강보험: floor10(3,966,667 * 0.03595) = 142,600
    expect(res.healthInsurance).toBe(142_600);
    // 장기요양: floor10(142,600 * 0.139) = 19,820
    expect(res.longTermCare).toBe(19_820);
    // 고용보험: floor10(3,966,667 * 0.009) = 35,700
    expect(res.employmentInsurance).toBe(35_700);
    expect(res.incomeTax).toBeGreaterThan(100_000);
    expect(res.localIncomeTax).toBe(Math.floor((res.incomeTax * 0.1) / 10) * 10);
    expect(res.monthlyNet).toBe(res.monthlyGross - res.totalDeduction);
  });

  it('clamps national pension base to upper cap (6,590,000) and lower floor (410,000)', () => {
    const high2027 = calculateSalary({ annualSalary: 120_000_000, nonTaxableMonthly: 200_000, year: 2027 });
    const high2026 = calculateSalary({ annualSalary: 120_000_000, nonTaxableMonthly: 200_000, year: 2026 });
    expect(high2027.nationalPension).toBe(329_500); // 6,590,000 * 0.05
    expect(high2026.nationalPension).toBe(313_020); // floor10(6,590,000 * 0.0475 = 313,025)

    const low2027 = calculateSalary({ annualSalary: 3_600_000, nonTaxableMonthly: 0, year: 2027 });
    // 월 300,000원 -> 하한 410,000원 적용 -> 410,000 * 0.05 = 20,500
    expect(low2027.nationalPension).toBe(20_500);
    expect(low2027.incomeTax).toBe(0);
  });

  it('compares 2027 vs 2026 take-home pay accurately', () => {
    const comp = compareSalaryYears({
      annualSalary: 60_000_000,
      nonTaxableMonthly: 200_000,
      dependents: 1,
      childrenUnder20: 0,
      severanceMode: 'separate',
    });
    expect(comp.pensionMonthlyDiff).toBeGreaterThan(0);
    expect(comp.longTermCareMonthlyDiff).toBeGreaterThan(0);
    expect(comp.monthlyDiff).toBeLessThan(0);
  });

  it('supports severance-included (divide by 13) and generates SSG table', () => {
    const sep = calculateSalary({ annualSalary: 52_000_000, severanceMode: 'separate', year: 2027 });
    const inc = calculateSalary({ annualSalary: 52_000_000, severanceMode: 'included', year: 2027 });
    expect(inc.monthlyGross).toBe(4_000_000);
    expect(sep.monthlyGross).toBeGreaterThan(inc.monthlyGross);

    const rows = generateSalaryTable(2027);
    expect(rows.length).toBeGreaterThan(25);
    expect(rows[0].annualSalary).toBe(24_000_000);
    expect(rows[rows.length - 1].annualSalary).toBe(150_000_000);
  });
});

describe('2027/2026 minimum wage & weekly holiday pay calculator', () => {
  it('matches official MOEL 209-hour monthly minimum wage to the exact won', () => {
    const res2027 = calculateMinimumWagePay({
      year: 2027,
      hourlyWage: STATUTORY_RATES[2027].minHourlyWage,
      dailyHours: 8,
      weeklyDays: 5,
      includeWeeklyHolidayPay: true,
      taxOption: 'none',
    });
    expect(res2027.weeklyWorkHours).toBe(40);
    expect(res2027.weeklyHolidayHours).toBe(8);
    expect(res2027.monthlyRecognizedHours).toBe(209);
    expect(res2027.monthlyGrossPay).toBe(2_236_300);
    expect(res2027.isBelowMinimumWage).toBe(false);

    const res2026 = calculateMinimumWagePay({
      year: 2026,
      hourlyWage: STATUTORY_RATES[2026].minHourlyWage,
      dailyHours: 8,
      weeklyDays: 5,
      includeWeeklyHolidayPay: true,
      taxOption: 'none',
    });
    expect(res2026.monthlyRecognizedHours).toBe(209);
    expect(res2026.monthlyGrossPay).toBe(2_156_880);
  });

  it('excludes weekly holiday pay when weekly work hours are under 15', () => {
    const res = calculateMinimumWagePay({
      year: 2027,
      hourlyWage: 10_700,
      dailyHours: 4,
      weeklyDays: 3, // 12 hours
      includeWeeklyHolidayPay: true,
    });
    expect(res.isEligibleForWeeklyHoliday).toBe(false);
    expect(res.weeklyHolidayHours).toBe(0);
    expect(res.weeklyHolidayPay).toBe(0);
  });

  it('flags hourly wage below statutory minimum wage and generates preset table', () => {
    const res = calculateMinimumWagePay({
      year: 2027,
      hourlyWage: 10_320,
      dailyHours: 8,
      weeklyDays: 5,
    });
    expect(res.isBelowMinimumWage).toBe(true);
    expect(res.shortfallPerHour).toBe(380);

    const table = generateWeeklyHoursTable(2027);
    expect(table).toHaveLength(6);
    expect(table[5].monthlyGrossPay).toBe(2_236_300);
  });
});

describe('freelancer 3.3% withholding & refund simulator', () => {
  it('calculates forward 3.3% withholding and reverse net-to-gross accurately', () => {
    const fwd = calculateFreelancerWithholding(1_000_000, 'gross_to_net');
    expect(fwd.incomeTax).toBe(30_000);
    expect(fwd.localIncomeTax).toBe(3_000);
    expect(fwd.totalTax).toBe(33_000);
    expect(fwd.netAmount).toBe(967_000);

    const rev = calculateFreelancerWithholding(967_000, 'net_to_gross');
    expect(rev.grossAmount).toBe(1_000_000);
    expect(rev.netAmount).toBe(967_000);

    const rev3M = calculateFreelancerWithholding(3_000_000, 'net_to_gross');
    expect(rev3M.netAmount).toBeGreaterThanOrEqual(3_000_000);
    expect(rev3M.grossAmount).toBeGreaterThan(3_100_000);

    expect(generateFreelancerTable()).toHaveLength(7);
  });

  it('simulates May global income tax refund for typical freelancer revenue', () => {
    const sim = simulateFreelancerAnnualRefund({
      annualRevenue: 30_000_000,
      expenseRatePercent: 64.1,
      dependents: 1,
      otherDeductions: 1_200_000,
    });
    expect(sim.alreadyWithheld).toBe(990_000);
    expect(sim.isRefund).toBe(true);
    expect(sim.estimatedRefund).toBeGreaterThan(0);
  });
});

describe('severance pay & retirement income tax calculator', () => {
  it('flags ineligible tenure under 365 days and calculates eligible 3-year tenure', () => {
    expect(calculateDaysBetween('2026-01-01', '2026-12-31')).toBe(364);
    const shortTenure = calculateSeverance({
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      last3MonthsSalaryTotal: 9_000_000,
    });
    expect(shortTenure.isEligible).toBe(false);

    const threeYears = calculateSeverance({
      startDate: '2024-01-01',
      endDate: '2027-01-01',
      last3MonthsSalaryTotal: 12_000_000,
      annualBonus: 4_000_000,
      annualLeaveAllowance: 0,
      last3MonthsDays: 92,
    });
    expect(threeYears.isEligible).toBe(true);
    expect(threeYears.employmentDays).toBe(1096);
    expect(threeYears.grossSeverance).toBeGreaterThan(12_000_000);
    expect(threeYears.netSeverance).toBeLessThanOrEqual(threeYears.grossSeverance);
    expect(threeYears.netSeverance).toBeGreaterThan(0);
  });
});

describe('finance calculator (loan, savings, compound)', () => {
  it('handles 0% interest loan without NaN and amortizes standard loans cleanly', () => {
    const zeroRate = calculateLoan({
      principal: 12_000_000,
      annualRatePercent: 0,
      months: 12,
      method: 'equal_payment',
    });
    expect(zeroRate.totalInterest).toBe(0);
    expect(zeroRate.firstMonthPayment).toBe(1_000_000);
    expect(zeroRate.schedule[11].remainingBalance).toBe(0);

    const equalPay = calculateLoan({
      principal: 100_000_000,
      annualRatePercent: 4.5,
      months: 120,
      method: 'equal_payment',
    });
    const equalPrin = calculateLoan({
      principal: 100_000_000,
      annualRatePercent: 4.5,
      months: 120,
      method: 'equal_principal',
    });
    const bullet = calculateLoan({
      principal: 100_000_000,
      annualRatePercent: 4.5,
      months: 120,
      method: 'bullet',
    });

    expect(equalPrin.totalInterest).toBeLessThan(equalPay.totalInterest);
    expect(equalPay.totalInterest).toBeLessThan(bullet.totalInterest);
    expect(equalPay.schedule[119].remainingBalance).toBe(0);
    expect(equalPrin.schedule[119].remainingBalance).toBe(0);
    expect(bullet.schedule[119].remainingBalance).toBe(0);
  });

  it('calculates installment savings, deposits, and compound growth', () => {
    const deposit = calculateSavings({
      amount: 10_000_000,
      annualRatePercent: 3.5,
      months: 12,
      mode: 'deposit',
      taxType: 'normal_15_4',
    });
    expect(deposit.grossInterest).toBe(350_000);
    expect(deposit.taxAmount).toBe(53_900);
    expect(deposit.maturityAmount).toBe(10_296_100);

    const installment = calculateSavings({
      amount: 500_000,
      annualRatePercent: 4.0,
      months: 12,
      mode: 'installment',
      taxType: 'tax_free',
    });
    expect(installment.totalPrincipal).toBe(6_000_000);
    expect(installment.taxAmount).toBe(0);
    expect(installment.grossInterest).toBe(130_000);

    const compound = calculateCompound({
      initialAmount: 10_000_000,
      monthlyContribution: 500_000,
      annualRatePercent: 7,
      years: 10,
    });
    expect(compound.snapshots).toHaveLength(10);
    expect(compound.totalPrincipal).toBe(70_000_000);
    expect(compound.finalValue).toBeGreaterThan(100_000_000);
  });
});
