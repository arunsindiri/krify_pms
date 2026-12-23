import { createElement } from 'react'
import { Zap } from 'lucide-react'
import { NODE_ICONS } from '@/modules/workflows/components/nodeIcons'

/** The icon of a node type (decorative). */
function NodeIcon({ type, className }) {
  return createElement(NODE_ICONS[type] ?? Zap, {
    className,
    'aria-hidden': true,
  })
}

export default NodeIcon
