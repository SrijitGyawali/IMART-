import { ContentPage } from "@/components/storefront/content-page";
import { EmiForm } from "@/components/storefront/emi-form";

export const metadata = { title: "EMI calculator" };

export default function EmiCalculatorPage() {
  return (
    <ContentPage title="EMI calculator" description="Estimate monthly instalments using your own amount, annual interest rate and repayment term.">
      <EmiForm />
      <div className="content-prose">
        <p>This illustrative estimate uses equal monthly payments and interest on the remaining balance. It excludes fees and charges. It does not constitute a financing offer.</p>
      </div>
    </ContentPage>
  );
}
