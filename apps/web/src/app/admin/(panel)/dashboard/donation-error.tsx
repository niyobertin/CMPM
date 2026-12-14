import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { PeriodFilter } from "@/components/admin/period-filter";
import type { DonationDashboardParams } from "./donation-params";

/** Keep the time filter available when donation data cannot be read. */
export function DonationError({ params }: { params: DonationDashboardParams }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Donation data could not be loaded."
        actions={<PeriodFilter params={params} />}
      />
      <Panel title="Unable to load donations">
        <p role="alert" className="text-body text-danger">
          Something went wrong while reading donations. Try again, or check that
          the API and database are available.
        </p>
      </Panel>
    </div>
  );
}
