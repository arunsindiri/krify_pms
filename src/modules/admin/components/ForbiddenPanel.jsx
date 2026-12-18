import StatePanel from '@/modules/admin/components/StatePanel'

function ForbiddenPanel({ what }) {
  return (
    <StatePanel title="You do not have access" role="status">
      <p>{`Your role does not include permission to ${what}. Ask an Org Admin if you need it.`}</p>
    </StatePanel>
  )
}

export default ForbiddenPanel
