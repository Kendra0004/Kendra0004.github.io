import { Link } from 'react-router-dom'
import { PageHeader } from '../../ui/PageHeader'

export function NotFoundPage() {
  return (
    <article>
      <PageHeader title="Page not found" lede="This path does not exist in Hoshimura." />
      <Link to="/" className="btn-pixel btn-pixel--primary">
        Return to the village
      </Link>
    </article>
  )
}
