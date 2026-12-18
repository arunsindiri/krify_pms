import { useRef, useState } from 'react'
import NavTreeRow from '@/shared/ui/nav-tree/NavTreeRow'
import { MenuList } from '@/shared/ui/Menu'
import {
  isItem,
  keyAction,
  visibleItems,
} from '@/shared/ui/nav-tree/treeNavigation'

// A reusable, controlled navigation tree (WAI-ARIA tree: arrow keys, Home,
// End, Right/Left to expand and collapse, one tab stop). It owns no data, no
// routes and no persistence: the caller passes the nodes, which are open, and
// which is current, and receives `onToggle`. Only the focus position and the
// open More menu are local.
//
// Node: { id, label, icon?, mark?, markClass?, badge?, hint?, disabled?,
//   to? (link) | onSelect? (button) | neither (a group heading that toggles),
//   state?, children?, expandable? (show a chevron before children exist),
//   actions?: [{ id, label, icon, to? | onSelect?, disabled?, hint? }],
//   menu?: menu items (see shared/ui/Menu) behind a "More" button }
// or a placeholder: { id, kind: 'skeleton' } (loading) or
// { id, kind: 'note', label } (an empty or error message, may hold `action`).

// `state` is router-only, so it is dropped here instead of reaching the anchor.
function DefaultLink({ to, state, ...props }) {
  void state
  return <a href={to} {...props} />
}

function Placeholder({ node }) {
  if (node.kind === 'skeleton') {
    return (
      <li role="none" aria-hidden="true" className="py-1 pl-6">
        <div className="h-5 animate-pulse rounded bg-page" />
      </li>
    )
  }
  return (
    <li
      role="none"
      title={node.hint}
      className="py-1 pl-6 text-xs text-fg-muted"
    >
      {node.label}
    </li>
  )
}

function Branch({ nodes, level, parentId, ctx }) {
  return (
    <ul
      role={level === 1 ? 'tree' : 'group'}
      {...(level === 1 ? ctx.rootProps : {})}
      className={
        level === 1
          ? 'flex flex-col gap-0.5'
          : 'ml-2.5 flex animate-nav-in flex-col gap-0.5 border-l border-border pl-1 motion-reduce:animate-none'
      }
    >
      {nodes.map((node) => {
        if (!isItem(node)) return <Placeholder key={node.id} node={node} />
        const open = Boolean(ctx.expanded[node.id])
        return (
          <li key={node.id} role="none">
            <NavTreeRow
              node={node}
              level={level}
              parentId={parentId}
              isOpen={open}
              isActive={ctx.activeId === node.id}
              isTabStop={ctx.tabId === node.id}
              linkComponent={ctx.linkComponent}
              onToggle={ctx.onToggle}
              onFocusItem={ctx.setFocusId}
              onOpenMenu={ctx.openMenu}
            />
            {node.children && open && (
              <Branch
                nodes={node.children}
                level={level + 1}
                parentId={node.id}
                ctx={ctx}
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * @param {object} props
 * @param {string} props.label Accessible name of the tree.
 * @param {object[]} props.nodes
 * @param {string} [props.activeId] The current node (owned by the caller).
 * @param {Record<string, boolean>} props.expanded Node id -> open.
 * @param {(id: string, open: boolean) => void} props.onToggle
 * @param {import('react').ElementType} [props.linkComponent] Renders `to` links (default: a plain anchor; pass the router's Link).
 */
function NavTree({
  label,
  nodes,
  activeId,
  expanded,
  onToggle,
  linkComponent = DefaultLink,
}) {
  const rootRef = useRef(null)
  const [focusId, setFocusId] = useState(null)
  const [menu, setMenu] = useState(null) // { node, position }
  const items = visibleItems(nodes, expanded)
  // the one tab stop: the last focused item, else the current one, else the first
  const has = (id) => items.some((i) => i.node.id === id)
  const tabId = has(focusId)
    ? focusId
    : has(activeId)
      ? activeId
      : items[0]?.node.id

  const focusNode = (id) => {
    setFocusId(id)
    rootRef.current
      ?.querySelector(`[data-node-id="${CSS.escape(id)}"]`)
      ?.focus()
  }
  function onKeyDown(event) {
    const target = event.target.closest?.('[role="treeitem"]')
    if (!target) return
    const index = items.findIndex((i) => i.node.id === target.dataset.nodeId)
    const item = items[index]
    if (!item) return
    if (
      event.key === 'ContextMenu' ||
      (event.key === 'F10' && event.shiftKey)
    ) {
      const more = target.parentElement.querySelector('[data-more]')
      if (more) {
        event.preventDefault()
        more.click()
      }
      return
    }
    if (
      (event.key === 'Enter' || event.key === ' ') &&
      !item.node.to &&
      !item.node.onSelect
    ) {
      if (item.node.children || item.node.expandable) {
        event.preventDefault()
        onToggle(item.node.id, !expanded[item.node.id])
      }
      return
    }
    const action = keyAction(event.key, items, index, expanded)
    if (!action) return
    event.preventDefault()
    if (action.focus) focusNode(action.focus)
    else if (action.expand) onToggle(action.expand, true)
    else if (action.collapse) onToggle(action.collapse, false)
  }

  const ctx = {
    expanded,
    activeId,
    tabId,
    linkComponent,
    setFocusId,
    onToggle: (id) => onToggle(id, !expanded[id]),
    openMenu: (node, button) => {
      const box = button.getBoundingClientRect()
      setMenu({ node, position: { x: box.left, y: box.bottom + 4 }, button })
    },
    rootProps: {
      ref: rootRef,
      'aria-label': label,
      onKeyDown,
    },
  }

  return (
    <>
      <Branch nodes={nodes} level={1} parentId={null} ctx={ctx} />
      {menu && (
        <MenuList
          items={menu.node.menu}
          label={`${menu.node.label} actions`}
          position={menu.position}
          onClose={(restore) => {
            setMenu(null)
            if (restore) menu.button.focus()
          }}
        />
      )}
    </>
  )
}

export default NavTree
