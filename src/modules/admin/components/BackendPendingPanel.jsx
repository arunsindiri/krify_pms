import StatePanel from '@/modules/admin/components/StatePanel'

/**
 * States that a feature cannot be built yet because the backend has no API for
 * it. Lists the missing endpoints so the dependency is explicit, and shows no
 * data and no controls.
 */
function BackendPendingPanel({ title, summary, needs, available }) {
  return (
    <StatePanel title={title}>
      <p>{summary}</p>
      <div>
        <p className="font-medium text-fg-secondary">Backend API needed</p>
        <ul className="list-disc pl-5">
          {needs.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      {available && (
        <p>
          <span className="font-medium text-fg-secondary">
            Already available:{' '}
          </span>
          {available}
        </p>
      )}
    </StatePanel>
  )
}

export default BackendPendingPanel
