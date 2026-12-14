import { ExternalIcon } from './icons'

/** Link-styled button. Reports live in S3, which Demo Mode does not reach, so it only explains that. */
export function ReportLink() {
  return (
    <button
      type="button"
      aria-disabled="true"
      title="Full reports open from S3 in Live Mode."
      className="inline-flex cursor-not-allowed items-center gap-1.5 self-start text-sm font-medium text-accent-soft underline underline-offset-2"
    >
      Open full report
      <ExternalIcon />
    </button>
  )
}
