import { motion } from 'framer-motion';

const STATUS_COLORS = { pending: '#c9861a', accepted: '#1b7f4b', rejected: '#b42318', cancelled: '#8a909a' };
const FALLBACK = ['#2750e0', '#c9861a', '#1b7f4b', '#8a909a'];

// Horizontal bars drawn with plain CSS. `colorOf` lets a chart colour each bar (e.g. by branch).
export function BarChart({ data, labelKey, valueKey, prefix = '', colorOf }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  return (
    <div className="bars" role="list">
      {data.map((d, i) => (
        <div className="bar-row" role="listitem" key={d[labelKey]}>
          <span>{prefix}{d[labelKey]}</span>
          <div className="bar-track">
            <motion.div className="bar-fill" style={colorOf ? { background: colorOf(d) } : undefined} initial={{ width: 0 }}
              animate={{ width: `${(d[valueKey] / max) * 100}%` }} transition={{ duration: 0.7, delay: i * 0.05, ease: [0.2, 0.7, 0.2, 1] }} />
          </div>
          <b>{d[valueKey]}</b>
        </div>
      ))}
    </div>
  );
}

// Donut chart in pure SVG (stroke-dasharray segments). Status colours carry meaning.
export function DonutChart({ data, labelKey, valueKey }) {
  const total = data.reduce((n, d) => n + d[valueKey], 0) || 1;
  const R = 58; const C = 2 * Math.PI * R;
  let offset = 0;
  const color = (d, i) => STATUS_COLORS[d[labelKey]] || FALLBACK[i % FALLBACK.length];
  return (
    <div className="donut-wrap">
      <svg className="donut" viewBox="0 0 150 150" role="img" aria-label="Requests by status">
        <circle cx="75" cy="75" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="18" />
        {data.map((d, i) => {
          const len = (d[valueKey] / total) * C;
          const el = <circle key={d[labelKey]} cx="75" cy="75" r={R} fill="none" stroke={color(d, i)} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} transform="rotate(-90 75 75)" />;
          offset += len;
          return el;
        })}
        <text x="75" y="75" textAnchor="middle" fontSize="28" fontWeight="650" fill="var(--ink)" fontFamily="var(--font-ui)">{total}</text>
        <text x="75" y="94" textAnchor="middle" fontSize="11" fill="var(--ink-3)" fontFamily="var(--font-ui)">requests</text>
      </svg>
      <ul className="legend">
        {data.map((d, i) => <li key={d[labelKey]}><i style={{ background: color(d, i) }} />{d[labelKey]} <b>{d[valueKey]}</b></li>)}
      </ul>
    </div>
  );
}
