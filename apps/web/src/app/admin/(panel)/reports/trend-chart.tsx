import { formatMoney } from "@cmp/shared/donations/config";
import type { ReportRow } from "@/lib/api-types";

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 16, right: 12, bottom: 32, left: 12 };

type TrendChartProps = {
  rows: ReportRow[];
  currency: string;
  formatAmount?: (amountMinor: number, currency: string) => string;
};

/** Bars of confirmed cash per month for one currency (a plain SVG, no chart library). */
export function TrendChart({ rows, currency, formatAmount = formatMoney }: TrendChartProps) {
  const months = rows.filter((row) => row.currency === currency).slice(-12);
  if (months.length === 0) return <p className="py-8 text-center text-body text-ink-500">No confirmed {currency} gifts yet.</p>;
  const max = Math.max(...months.map((m) => Number(m.total)));
  const band = (WIDTH - PAD.left - PAD.right) / months.length;
  const barWidth = Math.min(48, band * 0.6);
  const height = (value: number) => (max > 0 ? ((HEIGHT - PAD.top - PAD.bottom) * value) / max : 0);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Confirmed ${currency} gifts per month`} className="h-auto w-full">
      <line x1={PAD.left} x2={WIDTH - PAD.right} y1={HEIGHT - PAD.bottom} y2={HEIGHT - PAD.bottom} className="stroke-ink-200" />
      {months.map((month, index) => {
        const value = Number(month.total);
        const x = PAD.left + band * index + (band - barWidth) / 2;
        const h = height(value);
        const label = `${month.key}: ${formatAmount(value, currency)} (${month.count} gifts)`;
        return (
          <g key={month.key}>
            <rect x={x} y={HEIGHT - PAD.bottom - h} width={barWidth} height={h} rx={4} className="fill-brand-600">
              <title>{label}</title>
            </rect>
            <text x={x + barWidth / 2} y={HEIGHT - 12} textAnchor="middle" className="fill-ink-500 text-caption">{month.key?.slice(2)}</text>
          </g>
        );
      })}
    </svg>
  );
}
