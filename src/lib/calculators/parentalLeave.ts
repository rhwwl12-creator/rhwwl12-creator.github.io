import { clampNumber } from '../format';

export type ParentalLeaveScheme = 'general' | 'parent_6_plus_6';

export interface ParentalLeaveInput {
  monthlyOrdinaryWage: number;
  months: number; // 1..18
  scheme: ParentalLeaveScheme;
}

export interface ParentalLeaveMonthRow {
  month: number;
  ratePercent: number;
  cap: number;
  payout: number;
}

export interface ParentalLeaveResult {
  scheme: ParentalLeaveScheme;
  monthlyOrdinaryWage: number;
  months: number;
  firstMonthPayout: number;
  averageMonthlyPayout: number;
  totalPayout: number;
  monthlySchedule: ParentalLeaveMonthRow[];
}

const FLOOR_MONTHLY = 700_000;
const SIX_PLUS_SIX_CAPS = [2_500_000, 2_500_000, 3_000_000, 3_500_000, 4_000_000, 4_500_000];

export function calculateParentalLeave(input: ParentalLeaveInput): ParentalLeaveResult {
  const wage = clampNumber(Math.round(input.monthlyOrdinaryWage), 0, 100_000_000);
  const months = clampNumber(Math.floor(input.months), 1, 18);
  const scheme = input.scheme;

  const monthlySchedule: ParentalLeaveMonthRow[] = [];

  for (let m = 1; m <= months; m++) {
    let ratePercent = 80;
    let cap = 1_600_000;

    if (scheme === 'parent_6_plus_6') {
      if (m <= 6) {
        ratePercent = 100;
        cap = SIX_PLUS_SIX_CAPS[m - 1];
      }
    } else {
      if (m <= 3) {
        ratePercent = 100;
        cap = 2_500_000;
      } else if (m <= 6) {
        ratePercent = 100;
        cap = 2_000_000;
      }
    }

    let payout = 0;
    if (wage > 0) {
      const raw = Math.round(wage * (ratePercent / 100));
      const floor = Math.min(wage, FLOOR_MONTHLY);
      payout = clampNumber(raw, floor, cap);
    }

    monthlySchedule.push({
      month: m,
      ratePercent,
      cap,
      payout,
    });
  }

  const totalPayout = monthlySchedule.reduce((sum, row) => sum + row.payout, 0);
  const firstMonthPayout = monthlySchedule[0]?.payout ?? 0;
  const averageMonthlyPayout = Math.round(totalPayout / months);

  return {
    scheme,
    monthlyOrdinaryWage: wage,
    months,
    firstMonthPayout,
    averageMonthlyPayout,
    totalPayout,
    monthlySchedule,
  };
}
