import Link from "next/link";

/** Small building blocks shared by the admin screens. Brand tokens only, so both themes work. */

const IST = "Asia/Kolkata";
export const fmtNum = (n: number) => new Intl.NumberFormat("en-IN").format(Math.round(n));
export function fmtDate(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "—";
  const date = typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00+05:30`) : new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleString("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
}
export function fmtBytes(b: number | null) {
  if (b == null) return "—";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  while (b >= 1024 && i < u.length - 1) {
    b /= 1024;
    i++;
  }
  return `${b < 10 && i ? b.toFixed(1) : Math.round(b)} ${u[i]}`;
}
export function fmtMinutes(m: number) {
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h}h ${m % 60}m` : `${h}h`;
}

export function PageHead({ title, intro, children }: { title: string; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="iv-h3">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-[15px] text-iv-text2">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

/** A row of figures separated by thin rules. */
export function Stats({ items }: { items: { label: string; value: React.ReactNode; note?: React.ReactNode }[] }) {
  return (
    <dl className="mt-8 grid grid-cols-2 border-l border-t border-iv-line lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="min-w-0 border-b border-r border-iv-line p-4 sm:p-5">
          <dt className="iv-label">{s.label}</dt>
          <dd className="mt-2 font-[family-name:var(--font-iv-display)] text-2xl font-semibold tabular-nums sm:text-3xl">{s.value}</dd>
          {s.note && <dd className="mt-1 text-[13px] text-iv-muted">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** Daily bars. Each bar's value is in its title and in a visually hidden list for screen readers. */
export function DayBars({ data, label, unit = "views" }: { data: { day: string; views: number }[]; label: string; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.views));
  const total = data.reduce((s, d) => s + d.views, 0);
  return (
    <figure className="mt-4">
      <div aria-hidden="true" className="flex h-32 items-end gap-[2px] border-b border-iv-line-strong">
        {data.map((d) => (
          <div
            key={d.day}
            title={`${fmtDate(d.day)}: ${d.views} ${unit}`}
            className={`flex-1 rounded-t-[2px] ${d.views ? "bg-iv-forest" : "bg-iv-line"}`}
            style={{ height: d.views ? `${Math.max(4, (d.views / max) * 100)}%` : "2px" }}
          />
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between gap-4 text-[13px] text-iv-muted">
        <span>{fmtDate(data[0]?.day)}</span>
        <span>
          {label}: {fmtNum(total)} {unit}
        </span>
        <span>Today</span>
      </figcaption>
      <ul className="sr-only">
        {data.map((d) => (
          <li key={d.day}>
            {fmtDate(d.day)}: {d.views} {unit}
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function Badge({ tone = "muted", children }: { tone?: "forest" | "muted" | "warn"; children: React.ReactNode }) {
  const cls = { forest: "bg-iv-forest/15 text-iv-forest", muted: "bg-iv-ink/10 text-iv-muted", warn: "bg-iv-accent/15 text-iv-ink" }[tone];
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider ${cls}`}>{children}</span>;
}

export function DbError({ error }: { error: string }) {
  return (
    <p role="alert" className="iv-alert mt-8 rounded-md border px-4 py-3 text-sm">
      Could not reach the database. {error}
    </p>
  );
}

/** Previous / next links that keep the other query parameters. */
export function Pager({ page, pages, base, params }: { page: number; pages: number; base: string; params: Record<string, string> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams({ ...params, page: String(p) });
    for (const [k, v] of [...q]) if (!v || (k === "page" && v === "1")) q.delete(k);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4 text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className="iv-btn iv-btn-secondary !min-h-11">
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-iv-muted">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className="iv-btn iv-btn-secondary !min-h-11">
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export const errText = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * Line chart for daily series (first series filled). SVG stretches to the container; strokes keep their
 * width. Values are also listed for screen readers.
 */
export function LineChart({ days, series, height = 180 }: { days: string[]; series: { label: string; values: number[]; tone: "forest" | "ink"; total?: "sum" | "last" }[]; height?: number }) {
  const W = 600;
  const H = 200;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const nice = (() => {
    const p = 10 ** Math.floor(Math.log10(max));
    return [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= max) ?? max;
  })();
  const x = (i: number) => (days.length <= 1 ? W / 2 : (i / (days.length - 1)) * W);
  const y = (v: number) => H - (v / nice) * (H - 8);
  const pts = (vals: number[]) => vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <figure className="mt-4">
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-iv-text2">
        {series.map((s) => (
          <span key={s.label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`h-0.5 w-5 ${s.tone === "forest" ? "bg-iv-forest" : "border-t-2 border-dashed border-iv-ink/60"}`} />
            {s.label}: <span className="font-semibold text-iv-ink tabular-nums">{fmtNum(s.total === "last" ? (s.values.at(-1) ?? 0) : s.values.reduce((a, b) => a + b, 0))}</span>
          </span>
        ))}
      </div>
      <div className="relative mt-3" style={{ height }}>
        <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
          {[nice, nice / 2, 0].map((v) => (
            <div key={v} className="flex items-center gap-2 border-t border-iv-line">
              <span className="-mt-5 text-[11px] tabular-nums text-iv-muted">{fmtNum(v)}</span>
            </div>
          ))}
        </div>
        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          {series.map((s, si) =>
            si === 0 ? (
              <g key={s.label}>
                <polygon points={`0,${H} ${pts(s.values)} ${W},${H}`} className="fill-iv-forest/15" />
                <polyline points={pts(s.values)} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={2} className="stroke-iv-forest" />
              </g>
            ) : (
              <polyline key={s.label} points={pts(s.values)} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={2} strokeDasharray="5 4" className="stroke-iv-ink/60" />
            ),
          )}
        </svg>
      </div>
      <figcaption className="mt-2 flex justify-between text-[13px] text-iv-muted">
        <span>{fmtDate(days[0])}</span>
        <span>Today</span>
      </figcaption>
      <table className="sr-only">
        <thead>
          <tr>
            <th>Day</th>
            {series.map((s) => (
              <th key={s.label}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d, i) => (
            <tr key={d}>
              <td>{fmtDate(d)}</td>
              {series.map((s) => (
                <td key={s.label}>{s.values[i]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Ranked horizontal bars, for sources, devices, countries and pages. */
export function BarList({ rows, empty, unit = "visitors" }: { rows: { label: React.ReactNode; key: string; value: number; note?: string }[]; empty: string; unit?: string }) {
  if (!rows.length) return <p className="mt-4 text-sm text-iv-muted">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <ul className="mt-4 grid gap-2.5">
      {rows.map((r) => (
        <li key={r.key} className="text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums text-iv-text2">
              {fmtNum(r.value)} <span className="text-iv-muted">· {Math.round((r.value / total) * 100)}%</span>
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-iv-line" role="presentation">
            <div className="h-full rounded-full bg-iv-forest" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
          <span className="sr-only">
            {fmtNum(r.value)} {unit}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** "+12% vs previous period" (or nothing when there is no previous data). */
export function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return now ? <span className="text-iv-muted">new this period</span> : <span className="text-iv-muted">no data yet</span>;
  const pct = Math.round(((now - before) / before) * 100);
  return (
    <span className={pct >= 0 ? "text-iv-forest" : "text-iv-text2"}>
      {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}% <span className="text-iv-muted">vs previous</span>
    </span>
  );
}
