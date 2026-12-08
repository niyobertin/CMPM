import type { Frequency } from "@cmp/shared/enums";
import { currencies, currencyCodes, purposes, type Currency, type Purpose } from "@cmp/shared/donations/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { inputStyles } from "@/components/forms/field";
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
  campaigns: { slug: string; title: string }[];
  format: (amount: number, currency: Currency) => string;
  error?: string;
  /** Hide the purpose choice (gifts for one child). */
  lockPurpose?: boolean;
};

export function AmountStep({ t, state, update, campaigns, format, error, lockPurpose }: AmountStepProps) {
  const limits = currencies[state.currency];
  const visiblePurposes = purposes.filter((purpose) => purpose !== "campaign" || campaigns.length > 0);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Group label={t.frequency}>
          {(["once", "monthly"] as const).map((frequency) => (
            <Choice key={frequency} name="frequency" value={frequency} checked={state.frequency === frequency} className="flex-1 text-center"
              onChange={() => update(frequency === "monthly" ? { frequency, currency: "USD", preset: null } : { frequency })}>
              {t.frequencies[frequency]}
            </Choice>
          ))}
        </Group>
        <Group label={t.currency}>
          {currencyCodes.map((currency) => (
            <Choice key={currency} name="currency" value={currency} checked={state.currency === currency} className="flex-1 text-center"
              onChange={() => update(currency === "RWF" ? { currency, frequency: "once", preset: null } : { currency, preset: null })}>
              {currency}
            </Choice>
          ))}
        </Group>
      </div>
      <Group label={t.amount} grid>
        {limits.presets.map((preset) => (
          <Choice key={preset} name="preset" value={String(preset)} checked={state.preset === preset} className="text-center text-lg"
            onChange={() => update({ preset, custom: "" })}>
            {format(preset, state.currency)}
          </Choice>
        ))}
      </Group>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t.otherAmount} ({state.currency})</span>
        <input type="number" inputMode="decimal" min={limits.min} max={limits.max} step={state.currency === "RWF" ? 100 : 1}
          value={state.custom} onChange={(e) => update({ custom: e.target.value, preset: null })} aria-invalid={Boolean(error) || undefined} className={inputStyles} />
        {error && <span role="alert" className="mt-1 block text-sm font-medium text-danger">{error}</span>}
      </label>
      {lockPurpose ? <input type="hidden" name="purpose" value="student" /> : <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t.purpose}</span>
        <select name="purpose" value={state.purpose} onChange={(e) => update({ purpose: e.target.value as Purpose })} className={inputStyles}>
          {visiblePurposes.map((purpose) => <option key={purpose} value={purpose}>{t.purposes[purpose]}</option>)}
        </select>
      </label>}
      {state.purpose === "campaign" && (
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t.campaign}</span>
          <select name="campaign" value={state.campaign} onChange={(e) => update({ campaign: e.target.value })} required className={inputStyles}>
            <option value="">{t.chooseCampaign}</option>
            {campaigns.map((campaign) => <option key={campaign.slug} value={campaign.slug}>{campaign.title}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

function Group({ label, children, grid }: { label: string; children: React.ReactNode; grid?: boolean }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-ink-800">{label}</legend>
      <div className={grid ? "grid grid-cols-2 gap-3 sm:grid-cols-4" : "flex gap-3"}>{children}</div>
    </fieldset>
  );
}
