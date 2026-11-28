export function calculateEmi(principal: number, annualRatePercent: number, months: number) {
  if (!Number.isFinite(principal) || principal <= 0
    || !Number.isFinite(annualRatePercent) || annualRatePercent < 0
    || !Number.isSafeInteger(months) || months <= 0) return null;

  const monthlyRate = annualRatePercent / 1_200;
  if (monthlyRate === 0) {
    return { monthlyPayment: principal / months, totalPayment: principal, totalInterest: 0 };
  }

  // expm1 avoids subtracting two nearly equal numbers when the rate is small.
  const discount = -Math.expm1(-months * Math.log1p(monthlyRate));
  const monthlyPayment = principal * (monthlyRate / discount);
  const totalPayment = monthlyPayment * months;
  if (!Number.isFinite(totalPayment)) return null;

  return { monthlyPayment, totalPayment, totalInterest: Math.max(0, totalPayment - principal) };
}
