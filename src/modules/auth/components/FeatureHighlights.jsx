import {
  featureCollaborate,
  featureDeliver,
  featurePlan,
} from '@/modules/auth/assets'

// Static product copy and the original Figma icons (node 116:172). `textWidth`
// is the Figma text box width in design pixels, so the descriptions wrap the
// same way as in the design.
const FEATURES = [
  {
    id: 'plan',
    icon: featurePlan,
    title: 'Plan',
    text: 'Set goals & milestones',
    textWidth: 76,
  },
  {
    id: 'collaborate',
    icon: featureCollaborate,
    title: 'Collaborate',
    text: 'Work better as a team',
    textWidth: 149,
  },
  {
    id: 'deliver',
    icon: featureDeliver,
    title: 'Deliver',
    text: 'Track progress & results',
    textWidth: 114,
  },
]

function FeatureHighlights() {
  return (
    <ul className="login-features">
      {FEATURES.map(({ id, icon, title, text, textWidth }) => (
        <li key={id} className="login-feature">
          <span className="login-feature-tile">
            <img className="login-feature-icon" src={icon} alt="" />
          </span>
          <span className="login-feature-text" style={{ '--w': textWidth }}>
            <span className="login-feature-title">{title}</span>
            <span className="login-feature-desc">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export default FeatureHighlights
