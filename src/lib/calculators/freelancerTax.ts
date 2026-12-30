import { clampNumber, floor10 } from '../format';
import { calculateProgressiveIncomeTax } from './salary';

export type WithholdingMode = 'gross_to_net' | 'net_to_gross';

export interface WithholdingResult {
  mode: WithholdingMode;
  grossAmount: number;
  incomeTax: number; // 3.0%
  localIncomeTax: number; // 0.3%
  totalTax: number; // 3.3%
  netAmount: number;
}

export interface FreelancerRefundInput {
  annualRevenue: number;
  expenseRatePercent: number;
  dependents?: number;
  otherDeductions?: number;
}

export interface FreelancerRefundResult {
  annualRevenue: number;
  expenseRatePercent: number;
  necessaryExpenses: number;
  incomeAmount: number;
  personalDeduction: number;
  otherDeductions: number;
  taxBase: number;
  alreadyWithheld: number;
  calculatedIncomeTax: number;
  standardTaxCredit: number;
  finalIncomeTax: number;
  finalLocalTax: number;
  finalAnnualTax: number;
  estimatedRefund: number; // 양수: 예상 환급액, 음수: 예상 추가납부액
  isRefund: boolean;
}

export interface FreelancerTableRow {
  amount: number;
  forwardTax: number;
  forwardNet: number;
  reverseGrossForNet: number;
  reverseTax: number;
}

export const EXPENSE_RATE_PRESETS = [
  { label: 'IT 개발 · 디자인 · 마케팅 (인적용역 64.1%)', rate: 64.1 },
  { label: '강사 · 작가 · 번역 · 컨설팅 (60.0%)', rate: 60.0 },
  { label: '배달 · 대리운전 · 퀵서비스 (79.4%)', rate: 79.4 },
  { label: '보험설계사 · 방문판매 (75.0%)', rate: 75.0 },
] as const;

function computeForward(gross: number): { incomeTax: number; localIncomeTax: number; totalTax: number; netAmount: number } {
  const safeGross = Math.max(0, Math.round(gross));
  const incomeTax = floor10(safeGross * 0.03);
  const localIncomeTax = floor10(incomeTax * 0.1);
  const totalTax = incomeTax + localIncomeTax;
  const netAmount = Math.max(0, safeGross - totalTax);
  return { incomeTax, localIncomeTax, totalTax, netAmount };
}

export function calculateFreelancerWithholding(
  amount: number,
  mode: WithholdingMode = 'gross_to_net'
): WithholdingResult {
  const safeAmount = clampNumber(Math.round(amount), 0, 5_000_000_000);

  if (mode === 'gross_to_net') {
    const fwd = computeForward(safeAmount);
    return {
      mode,
      grossAmount: safeAmount,
      ...fwd,
    };
  }

  // net_to_gross: 목표 실수령액 이상이 입금되는 최소 세전 청구액 탐색
  if (safeAmount === 0) {
    return {
      mode,
      grossAmount: 0,
      incomeTax: 0,
      localIncomeTax: 0,
      totalTax: 0,
      netAmount: 0,
    };
  }

  const approxGross = Math.round(safeAmount / 0.967);

  let bestGross = approxGross;
  if (computeForward(approxGross).netAmount !== safeAmount) {
    let foundExact = false;
    for (let delta = 1; delta <= 40; delta++) {
      const upper = approxGross + delta;
      if (computeForward(upper).netAmount === safeAmount) {
        bestGross = upper;
        foundExact = true;
        break;
      }
      const lower = Math.max(0, approxGross - delta);
      if (computeForward(lower).netAmount === safeAmount) {
        bestGross = lower;
        foundExact = true;
        break;
      }
    }

    if (!foundExact) {
      for (let g = Math.max(0, approxGross - 40); g <= approxGross + 40; g++) {
        if (computeForward(g).netAmount >= safeAmount) {
          bestGross = g;
          break;
        }
      }
    }
  }

  const finalFwd = computeForward(bestGross);
  return {
    mode,
    grossAmount: bestGross,
    ...finalFwd,
  };
}

export function simulateFreelancerAnnualRefund(
  input: FreelancerRefundInput
): FreelancerRefundResult {
  const annualRevenue = clampNumber(Math.round(input.annualRevenue), 0, 2_000_000_000);
  const expenseRatePercent = clampNumber(input.expenseRatePercent, 0, 95);
  const dependents = clampNumber(Math.floor(input.dependents ?? 1), 1, 11);
  const otherDeductions = clampNumber(Math.round(input.otherDeductions ?? 0), 0, 500_000_000);

  const withheldIncome = floor10(annualRevenue * 0.03);
  const withheldLocal = floor10(withheldIncome * 0.1);
  const alreadyWithheld = withheldIncome + withheldLocal;

  const necessaryExpenses = Math.round(annualRevenue * (expenseRatePercent / 100));
  const incomeAmount = Math.max(0, annualRevenue - necessaryExpenses);
  const personalDeduction = dependents * 1_500_000;
  const taxBase = Math.max(0, incomeAmount - personalDeduction - otherDeductions);

  const calculatedIncomeTax = Math.round(calculateProgressiveIncomeTax(taxBase));
  const standardTaxCredit = taxBase > 0 ? 70_000 : 0;
  const finalIncomeTax = Math.max(0, floor10(calculatedIncomeTax - standardTaxCredit));
  const finalLocalTax = floor10(finalIncomeTax * 0.1);
  const finalAnnualTax = finalIncomeTax + finalLocalTax;

  const estimatedRefund = alreadyWithheld - finalAnnualTax;

  return {
    annualRevenue,
    expenseRatePercent,
    necessaryExpenses,
    incomeAmount,
    personalDeduction,
    otherDeductions,
    taxBase,
    alreadyWithheld,
    calculatedIncomeTax,
    standardTaxCredit,
    finalIncomeTax,
    finalLocalTax,
    finalAnnualTax,
    estimatedRefund,
    isRefund: estimatedRefund >= 0,
  };
}

export function generateFreelancerTable(): FreelancerTableRow[] {
  const amounts = [1_000_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000, 7_000_000, 10_000_000];
  return amounts.map((amount) => {
    const fwd = calculateFreelancerWithholding(amount, 'gross_to_net');
    const rev = calculateFreelancerWithholding(amount, 'net_to_gross');
    return {
      amount,
      forwardTax: fwd.totalTax,
      forwardNet: fwd.netAmount,
      reverseGrossForNet: rev.grossAmount,
      reverseTax: rev.totalTax,
    };
  });
}
