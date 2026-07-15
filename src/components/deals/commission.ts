export interface CommissionInputs {
  unitPrice: number;
  devRate: number;
  coBrokerSplit: number;
  cwtEnabled: boolean;
  cwtRate: number;
  vatLiable: boolean;
}

export interface CommissionResult {
  grossCommission: number;
  coBrokerShare: number;
  agentGross: number;
  cwtDeduction: number;
  vatDeduction: number;
  agentNet: number;
  totalDeductions: number;
  effRate: number;
}

/** Calculation order is fixed: gross → co-broker → CWT → VAT = net. Never reorder. */
export function computeCommission({
  unitPrice, devRate, coBrokerSplit, cwtEnabled, cwtRate, vatLiable,
}: CommissionInputs): CommissionResult {
  const grossCommission = unitPrice * (devRate / 100);
  const coBrokerShare   = grossCommission * (coBrokerSplit / 100);
  const agentGross      = grossCommission - coBrokerShare;
  const cwtDeduction    = cwtEnabled ? agentGross * (cwtRate / 100) : 0;
  const afterCwt        = agentGross - cwtDeduction;
  const vatDeduction    = vatLiable ? afterCwt * (0.12 / 1.12) : 0;
  const agentNet        = afterCwt - vatDeduction;
  const totalDeductions = coBrokerShare + cwtDeduction + vatDeduction;
  const effRate         = grossCommission > 0 ? Math.round((totalDeductions / grossCommission) * 100) : 0;
  return { grossCommission, coBrokerShare, agentGross, cwtDeduction, vatDeduction, agentNet, totalDeductions, effRate };
}
