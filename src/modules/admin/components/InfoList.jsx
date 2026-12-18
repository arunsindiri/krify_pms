/** Label and value rows for detail cards. */
function InfoList({ items }) {
  return (
    <dl className="divide-y divide-border text-sm">
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="grid grid-cols-[9rem_1fr] items-center gap-3 py-2"
        >
          <dt className="text-fg-muted">{label}</dt>
          <dd className="min-w-0 break-words text-fg">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

export default InfoList
