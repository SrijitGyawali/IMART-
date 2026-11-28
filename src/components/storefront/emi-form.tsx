"use client";

import { useState } from "react";
import { calculateEmi } from "@/lib/storefront/emi";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "NPR",
  currencyDisplay: "code",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function EmiForm() {
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("");
  const [months, setMonths] = useState("");
  const hasInputs = principal !== "" && rate !== "" && months !== "";
  const estimate = hasInputs ? calculateEmi(Number(principal), Number(rate), Number(months)) : null;

  return (
    <div className="emi-layout">
      <div className="emi-fields contact-panel" role="group" aria-label="Loan inputs">
        <label htmlFor="emi-principal">Amount financed (NPR)</label>
        <input id="emi-principal" type="number" min="0.01" step="0.01" inputMode="decimal" value={principal} onChange={event => setPrincipal(event.target.value)} />
        <label htmlFor="emi-rate">Annual interest rate (%)</label>
        <input id="emi-rate" type="number" min="0" step="any" inputMode="decimal" value={rate} onChange={event => setRate(event.target.value)} />
        <label htmlFor="emi-months">Term in months</label>
        <input id="emi-months" type="number" min="1" step="1" inputMode="numeric" value={months} onChange={event => setMonths(event.target.value)} />
      </div>
      <section className="emi-results contact-panel" aria-label="Payment estimate" aria-live="polite" aria-atomic="true">
        <h2>Estimated payments</h2>
        {estimate ? (
          <dl>
            <div><dt>Monthly payment</dt><dd>{currency.format(estimate.monthlyPayment)}</dd></div>
            <div><dt>Total interest</dt><dd>{currency.format(estimate.totalInterest)}</dd></div>
            <div><dt>Total repayment</dt><dd>{currency.format(estimate.totalPayment)}</dd></div>
          </dl>
        ) : (
          <p>{hasInputs
            ? "Enter a positive amount, a non-negative annual rate and a term in whole months."
            : "Enter all three values to see an estimate. Enter 0 for the rate to model interest-free payments."}</p>
        )}
      </section>
    </div>
  );
}
