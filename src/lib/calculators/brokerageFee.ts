import { clampNumber } from '../format';

export type PropertyType = 'housing' | 'officetel' | 'commercial';
export type DealType = 'sale' | 'jeonse' | 'monthly_rent';
export type VatOption = 'general_10' | 'simplified_4' | 'none';

export interface BrokerageFeeInput {
  propertyType: PropertyType;
  dealType: DealType;
  amount: number; // 매매가 또는 보증금
  monthlyRent?: number; // 월세
  vatOption?: VatOption;
}

export interface BrokerageFeeResult {
  transactionBase: number;
  used70Multiplier: boolean;
  appliedRatePercent: number;
  statutoryCap: number | null;
  maxBrokerageFee: number;
  vatRatePercent: number;
  vatAmount: number;
  totalWithVat: number;
}

export interface BrokerageTableRow {
  price: number;
  saleRate: number;
  saleFee: number;
  jeonseRate: number;
  jeonseFee: number;
}

function getHousingSaleBracket(base: number): { rate: number; cap: number | null } {
  if (base < 50_000_000) return { rate: 0.6, cap: 250_000 };
  if (base < 200_000_000) return { rate: 0.5, cap: 800_000 };
  if (base < 900_000_000) return { rate: 0.4, cap: null };
  if (base < 1_200_000_000) return { rate: 0.5, cap: null };
  if (base < 1_500_000_000) return { rate: 0.6, cap: null };
  return { rate: 0.7, cap: null };
}

function getHousingLeaseBracket(base: number): { rate: number; cap: number | null } {
  if (base < 50_000_000) return { rate: 0.5, cap: 200_000 };
  if (base < 100_000_000) return { rate: 0.4, cap: 300_000 };
  if (base < 600_000_000) return { rate: 0.3, cap: null };
  if (base < 1_200_000_000) return { rate: 0.4, cap: null };
  if (base < 1_500_000_000) return { rate: 0.5, cap: null };
  return { rate: 0.6, cap: null };
}

export function calculateBrokerageFee(input: BrokerageFeeInput): BrokerageFeeResult {
  const amount = clampNumber(Math.round(input.amount), 0, 100_000_000_000);
  const monthlyRent = clampNumber(Math.round(input.monthlyRent ?? 0), 0, 100_000_000);
  const vatOption: VatOption = input.vatOption ?? 'general_10';

  let transactionBase = amount;
  let used70Multiplier = false;

  if (input.dealType === 'monthly_rent') {
    const base100 = amount + monthlyRent * 100;
    if (base100 < 50_000_000) {
      transactionBase = amount + monthlyRent * 70;
      used70Multiplier = true;
    } else {
      transactionBase = base100;
    }
  }

  let appliedRatePercent = 0.4;
  let statutoryCap: number | null = null;

  if (input.propertyType === 'housing') {
    const bracket =
      input.dealType === 'sale'
        ? getHousingSaleBracket(transactionBase)
        : getHousingLeaseBracket(transactionBase);
    appliedRatePercent = bracket.rate;
    statutoryCap = bracket.cap;
  } else if (input.propertyType === 'officetel') {
    appliedRatePercent = input.dealType === 'sale' ? 0.5 : 0.4;
    statutoryCap = null;
  } else {
    appliedRatePercent = 0.9;
    statutoryCap = null;
  }

  const rawFee = Math.floor(transactionBase * (appliedRatePercent / 100));
  const maxBrokerageFee = statutoryCap !== null ? Math.min(rawFee, statutoryCap) : rawFee;

  const vatRatePercent = vatOption === 'general_10' ? 10 : vatOption === 'simplified_4' ? 4 : 0;
  const vatAmount = Math.floor(maxBrokerageFee * (vatRatePercent / 100));
  const totalWithVat = maxBrokerageFee + vatAmount;

  return {
    transactionBase,
    used70Multiplier,
    appliedRatePercent,
    statutoryCap,
    maxBrokerageFee,
    vatRatePercent,
    vatAmount,
    totalWithVat,
  };
}

export function generateBrokerageTable(): BrokerageTableRow[] {
  const prices = [
    100_000_000, 200_000_000, 300_000_000, 500_000_000, 800_000_000, 1_000_000_000, 1_500_000_000,
    2_000_000_000,
  ];
  return prices.map((price) => {
    const sale = calculateBrokerageFee({
      propertyType: 'housing',
      dealType: 'sale',
      amount: price,
      vatOption: 'none',
    });
    const jeonse = calculateBrokerageFee({
      propertyType: 'housing',
      dealType: 'jeonse',
      amount: price,
      vatOption: 'none',
    });
    return {
      price,
      saleRate: sale.appliedRatePercent,
      saleFee: sale.maxBrokerageFee,
      jeonseRate: jeonse.appliedRatePercent,
      jeonseFee: jeonse.maxBrokerageFee,
    };
  });
}
