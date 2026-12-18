// DEVELOPMENT-ONLY component preview (Phase 2.1). Reachable at /__preview only
// when the app runs with `vite` (import.meta.env.DEV); it is not part of the
// production build (src/app/routes/AppRoutes.jsx imports it lazily behind that
// flag, and a test checks the built output). It shows shared components with
// their relevant states for visual and keyboard checks.
//
// It is not a design-system application: no routing of its own, no state shared
// with the app, no authentication and no API. The fixtures below exist only for
// this page and never leave src/dev.
import { useRef, useState } from 'react'
import Avatar from '@/shared/ui/Avatar'
import Badge from '@/shared/ui/Badge'
import Button from '@/shared/ui/Button'
import Checkbox from '@/shared/ui/Checkbox'
import Dialog from '@/shared/ui/Dialog'
import ErrorState from '@/shared/ui/ErrorState'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'
import Spinner from '@/shared/ui/Spinner'
import Textarea from '@/shared/ui/Textarea'

// Preview fixtures (not product data). A tiny inline SVG stands in for a photo;
// the missing path demonstrates the image-failure fallback.
const FIXTURE_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' fill='%23bfdbfe'/><circle cx='16' cy='13' r='6' fill='%23ffffff'/><rect x='6' y='22' width='20' height='10' rx='8' fill='%23ffffff'/></svg>"
const MISSING_IMAGE = '/__preview-missing-avatar.png'
const LONG_PARAGRAPHS = Array.from(
  { length: 14 },
  (_, index) =>
    `Paragraph ${index + 1}. This is long filler content to show that the dialog content scrolls inside the dialog while the title and the footer stay in place, on narrow and short screens too.`,
)

function Section({ title, children }) {
  return (
    <section className="mt-10">
      <h2 className="border-b border-border pb-2 text-lg font-semibold">
        {title}
      </h2>
      <div className="mt-4 flex flex-wrap items-start gap-4">{children}</div>
    </section>
  )
}

function DialogDemos() {
  const [openName, setOpenName] = useState(null)
  const fieldRef = useRef(null)
  const close = () => setOpenName(null)

  return (
    <>
      <Button onClick={() => setOpenName('basic')}>Basic dialog</Button>
      <Button variant="secondary" onClick={() => setOpenName('form')}>
        Form dialog (initial focus)
      </Button>
      <Button variant="secondary" onClick={() => setOpenName('long')}>
        Long content
      </Button>
      <Button variant="secondary" onClick={() => setOpenName('bare')}>
        No close button, no footer
      </Button>

      <Dialog
        open={openName === 'basic'}
        onClose={close}
        title="Basic dialog"
        description="Escape, the close button and Cancel all ask the parent to close."
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Confirm</Button>
          </>
        }
      >
        <p className="text-sm text-fg-secondary">
          Tab stays inside the dialog and focus returns to the button that
          opened it.
        </p>
      </Dialog>

      <Dialog
        open={openName === 'form'}
        onClose={close}
        title="Form dialog"
        initialFocusRef={fieldRef}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Save</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input ref={fieldRef} label="Name" helperText="Focused on open." />
          <Select label="Choice" defaultValue="a">
            <option value="a">Option A</option>
            <option value="b">Option B</option>
          </Select>
          <Checkbox label="A checkbox" />
        </div>
      </Dialog>

      <Dialog
        open={openName === 'long'}
        onClose={close}
        title="A dialog with a very long title that should wrap onto several lines on narrow screens"
        description="The content area scrolls; the header and footer stay visible."
        footer={<Button onClick={close}>Done</Button>}
      >
        {LONG_PARAGRAPHS.map((text) => (
          <p key={text} className="mb-3 text-sm text-fg-secondary">
            {text}
          </p>
        ))}
      </Dialog>

      <Dialog
        open={openName === 'bare'}
        onClose={close}
        title="No close button, no footer"
        showCloseButton={false}
      >
        <p className="mb-4 text-sm text-fg-secondary">
          Escape still asks to close.
        </p>
        <Button onClick={close}>Close from content</Button>
      </Dialog>
    </>
  )
}

function PreviewPage() {
  return (
    <main className="mx-auto max-w-4xl bg-page px-4 py-8 font-ui text-fg">
      <h1 className="text-2xl font-bold">Component preview</h1>
      <p className="mt-2 text-sm text-fg-muted">
        Development only. Not available in production builds.
      </p>

      <Section title="Badge">
        <Badge>Neutral</Badge>
        <Badge variant="brand">In Progress</Badge>
        <Badge variant="success">On Time</Badge>
        <Badge variant="warning">At Risk</Badge>
        <Badge variant="danger">Delayed</Badge>
        <Badge variant="success">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-current"
          />
          With a dot
        </Badge>
        <div className="w-40">
          <Badge variant="warning">
            A long label that wraps inside a narrow container
          </Badge>
        </div>
      </Section>

      <Section title="Avatar">
        <Avatar size="sm" src={FIXTURE_IMAGE} name="Asha Singh" />
        <Avatar src={FIXTURE_IMAGE} name="Asha Singh" />
        <Avatar size="sm" name="Neha Patel" />
        <Avatar name="Neha Patel" />
        <Avatar size="sm" src={MISSING_IMAGE} name="Rohit Kumar" />
        <Avatar src={MISSING_IMAGE} name="Rohit Kumar" />
        <Avatar name="Vikram" />
        <Avatar />
        <span className="flex items-center gap-2 text-sm">
          <Avatar size="sm" name="Guna Sekhar" decorative />
          Guna Sekhar (decorative: name shown beside it)
        </span>
      </Section>

      <Section title="Dialog">
        <DialogDemos />
      </Section>

      <Section title="Button">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="danger">Danger</Button>
        <Button disabled>Disabled</Button>
        <Button isLoading>Loading</Button>
        <Button size="sm">Small</Button>
        <Button size="lg">Large</Button>
      </Section>

      <Section title="Form controls">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <Input label="Input" helperText="Helper text" />
          <Input label="Input with error" error="This field is required" />
          <Input label="Disabled input" disabled defaultValue="Disabled" />
          <Select label="Select" defaultValue="b">
            <option value="a">Option A</option>
            <option value="b">Option B</option>
          </Select>
          <Textarea label="Textarea" rows={3} />
          <Checkbox label="Checkbox" helperText="Helper text" />
          <Checkbox label="Checkbox with error" error="Required" />
        </div>
      </Section>

      <Section title="Feedback">
        <Spinner />
        <Spinner size="sm" label="Loading small" />
        <div className="w-full max-w-md">
          <ErrorState
            title="Could not load"
            message="Preview message."
            onRetry={() => {}}
          />
        </div>
      </Section>
    </main>
  )
}

export default PreviewPage
