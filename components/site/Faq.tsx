/** Questions as plain disclosure rows. Works without scripts. */
export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q}>
          <summary className="h4">{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
