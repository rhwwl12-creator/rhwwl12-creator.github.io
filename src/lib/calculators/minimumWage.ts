import { clampNumber, floor10 } from '../format';
import { STATUTORY_RATES, type TaxYear } from './salary';

export type PartTimeTaxOption = 'none' | 'freelancer_3_3' | 'four_insurances';
export type WeeksCalculationMode = 'standard' | 'four_weeks';

export interface MinimumWageInput {
  year?: TaxYear;
  hourlyWage: number;
  dailyHours: number;
  weeklyDays: number;
  includeWeeklyHolidayPay?: boolean;
  taxOption?: PartTimeTaxOption;
  weeksMode?: WeeksCalculationMode;
}

export interface MinimumWageResult {
  year: TaxYear;
  statutoryMinHourlyWage: number;
  statutoryMinMonthlyWage: number;
  hourlyWage: number;
  isBelowMinimumWage: boolean;
  shortfallPerHour: number;
  weeklyWorkHours: number;
  isEligibleForWeeklyHoliday: boolean;
  weeklyHolidayHours: number;
  monthlyRecognizedHours: number;
  dailyPay: number;
  weeklyBasePay: number;
  weeklyHolidayPay: number;
  weeklyTotalPay: number;
  monthlyGrossPay: number;
  deductionAmount: number;
  monthlyNetPay: number;
  effectiveHourlyWithHoliday: number;
}

export interface WeeklyHoursTableRow {
  weeklyWorkHours: number;
  weeklyHolidayHours: number;
  monthlyRecognizedHours: number;
  weeklyHolidayPay: number;
  monthlyGrossPay: number;
}

const STANDARD_WEEKS_PER_MONTH = 365 / 7 / 12; // 약 4.345238주 -> 주 48시간 시 208.57 -> 209시간

export function calculateMinimumWagePay(input: MinimumWageInput): MinimumWageResult {
  const year: TaxYear = input.year === 2026 ? 2026 : 2027;
  const rates = STATUTORY_RATES[year];

  const hourlyWage = clampNumber(Math.round(input.hourlyWage), 0, 1_000_000);
  const dailyHours = clampNumber(input.dailyHours, 0, 24);
  const weeklyDays = clampNumber(input.weeklyDays, 0, 7);
  const includeWeeklyHolidayPay = input.includeWeeklyHolidayPay ?? true;
  const taxOption: PartTimeTaxOption = input.taxOption ?? 'none';
  const weeksMode: WeeksCalculationMode = input.weeksMode ?? 'standard';

  const weeklyWorkHours = Number((dailyHours * weeklyDays).toFixed(2));
  const isEligibleForWeeklyHoliday = weeklyWorkHours >= 15;
  const weeklyHolidayHours =
    includeWeeklyHolidayPay && isEligibleForWeeklyHoliday
      ? Number(((Math.min(weeklyWorkHours, 40) / 40) * 8).toFixed(2))
      : 0;

  const monthlyRecognizedHours =
    weeksMode === 'four_weeks'
      ? Number(((weeklyWorkHours + weeklyHolidayHours) * 4).toFixed(2))
      : Math.round((weeklyWorkHours + weeklyHolidayHours) * STANDARD_WEEKS_PER_MONTH);

  const dailyPay = Math.round(hourlyWage * dailyHours);
  const weeklyBasePay = Math.round(hourlyWage * weeklyWorkHours);
  const weeklyHolidayPay = Math.round(hourlyWage * weeklyHolidayHours);
  const weeklyTotalPay = weeklyBasePay + weeklyHolidayPay;
  const monthlyGrossPay = Math.round(hourlyWage * monthlyRecognizedHours);

  let deductionAmount = 0;
  if (taxOption === 'freelancer_3_3') {
    const incomeTax = floor10(monthlyGrossPay * 0.03);
    const localTax = floor10(incomeTax * 0.1);
    deductionAmount = incomeTax + localTax;
  } else if (taxOption === 'four_insurances' && monthlyGrossPay > 0) {
    const pensionBase = clampNumber(
      Math.floor(monthlyGrossPay / 1000) * 1000,
      rates.pensionMinBase,
      rates.pensionMaxBase
    );
    const pension = floor10(pensionBase * rates.pensionEmployeeRate);
    const health = floor10(monthlyGrossPay * rates.healthEmployeeRate);
    const ltc = floor10(health * rates.longTermCareRate);
    const employment = floor10(monthlyGrossPay * rates.employmentEmployeeRate);
    deductionAmount = pension + health + ltc + employment;
  }

  const monthlyNetPay = Math.max(0, monthlyGrossPay - deductionAmount);
  const isBelowMinimumWage = hourlyWage < rates.minHourlyWage;
  const shortfallPerHour = isBelowMinimumWage ? rates.minHourlyWage - hourlyWage : 0;
  const effectiveHourlyWithHoliday =
    weeklyWorkHours > 0 ? Math.round(weeklyTotalPay / weeklyWorkHours) : hourlyWage;

  return {
    year,
    statutoryMinHourlyWage: rates.minHourlyWage,
    statutoryMinMonthlyWage: rates.minMonthlyWage,
    hourlyWage,
    isBelowMinimumWage,
    shortfallPerHour,
    weeklyWorkHours,
    isEligibleForWeeklyHoliday,
    weeklyHolidayHours,
    monthlyRecognizedHours,
    dailyPay,
    weeklyBasePay,
    weeklyHolidayPay,
    weeklyTotalPay,
    monthlyGrossPay,
    deductionAmount,
    monthlyNetPay,
    effectiveHourlyWithHoliday,
  };
}

export function generateWeeklyHoursTable(year: TaxYear = 2027): WeeklyHoursTableRow[] {
  const minHourly = STATUTORY_RATES[year].minHourlyWage;
  const presets = [15, 20, 25, 30, 35, 40];

  return presets.map((hours) => {
    const res = calculateMinimumWagePay({
      year,
      hourlyWage: minHourly,
      dailyHours: hours / 5,
      weeklyDays: 5,
      includeWeeklyHolidayPay: true,
      taxOption: 'none',
      weeksMode: 'standard',
    });
    return {
      weeklyWorkHours: hours,
      weeklyHolidayHours: res.weeklyHolidayHours,
      monthlyRecognizedHours: res.monthlyRecognizedHours,
      weeklyHolidayPay: res.weeklyHolidayPay,
      monthlyGrossPay: res.monthlyGrossPay,
    };
  });
}
