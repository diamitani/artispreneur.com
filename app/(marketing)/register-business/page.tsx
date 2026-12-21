import RegisterWizard from "@/components/register-business/RegisterWizard";
import MarketplaceCatalog from "@/components/register-business/MarketplaceCatalog";
import { pageMetadata } from "@/lib/seo/site";
import "@/components/register-business/register-wizard.css";

export const metadata = pageMetadata({
  title: "Register Your Business Today · Artispreneur",
  absoluteTitle: true,
  description: "Free EIN guided setup and P.R.O. guide. Answer once, grant permissions, go guided beside the official site or let the browser fill the form and stop for your review.",
  path: "/register-business",
});

export default function RegisterBusinessPage() {
  return (
    <>
      <RegisterWizard />
      <section className="rw" style={{ paddingTop: 0 }} aria-label="Marketplace services">
        <div className="wrap">
          <h2 style={{ fontSize: 40, textTransform: "uppercase" }}>Every workflow is a service</h2>
          <p className="lede">Free flagship setup first. Paid agent runs are flat per outcome, buyable one at a time with no subscription. Subscribers are never charged twice for included runs.</p>
          <MarketplaceCatalog />
        </div>
      </section>
    </>
  );
}
