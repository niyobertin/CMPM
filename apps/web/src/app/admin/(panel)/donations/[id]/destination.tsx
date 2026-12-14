import Link from "next/link";
import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import type { AdminEntry, DonationRow, StudentDetail } from "@/lib/api-types";

type DestinationProps = {
  donation: DonationRow;
  student: StudentDetail | null;
  campaign: AdminEntry | undefined;
};

/**
 * Where the money is meant to go: a named child, a campaign, or the general fund.
 * Shown on the donation page so staff never have to guess.
 */
export function Destination({ donation, student, campaign }: DestinationProps) {
  if (donation.studentId) {
    return (
      <span key="student">
        <Link
          href={`/admin/students/${donation.studentId}`}
          className="font-semibold text-brand-700 hover:underline"
        >
          {student ? student.fullName : "Student profile"}
        </Link>
        {student && (
          <span className="text-ink-500">
            {" "}
            · {student.className} · {student.school}
          </span>
        )}
      </span>
    );
  }
  if (donation.campaignSlug) {
    const title = campaign
      ? primaryText((campaign.data as { title?: LocalizedText }).title)
      : "";
    return (
      <span key="campaign">
        <Link
          href={
            campaign
              ? `/admin/content/campaigns/${campaign.id}`
              : `/admin/donations?campaign=${donation.campaignSlug}`
          }
          className="font-semibold text-brand-700 hover:underline"
        >
          {title || donation.campaignSlug}
        </Link>
        <span className="text-ink-500"> · campaign</span>
      </span>
    );
  }
  return <span key="fund">General fund (where most needed)</span>;
}
