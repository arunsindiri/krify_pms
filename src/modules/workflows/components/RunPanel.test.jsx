import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RunPanel from '@/modules/workflows/components/RunPanel'
import * as api from '@/modules/workflows/data/automationApi'

vi.mock('@/shared/config/env', async (importOriginal) => {
  const { env } = await importOriginal()
  return { env: { ...env, automationApiUrl: 'http://automation.test' } }
})
vi.mock('@/modules/workflows/data/automationApi', async (importOriginal) => ({
  ...(await importOriginal()),
  getRun: vi.fn(),
  listRuns: vi.fn(),
  decideStep: vi.fn(),
}))

const ask = (sequence, question, answer = {}) => ({
  sequence,
  nodeId: 'ask',
  nodeName: 'Change the owner?',
  nodeType: 'logic.approval',
  status: 'waiting',
  outputBranch: null,
  output: { question, approved: null, decidedBy: null, ...answer },
  error: null,
})
const run = (...steps) => ({
  id: 'r1',
  workflowId: 'w1',
  status: 'waiting',
  resumeAt: null,
  createdAt: '2027-01-15T10:00:00.000Z',
  stepCount: steps.length,
  durationMs: null,
  steps,
})

beforeEach(() => vi.clearAllMocks())

describe('RunPanel', () => {
  it('asks each approval question and sends the answer', async () => {
    const open = run(ask(4, 'Move photos?'), ask(5, 'Move pins?'))
    const answered = run(
      ask(4, 'Move photos?'),
      ask(5, 'Move pins?', { approved: false, decidedBy: 'usr-asha' }),
    )
    api.getRun.mockResolvedValueOnce(open).mockResolvedValue(answered)
    api.listRuns.mockResolvedValue([open])
    api.decideStep.mockResolvedValue(answered)
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RunPanel
          workflowId="w1"
          selectedRunId="r1"
          onSelectRun={() => {}}
          onClose={() => {}}
        />
      </QueryClientProvider>,
    )
    const pins = (await screen.findByText('Move pins?')).closest('li')
    await user.click(within(pins).getByRole('button', { name: 'Reject' }))
    expect(api.decideStep).toHaveBeenCalledWith('w1', 'r1', 5, false)
    expect(await screen.findByText('Rejected')).toBeInTheDocument()
    // only the other question can still be answered
    expect(screen.getAllByRole('button', { name: 'Approve' })).toHaveLength(1)
  })
})
