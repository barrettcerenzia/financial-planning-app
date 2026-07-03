// 2026 Federal Tax Brackets (Single Filer)
const BRACKETS_2026 = [
  { upTo: 12400, rate: 0.10 },
  { upTo: 50400, rate: 0.12 },
  { upTo: 105200, rate: 0.22 },
  { upTo: 200200, rate: 0.24 },
  { upTo: 253600, rate: 0.32 },
  { upTo: 640600, rate: 0.35 },
  { upTo: Infinity, rate: 0.37 },
];

const STANDARD_DEDUCTION_2026 = 16100;
const SOCIAL_SECURITY_RATE = 0.062;
const SOCIAL_SECURITY_WAGE_CAP = 176100; // 2026 estimate
const MEDICARE_RATE = 0.0145;

export function calculateFederalTax(taxableIncome) {
  if (taxableIncome <= 0) return 0;
  let tax = 0;
  let lastCap = 0;
  for (const bracket of BRACKETS_2026) {
    if (taxableIncome > lastCap) {
      const taxableInBracket = Math.min(taxableIncome, bracket.upTo) - lastCap;
      tax += taxableInBracket * bracket.rate;
      lastCap = bracket.upTo;
    } else {
      break;
    }
  }
  return tax;
}

export function calculateFICA(grossIncome) {
  const socialSecurity = Math.min(grossIncome, SOCIAL_SECURITY_WAGE_CAP) * SOCIAL_SECURITY_RATE;
  const medicare = grossIncome * MEDICARE_RATE;
  return { socialSecurity, medicare, total: socialSecurity + medicare };
}

export function calculatePaycheck({ grossIncome, pretax401k = 0, pretaxHSA = 0, pretaxInsurance = 0, stateTaxRate = 0 }) {
  const totalPretax = pretax401k + pretaxHSA + pretaxInsurance;
  const fica = calculateFICA(grossIncome); // FICA is calculated on gross minus only 401k/HSA in reality, simplified here as gross
  const taxableIncome = Math.max(0, grossIncome - totalPretax - STANDARD_DEDUCTION_2026);
  const federalTax = calculateFederalTax(taxableIncome);
  const stateTax = grossIncome * stateTaxRate;

  const takeHome = grossIncome - totalPretax - federalTax - fica.total - stateTax;

  return {
    grossIncome,
    totalPretax,
    taxableIncome,
    federalTax,
    fica,
    stateTax,
    takeHome,
    effectiveRate: grossIncome > 0 ? ((federalTax + fica.total + stateTax) / grossIncome) * 100 : 0,
  };
}
