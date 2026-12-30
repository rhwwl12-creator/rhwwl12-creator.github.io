import { clampNumber } from '../format';

export interface AnnualLeaveInput {
  monthlyOrdinaryWage: number;
  monthlyStandardHours?: number; // 기본 209시간 (주 40시간)
  dailyWorkHours?: number; // 기본 8시간
  unusedDays: number;
  serviceYears: number; // 0 = 1년 미만 입사 첫해
  monthsWorkedFirstYear?: number; // 1년 미만 개근 개월 수 (1~11)
}

export interface AnnualLeaveResult {
  hourlyOrdinaryWage: number;
  dailyOrdinaryWage: number;
  unusedDays: number;
  totalLeaveAllowance: number;
  serviceYears: number;
  statutoryAnnualDays: number;
}

export interface AnnualLeaveTableRow {
  serviceYears: number;
  label: string;
  statutoryDays: number;
}

export function getStatutoryAnnualLeaveDays(
  serviceYears: number,
  monthsWorkedFirstYear = 11
): number {
  const safeYears = clampNumber(Math.floor(serviceYears), 0, 50);
  if (safeYears < 1) {
    return clampNumber(Math.floor(monthsWorkedFirstYear), 0, 11);
  }
  return Math.min(25, 15 + Math.floor((safeYears - 1) / 2));
}

export function calculateAnnualLeave(input: AnnualLeaveInput): AnnualLeaveResult {
  const monthlyOrdinaryWage = clampNumber(Math.round(input.monthlyOrdinaryWage), 0, 100_000_000);
  const monthlyStandardHours = clampNumber(input.monthlyStandardHours ?? 209, 1, 300);
  const dailyWorkHours = clampNumber(input.dailyWorkHours ?? 8, 1, 24);
  const unusedDays = clampNumber(input.unusedDays, 0, 60);
  const serviceYears = clampNumber(Math.floor(input.serviceYears), 0, 50);
  const monthsWorkedFirstYear = clampNumber(Math.floor(input.monthsWorkedFirstYear ?? 11), 0, 11);

  const exactHourly = monthlyOrdinaryWage / monthlyStandardHours;
  const hourlyOrdinaryWage = Math.round(exactHourly);
  const dailyOrdinaryWage = Math.round(exactHourly * dailyWorkHours);
  const totalLeaveAllowance = Math.round(dailyOrdinaryWage * unusedDays);
  const statutoryAnnualDays = getStatutoryAnnualLeaveDays(serviceYears, monthsWorkedFirstYear);

  return {
    hourlyOrdinaryWage,
    dailyOrdinaryWage,
    unusedDays,
    totalLeaveAllowance,
    serviceYears,
    statutoryAnnualDays,
  };
}

export function generateAnnualLeaveTable(): AnnualLeaveTableRow[] {
  const checkpoints = [0, 1, 2, 3, 5, 7, 9, 11, 15, 19, 21];
  return checkpoints.map((y) => ({
    serviceYears: y,
    label: y === 0 ? '1년 미만 (1개월 개근당 1일)' : `${y}년 차`,
    statutoryDays: getStatutoryAnnualLeaveDays(y, 11),
  }));
}
