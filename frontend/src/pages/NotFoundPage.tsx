import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui/PageHeader'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" subtitle="That route does not exist." />
      <Link to="/" className="text-sm text-accent-soft underline">
        Back to Overview
      </Link>
    </>
  )
}
