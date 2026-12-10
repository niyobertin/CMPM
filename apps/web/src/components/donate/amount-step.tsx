import type { Frequency } from "@cmp/shared/enums";
import { currencies, currencyCodes, purposes, type Currency, type Purpose } from "@cmp/shared/donations/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { CampaignOption } from "@/content/donations";
import { CampaignCard } from "./campaign-card";
import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";
import { inputStyles } from "@/components/forms/field";
import { Select } from "@/components/ui/select";
import { Choice } from "./choice";

export type AmountState = {
  currency: Currency;
  frequency: Frequency;
  preset: number | null;
  custom: string;
  purpose: Purpose;
  campaign: string;
};

type AmountStepProps = {
  t: Dictionary["donation"];
  state: AmountState;
  update: (patch: Partial<AmountState>) => void;
  campaigns: CampaignOption[];
  format: (amount: number, currency: Currency) => string;
  error?: string;
  /** Hide the purpose choice (gifts for one child). */
  lockPurpose?: boolean;
};

export function AmountStep({ t, state, update, campaigns, format, error, lockPurpose }: AmountStepProps) {
  const limits = currencies[state.currency];
  const visiblePurposes = purposes.filter((purpose) => purpose !== "campaign" || campaigns.length > 0);
  return (
    <div className={spacing.formSectionSpace}>
      <div className={cn("grid sm:grid-cols-2", spacing.formGroupGap)}>
        <Group label={t.frequency}>
          {(["once", "monthly"] as const).map((frequency) => (
            <Choice key={frequency} name="frequency" value={frequency} checked={state.frequency === frequency} className="flex-1" radio borderless
              onChange={() => update(frequencyChanged(frequency))}>
              {t.frequencies[frequency]}
            </Choice>
          ))}
        </Group>
        <Group label={t.currency}>
          {currencyCodes.map((currency) => (
            <Choice key={currency} name="currency" value={currency} checked={state.currency === currency} className="flex-1" radio borderless
              onChange={() => update(currencyChanged(currency))}>
              {currency}
            </Choice>
          ))}
        </Group>
      </div>
      <Group label={t.amount} grid>
        {limits.presets.map((preset) => (
          <Choice key={preset} name="preset" value={String(preset)} checked={state.preset === preset} className="text-lg" radio borderless
            onChange={() => update({ preset, custom: "" })}>
            {format(preset, state.currency)}
          </Choice>
        ))}
      </Group>
      <label className="block">
        <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{t.otherAmount} ({state.currency})</span>
        <input type="number" inputMode="decimal" min={limits.min} max={limits.max} step={state.currency === "RWF" ? 1 : 0.01}
          value={state.custom} onChange={(e) => update({ custom: e.target.value, preset: null })} aria-invalid={Boolean(error) || undefined} className={inputStyles} />
        {error && <span role="alert" className="mt-1 block text-sm font-medium text-danger">{error}</span>}
      </label>
      {lockPurpose ? <input type="hidden" name="purpose" value="student" /> : (
        <div>
          <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{t.purpose}</span>
          <Select tone="site" name="purpose" value={state.purpose} onChange={(value) => update({ purpose: value as Purpose })} aria-label={t.purpose}
            options={visiblePurposes.map((purpose) => ({ value: purpose, label: t.purposes[purpose] }))} />
        </div>
      )}
      {state.purpose === "campaign" && (
        <div>
          <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{t.campaign}</span>
          <Select tone="site" name="campaign" value={state.campaign} onChange={(value) => update({ campaign: value })} placeholder={t.chooseCampaign} aria-label={t.campaign}
            invalid={!state.campaign && Boolean(error)} options={campaigns.map((campaign) => ({ value: campaign.slug, label: campaign.title }))} />
        </div>
      )}
      {state.purpose === "campaign" && <ChosenCampaign campaigns={campaigns} slug={state.campaign} t={t} />}
    </div>
  );
}

function ChosenCampaign({ campaigns, slug, t }: { campaigns: CampaignOption[]; slug: string; t: Dictionary["donation"] }) {
  const campaign = campaigns.find((c) => c.slug === slug);
  return campaign ? <CampaignCard campaign={campaign} t={t} /> : null;
}

/** Monthly gifts are card gifts in USD. */
function frequencyChanged(frequency: Frequency): Partial<AmountState> {
  return frequency === "monthly" ? { frequency, currency: "USD", preset: null } : { frequency };
}

/** Switching currency invalidates entered amounts; one-time gifts are the only RWF mode. */
function currencyChanged(currency: Currency): Partial<AmountState> {
  return {
    currency,
    custom: "",
    preset: null,
    ...(currency === "RWF" ? { frequency: "once" as const } : {}),
  };
}

function Group({ label, children, grid }: { label: string; children: React.ReactNode; grid?: boolean }) {
  return (
    <fieldset>
      <legend className={cn(spacing.formFieldMargin, "text-sm font-semibold text-ink-800")}>{label}</legend>
      <div className={cn(grid ? "grid grid-cols-2 sm:grid-cols-4" : "flex", spacing.formInlineGap)}>{children}</div>
    </fieldset>
  );
}
