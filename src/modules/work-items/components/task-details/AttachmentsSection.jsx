import { useRef } from 'react'
import { FileText, X } from 'lucide-react'
import Section from '@/modules/work-items/components/task-details/Section'
import { createLocalAttachment } from '@/modules/work-items/model/fieldTypes/files'
import { formatRelative } from '@/shared/lib/format/date'

const size = (bytes) =>
  bytes >= 1048576
    ? `${(bytes / 1048576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`

/**
 * Attachments (Figma): a dashed drop line "Drop files here or browse" and the
 * files as small cards. Choosing files stores their names and sizes only
 * (`local: true`): nothing is uploaded, because there is no file storage API.
 */
function AttachmentsSection({ attachments, onChange }) {
  const inputRef = useRef(null)
  const add = (files) =>
    onChange([
      ...attachments,
      ...[...files].map((file) => ({
        ...createLocalAttachment(file),
        addedAt: new Date().toISOString(),
      })),
    ])
  return (
    <Section title="Attachments" count={attachments.length}>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        aria-label="Choose files"
        onChange={(event) => {
          add(event.target.files)
          event.target.value = ''
        }}
      />
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          add(event.dataTransfer.files)
        }}
        className="flex min-h-12 items-center justify-center gap-1 rounded-xl border border-dashed border-border-control text-sm text-fg-muted"
      >
        Drop files here or
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-focus"
        >
          browse
        </button>
      </div>
      {attachments.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-3">
          {attachments.map((file) => (
            <li
              key={file.id}
              title="Local file: not uploaded"
              className="group flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2"
            >
              <FileText className="size-6 text-danger" aria-hidden="true" />
              <span className="text-xs">
                <span className="block max-w-56 truncate font-semibold text-fg-secondary">
                  {file.name}
                </span>
                <span className="text-fg-muted">
                  {size(file.size)}
                  {file.addedAt && ` • Added ${formatRelative(file.addedAt)}`}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() =>
                  onChange(attachments.filter((f) => f.id !== file.id))
                }
                className="rounded p-0.5 text-fg-muted opacity-0 hover:text-danger focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-focus group-hover:opacity-100"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

export default AttachmentsSection
