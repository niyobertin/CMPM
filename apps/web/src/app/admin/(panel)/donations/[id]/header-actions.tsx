"use client";

import { ChevronDown, ExternalLink, FileText, History, Mail, RefreshCw, Undo2, Pencil } from "lucide-react";
import { useState, useTransition } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { RowMenu, type RowMenuItem } from "@/components/admin/row-menu";
import { buttonStyles } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-store";
import type { DonorDonation } from "@/content/donation-view";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { changeDonationStatusAction, refundDonationAction, resendReceiptAction, verifyPaymentAction } from "../actions";
import { canChangeStatus, RefundModal, StatusModal } from "./action-modals";
import { DownloadReceiptButton } from "./download-receipt-button";

type Props = {
  id: string;
  reference: string;
  status: string;
  amount: string;
  receiptUrl: string;
  donorView: DonorDonation | null;
  t: Dictionary["donation"];
  locale: Locale;
  providerUrl: string | null;
  canRefund: boolean;
  canVerify: boolean;
  canWrite: boolean;
  canAudit: boolean;
};

const buttonClass = "h-8.5 px-3 text-caption";

/** The buttons above the summary. What shows depends on the payment's state and on what this person may do. */
export function HeaderActions(props: Props) {
  const { id, status, canWrite, canAudit, donorView, receiptUrl } = props;
  const [modal, setModal] = useState<"refund" | "status" | null>(null);
  const [, startTransition] = useTransition();
  const confirmed = status === "succeeded";

  const verify = () => startTransition(async () => {
    try {
      const { before, after } = await verifyPaymentAction(id);
      toast.success(before === after ? `Checked with the payment provider: still ${after}.` : `Updated from the payment provider: ${before} → ${after}.`);
    } catch {
      toast.error("We couldn't check the payment. Try again in a moment.");
    }
  });

  const items: RowMenuItem[] = [
    ...(props.providerUrl ? [{ label: "View in Stripe", icon: <ExternalLink className="size-4" aria-hidden />, href: props.providerUrl, external: true }] : []),
    ...(canWrite && props.canVerify ? [{ label: "Verify payment status", icon: <RefreshCw className="size-4" aria-hidden />, onSelect: verify }] : []),
    ...(canWrite && props.canRefund ? [{ label: "Issue refund", icon: <Undo2 className="size-4" aria-hidden />, onSelect: () => setModal("refund"), danger: true }] : []),
    ...(canWrite && canChangeStatus(status) ? [{ label: "Change status", icon: <Pencil className="size-4" aria-hidden />, onSelect: () => setModal("status") }] : []),
    ...(canAudit ? [{ label: "View audit history", icon: <History className="size-4" aria-hidden />, href: `/admin/audit?entityId=${id}` }] : []),
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {confirmed && donorView && (
        <>
          <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className={buttonStyles({ variant: "outline", className: buttonClass })}><FileText className="size-4" aria-hidden /> View receipt</a>
          <DownloadReceiptButton donation={donorView} t={props.t} locale={props.locale} className={buttonClass} />
        </>
      )}
      {confirmed && canWrite && (
        <ActionButton action={() => resendReceiptAction(id)} success="Receipt queued. The donor will get it shortly." variant="outline" className={buttonClass}><Mail className="size-4" aria-hidden /> Resend receipt</ActionButton>
      )}
      {items.length > 0 && (
        <RowMenu items={items} label="Donation actions" trigger={<span className={buttonStyles({ variant: "primary", className: buttonClass })}>Actions <ChevronDown className="size-4" aria-hidden /></span>} />
      )}
      <RefundModal open={modal === "refund"} onClose={() => setModal(null)} amount={props.amount} reference={props.reference} action={refundDonationAction.bind(null, id)} />
      <StatusModal open={modal === "status"} onClose={() => setModal(null)} status={status} action={changeDonationStatusAction.bind(null, id)} />
    </div>
  );
}
