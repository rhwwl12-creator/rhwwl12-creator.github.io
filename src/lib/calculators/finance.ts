import { clampNumber } from '../format';

export type LoanMethod = 'equal_payment' | 'equal_principal' | 'bullet';
export type SavingsMode = 'installment' | 'deposit';
export type InterestTaxType = 'normal_15_4' | 'preferential_9_5' | 'tax_free';

export interface LoanInput {
  principal: number;
  annualRatePercent: number;
  months: number;
  graceMonths?: number;
  method: LoanMethod;
}

export interface LoanScheduleRow {
  month: number;
  payment: number;
  principalPart: number;
  interestPart: number;
  remainingBalance: number;
}

export interface LoanResult {
  principal: number;
  annualRatePercent: number;
  months: number;
  graceMonths: number;
  method: LoanMethod;
  firstMonthPayment: number;
  maxMonthPayment: number;
  averageMonthlyPayment: number;
  totalInterest: number;
  totalPayment: number;
  schedule: LoanScheduleRow[];
}

export interface SavingsInput {
  amount: number; // 적금: 월 납입액 / 예금: 거치 원금
  annualRatePercent: number;
  months: number;
  mode: SavingsMode;
  taxType: InterestTaxType;
}

export interface SavingsResult {
  mode: SavingsMode;
  taxType: InterestTaxType;
  taxRatePercent: number;
  totalPrincipal: number;
  grossInterest: number;
  taxAmount: number;
  netInterest: number;
  maturityAmount: number;
}

export interface CompoundInput {
  initialAmount: number;
  monthlyContribution: number;
  annualRatePercent: number;
  years: number;
}

export interface CompoundYearSnapshot {
  year: number;
  totalPrincipal: number;
  totalValue: number;
  totalProfit: number;
}

export interface CompoundResult {
  initialAmount: number;
  monthlyContribution: number;
  annualRatePercent: number;
  years: number;
  totalPrincipal: number;
  finalValue: number;
  totalProfit: number;
  returnPercent: number;
  snapshots: CompoundYearSnapshot[];
}

export function calculateLoan(input: LoanInput): LoanResult {
  const principal = clampNumber(Math.round(input.principal), 0, 50_000_000_000);
  const annualRatePercent = clampNumber(input.annualRatePercent, 0, 100);
  const months = clampNumber(Math.floor(input.months), 1, 600);
  const graceMonths = clampNumber(Math.floor(input.graceMonths ?? 0), 0, Math.max(0, months - 1));
  const method = input.method;

  const monthlyRate = annualRatePercent / 100 / 12;
  const repayMonths = months - graceMonths;

  const schedule: LoanScheduleRow[] = [];
  let remaining = principal;
  let totalInterest = 0;

  let fixedMonthlyPayment = 0;
  if (method === 'equal_payment') {
    if (monthlyRate === 0) {
      fixedMonthlyPayment = principal / repayMonths;
    } else {
      const factor = Math.pow(1 + monthlyRate, repayMonths);
      fixedMonthlyPayment = (principal * monthlyRate * factor) / (factor - 1);
    }
  }

  const fixedMonthlyPrincipal = principal / repayMonths;

  for (let m = 1; m <= months; m++) {
    const interestPart = Math.round(remaining * monthlyRate);
    let principalPart = 0;

    if (m <= graceMonths) {
      principalPart = 0;
    } else if (method === 'bullet') {
      principalPart = m === months ? remaining : 0;
    } else if (method === 'equal_principal') {
      principalPart = m === months ? remaining : Math.min(remaining, Math.round(fixedMonthlyPrincipal));
    } else {
      // equal_payment
      if (m === months) {
        principalPart = remaining;
      } else {
        principalPart = Math.min(
          remaining,
          Math.max(0, Math.round(fixedMonthlyPayment) - interestPart)
        );
      }
    }

    const payment = principalPart + interestPart;
    remaining = Math.max(0, remaining - principalPart);
    totalInterest += interestPart;

    schedule.push({
      month: m,
      payment,
      principalPart,
      interestPart,
      remainingBalance: remaining,
    });
  }

  const totalPayment = principal + totalInterest;
  const firstMonthPayment = schedule[0]?.payment ?? 0;
  const maxMonthPayment = schedule.reduce((acc, row) => Math.max(acc, row.payment), 0);
  const averageMonthlyPayment = Math.round(totalPayment / months);

  return {
    principal,
    annualRatePercent,
    months,
    graceMonths,
    method,
    firstMonthPayment,
    maxMonthPayment,
    averageMonthlyPayment,
    totalInterest,
    totalPayment,
    schedule,
  };
}

export function calculateSavings(input: SavingsInput): SavingsResult {
  const amount = clampNumber(Math.round(input.amount), 0, 50_000_000_000);
  const annualRatePercent = clampNumber(input.annualRatePercent, 0, 100);
  const months = clampNumber(Math.floor(input.months), 1, 600);
  const mode = input.mode;
  const taxType = input.taxType;

  const rate = annualRatePercent / 100;
  const taxRate =
    taxType === 'tax_free' ? 0 : taxType === 'preferential_9_5' ? 0.095 : 0.154;

  let totalPrincipal = 0;
  let grossInterest = 0;

  if (mode === 'installment') {
    totalPrincipal = amount * months;
    // 국내 은행 정기적금 표준 월 단리 산식
    grossInterest = Math.round(amount * ((months * (months + 1)) / 2) * (rate / 12));
  } else {
    totalPrincipal = amount;
    grossInterest = Math.round(amount * rate * (months / 12));
  }

  const taxAmount = Math.floor(grossInterest * taxRate);
  const netInterest = Math.max(0, grossInterest - taxAmount);
  const maturityAmount = totalPrincipal + netInterest;

  return {
    mode,
    taxType,
    taxRatePercent: Number((taxRate * 100).toFixed(1)),
    totalPrincipal,
    grossInterest,
    taxAmount,
    netInterest,
    maturityAmount,
  };
}

export function calculateCompound(input: CompoundInput): CompoundResult {
  const initialAmount = clampNumber(Math.round(input.initialAmount), 0, 50_000_000_000);
  const monthlyContribution = clampNumber(Math.round(input.monthlyContribution), 0, 1_000_000_000);
  const annualRatePercent = clampNumber(input.annualRatePercent, 0, 100);
  const years = clampNumber(Math.floor(input.years), 1, 50);

  const monthlyRate = annualRatePercent / 100 / 12;
  let value = initialAmount;
  let principal = initialAmount;

  const snapshots: CompoundYearSnapshot[] = [];

  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      value = value * (1 + monthlyRate) + monthlyContribution;
      principal += monthlyContribution;
    }
    const roundedValue = Math.round(value);
    snapshots.push({
      year: y,
      totalPrincipal: principal,
      totalValue: roundedValue,
      totalProfit: Math.max(0, roundedValue - principal),
    });
  }

  const finalValue = Math.round(value);
  const totalProfit = Math.max(0, finalValue - principal);
  const returnPercent = principal > 0 ? (totalProfit / principal) * 100 : 0;

  return {
    initialAmount,
    monthlyContribution,
    annualRatePercent,
    years,
    totalPrincipal: principal,
    finalValue,
    totalProfit,
    returnPercent,
    snapshots,
  };
}
