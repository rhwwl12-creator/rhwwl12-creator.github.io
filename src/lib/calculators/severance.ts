import { clampNumber, floor10 } from '../format';
import { calculateProgressiveIncomeTax } from './salary';

export interface SeveranceInput {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (퇴사일: 마지막 근무일 다음날 기준)
  last3MonthsSalaryTotal: number;
  annualBonus?: number;
  annualLeaveAllowance?: number;
  last3MonthsDays?: number;
}

export interface SeveranceResult {
  employmentDays: number;
  serviceYears: number;
  isEligible: boolean;
  last3MonthsDays: number;
  dailyAverageWage: number;
  grossSeverance: number;
  serviceYearDeduction: number;
  convertedSalary: number;
  convertedDeduction: number;
  retirementIncomeTax: number;
  retirementLocalTax: number;
  totalRetirementTax: number;
  netSeverance: number;
}

function parseIsoUtc(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  return Number.isFinite(utc) ? utc : null;
}

export function calculateDaysBetween(startDate: string, endDate: string): number {
  const start = parseIsoUtc(startDate);
  const end = parseIsoUtc(endDate);
  if (start === null || end === null || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}

/**
 * 퇴직일 직전 3개월 달력 일수 추정 (보통 89~92일)
 */
export function estimateLast3MonthsDays(endDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(endDate.trim());
  if (!match) return 91;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const endUtc = Date.UTC(year, month - 1, day);
  const start3MUtc = Date.UTC(year, month - 4, day);
  const diff = Math.round((endUtc - start3MUtc) / 86_400_000);
  return clampNumber(diff, 88, 93);
}

export function calculateSeverance(input: SeveranceInput): SeveranceResult {
  const employmentDays = calculateDaysBetween(input.startDate, input.endDate);
  const isEligible = employmentDays >= 365;
  const serviceYears = employmentDays > 0 ? Math.max(1, Math.ceil(employmentDays / 365)) : 1;

  const last3MonthsDays = clampNumber(
    Math.round(input.last3MonthsDays ?? estimateLast3MonthsDays(input.endDate)),
    88,
    93
  );
  const salary3M = clampNumber(Math.round(input.last3MonthsSalaryTotal), 0, 5_000_000_000);
  const annualBonus = clampNumber(Math.round(input.annualBonus ?? 0), 0, 5_000_000_000);
  const annualLeaveAllowance = clampNumber(
    Math.round(input.annualLeaveAllowance ?? 0),
    0,
    1_000_000_000
  );

  const total3MWage = salary3M + annualBonus * (3 / 12) + annualLeaveAllowance * (3 / 12);
  const dailyAverageWage = total3MWage / last3MonthsDays;
  const grossSeverance =
    employmentDays > 0 ? Math.round(dailyAverageWage * 30 * (employmentDays / 365)) : 0;

  // 근속연수공제 (2023년 개정 이후 현행 공제액)
  let serviceYearDeduction = 0;
  if (serviceYears <= 5) {
    serviceYearDeduction = 1_000_000 * serviceYears;
  } else if (serviceYears <= 10) {
    serviceYearDeduction = 5_000_000 + 2_000_000 * (serviceYears - 5);
  } else if (serviceYears <= 20) {
    serviceYearDeduction = 15_000_000 + 2_500_000 * (serviceYears - 10);
  } else {
    serviceYearDeduction = 40_000_000 + 3_000_000 * (serviceYears - 20);
  }

  // 환산급여 및 환산급여공제
  const convertedSalary = Math.max(0, ((grossSeverance - serviceYearDeduction) * 12) / serviceYears);
  let convertedDeduction = 0;
  if (convertedSalary <= 8_000_000) {
    convertedDeduction = convertedSalary;
  } else if (convertedSalary <= 70_000_000) {
    convertedDeduction = 8_000_000 + (convertedSalary - 8_000_000) * 0.6;
  } else if (convertedSalary <= 100_000_000) {
    convertedDeduction = 45_200_000 + (convertedSalary - 70_000_000) * 0.55;
  } else if (convertedSalary <= 300_000_000) {
    convertedDeduction = 61_700_000 + (convertedSalary - 100_000_000) * 0.45;
  } else {
    convertedDeduction = 151_700_000 + (convertedSalary - 300_000_000) * 0.35;
  }

  const convertedTaxBase = Math.max(0, convertedSalary - convertedDeduction);
  const convertedAnnualTax = calculateProgressiveIncomeTax(convertedTaxBase);

  const retirementIncomeTax = floor10((convertedAnnualTax / 12) * serviceYears);
  const retirementLocalTax = floor10(retirementIncomeTax * 0.1);
  const totalRetirementTax = retirementIncomeTax + retirementLocalTax;
  const netSeverance = Math.max(0, grossSeverance - totalRetirementTax);

  return {
    employmentDays,
    serviceYears,
    isEligible,
    last3MonthsDays,
    dailyAverageWage: Math.round(dailyAverageWage),
    grossSeverance,
    serviceYearDeduction,
    convertedSalary: Math.round(convertedSalary),
    convertedDeduction: Math.round(convertedDeduction),
    retirementIncomeTax,
    retirementLocalTax,
    totalRetirementTax,
    netSeverance,
  };
}
