"use client";

import { Heart } from "lucide-react";
import { Suspense, useState } from "react";
import type { PaymentMethod } from "@cmp/shared/enums";
import type { MomoCountryStatus } from "@cmp/shared/donations/countries";
import type { Dictionary } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { DonationWizard } from "@/components/donate/donation-wizard";

type SponsorChildButtonProps = {
  t: Dictionary["donation"];
  methods: PaymentMethod[];
  countries: MomoCountryStatus[];
  studentId: string;
  /** The child's monthly amount in USD cents: the gift is fixed to it (no amount choices). */
  amountMinor: number;
  /** "Sponsor Aline" — used for the button and the dialog title. */
  label: string;
  description: string;
};

/** The child's main call to action: opens the gift form for that child's fixed monthly amount. */
export function SponsorChildButton({ t, methods, countries, studentId, amountMinor, label, description }: SponsorChildButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="donate" size="lg" onClick={() => setIsOpen(true)} className="w-full">
        <Heart className="size-5" aria-hidden />
        {label}
      </Button>
      <Modal open={isOpen} onClose={() => setIsOpen(false)} title={label} description={description} size="lg">
        <Suspense>
          <DonationWizard t={t} methods={methods} countries={countries} campaigns={[]} studentId={studentId} fixedAmountUsd={amountMinor} bare />
        </Suspense>
      </Modal>
    </>
  );
}
