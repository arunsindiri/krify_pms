// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  SAMPLE_PROJECTS,
  buildSampleRules,
} from '@/dev/automations/sampleAutomations'
import {
  MAX_ACTIONS,
  ACTIONS,
  describeAction,
  describeTrigger,
  filterRules,
  moveDraftToProject,
  newAction,
  newDraft,
  newTrigger,
  ruleName,
  summarize,
  validateRule,
} from '@/modules/automations/model/automationCatalog'

const roadscope = SAMPLE_PROJECTS.find((p) => p.id === 'roadscope')
const casting = SAMPLE_PROJECTS.find((p) => p.id === 'creative-casting')
const projectOf = (id) => SAMPLE_PROJECTS.find((p) => p.id === id)

describe('automation catalogue', () => {
  it('starts a draft with valid defaults from the project', () => {
    const draft = newDraft(roadscope)
    expect(draft.projectId).toBe('roadscope')
    expect(draft.actions).toHaveLength(1)
    expect(draft.actions[0].config.memberId).toBe(roadscope.members[0].id)
    expect(validateRule(draft, roadscope)).toEqual({})
  })

  it('describes triggers and actions with project names', () => {
    expect(
      describeTrigger(
        { type: 'task_moved', config: { sectionId: 'sec-review' } },
        roadscope,
      ),
    ).toBe('Task is moved to In review')
    expect(
      describeTrigger({ type: 'due_date_approaching', config: { days: 1 } }),
    ).toBe('Due date is 1 day away')
    expect(
      describeAction(
        { type: 'assign_task', config: { memberId: 'usr-meera' } },
        roadscope,
      ),
    ).toBe('Assign to Meera Nair')
    expect(
      describeAction({ type: 'set_due_date', config: { daysFromNow: 0 } }),
    ).toBe('Set due date to today')
    expect(describeAction({ type: 'nope', config: {} })).toBe('Unknown action')
  })

  it('reports invalid settings per trigger and per action', () => {
    const draft = {
      ...newDraft(roadscope),
      trigger: { type: 'due_date_approaching', config: { days: 0 } },
      actions: [
        { id: 'a1', type: 'add_comment', config: { text: '   ' } },
        { id: 'a2', type: 'assign_task', config: { memberId: 'usr-unknown' } },
      ],
    }
    const errors = validateRule(draft, roadscope)
    expect(errors.trigger.days).toMatch(/whole number from 1 to 30/)
    expect(errors.actions.a1.text).toBe('Enter the comment.')
    expect(errors.actions.a2.memberId).toBe('Choose a person.')
  })

  it('requires a project and between one and the maximum number of actions', () => {
    const draft = newDraft(roadscope)
    expect(validateRule(draft, undefined).projectId).toBe('Choose a project.')
    expect(validateRule({ ...draft, actions: [] }, roadscope).form).toBe(
      'Add at least one action.',
    )
    const many = Array.from({ length: MAX_ACTIONS + 1 }, () =>
      newAction('mark_complete'),
    )
    expect(validateRule({ ...draft, actions: many }, roadscope).form).toMatch(
      /at most/,
    )
  })

  it('resets sections and people when the draft moves to another project', () => {
    const draft = {
      ...newDraft(roadscope),
      trigger: newTrigger('task_moved', roadscope),
      actions: [
        newAction('assign_task', roadscope),
        newAction('set_priority', roadscope),
      ],
    }
    draft.actions[1].config.priority = 'urgent'
    const moved = moveDraftToProject(draft, casting)
    expect(moved.trigger.config.sectionId).toBe('sec-backlog')
    expect(moved.actions[0].config.memberId).toBe(casting.members[0].id)
    expect(moved.actions[1].config.priority).toBe('urgent')
    expect(validateRule(moved, casting)).toEqual({})
  })

  it('offers every Asana action group, in Asana order', () => {
    const groups = [...new Set(ACTIONS.map((a) => a.group))]
    expect(groups).toEqual([
      'Move task',
      'Change status',
      'Change task field to…',
      'Create new',
      'Convert task to…',
      'Add to task',
    ])
  })

  it('describes the Asana actions', () => {
    const say = (type, config) =>
      describeAction({ type, config }, roadscope, SAMPLE_PROJECTS)
    expect(say('add_to_project', { mode: 'move', projectId: 'subzillo' })).toBe(
      'Move to Subzillo',
    )
    expect(say('add_to_project', { mode: 'add', projectId: 'subzillo' })).toBe(
      'Add to Subzillo',
    )
    expect(say('remove_from_project', {})).toBe('Remove from this project')
    expect(say('mark_complete', { status: 'incomplete' })).toBe(
      'Mark task incomplete',
    )
    expect(say('create_subtasks', { names: 'Design\n\nBuild\nTest' })).toBe(
      'Create 3 subtasks',
    )
    expect(say('set_task_type', { taskType: 'milestone' })).toBe(
      'Set task type to Milestone',
    )
    expect(
      say('add_collaborator', { mode: 'remove', memberId: 'usr-priya' }),
    ).toBe('Remove Priya Sharma as collaborator')
  })

  it('keeps rules saved before an action gained a setting working', () => {
    // Saved before "Change completion status" and "Add or remove
    // collaborators" had their choice: the choice falls back to its default.
    const rule = {
      ...newDraft(roadscope),
      actions: [
        { id: 'a1', type: 'mark_complete', config: {} },
        {
          id: 'a2',
          type: 'add_collaborator',
          config: { memberId: 'usr-priya' },
        },
      ],
    }
    expect(validateRule(rule, roadscope)).toEqual({})
    expect(describeAction(rule.actions[0], roadscope)).toBe(
      'Mark task complete',
    )
    expect(describeAction(rule.actions[1], roadscope)).toBe(
      'Add Priya Sharma as collaborator',
    )
  })

  it('needs another project for "Move or add to project"', () => {
    const rule = {
      ...newDraft(roadscope),
      actions: [newAction('add_to_project', roadscope)],
    }
    const id = rule.actions[0].id
    expect(validateRule(rule, roadscope).actions[id].projectId).toBe(
      'Choose another project.',
    )
    rule.actions[0].config.projectId = 'subzillo'
    expect(validateRule(rule, roadscope)).toEqual({})
  })

  it('names an unnamed rule after its steps', () => {
    const draft = {
      ...newDraft(roadscope),
      actions: [newAction('mark_complete'), newAction('mark_complete')],
    }
    expect(ruleName(draft, roadscope)).toBe(
      'Task is added to this project → Mark task complete (+1)',
    )
    expect(ruleName({ ...draft, name: '  Mine ' }, roadscope)).toBe('Mine')
  })

  it('filters by project, status and text, and sorts', () => {
    const rules = buildSampleRules(new Date('2026-12-18T10:00:00Z'))
    const ids = (list) => list.map((r) => r.id)
    expect(ids(filterRules(rules, { projectId: 'chits' }, projectOf))).toEqual([
      'rule-sample-6',
      'rule-sample-5',
    ])
    expect(ids(filterRules(rules, { status: 'paused' }, projectOf))).toEqual([
      'rule-sample-5',
    ])
    // text matches the described steps, not only the name
    expect(ids(filterRules(rules, { search: 'meera' }, projectOf))).toEqual([
      'rule-sample-1',
    ])
    expect(filterRules(rules, { sort: 'runs' }, projectOf)[0].id).toBe(
      'rule-sample-2',
    )
  })

  it('summarizes the rules', () => {
    const rules = buildSampleRules()
    expect(summarize(rules)).toEqual({
      total: 6,
      enabled: 5,
      runs: 259,
      projects: 4,
    })
  })

  it('ships sample rules that are valid for their projects', () => {
    for (const rule of buildSampleRules()) {
      expect(validateRule(rule, projectOf(rule.projectId))).toEqual({})
    }
  })
})
