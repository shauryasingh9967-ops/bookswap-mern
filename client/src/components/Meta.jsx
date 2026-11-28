// Inline facts separated by thin rules, e.g. "CSE | Semester 5 | Good". Falsy items are skipped.
export default function Meta({ items }) {
  return <div className="meta">{items.filter(Boolean).map((x, i) => <span key={i}>{x}</span>)}</div>;
}
