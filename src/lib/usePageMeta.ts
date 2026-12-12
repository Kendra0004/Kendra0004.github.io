import { useEffect } from 'react'
import { findRoute } from './routes'

function setMeta(selector: string, attr: 'name' | 'property', key: string, value: string): void {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

/**
 * Applies page-specific title and meta tags for the current pathname.
 * Used by every portfolio route so the site stays SEO-friendly.
 */
export function usePageMeta(pathname: string, overrideTitle?: string): void {
  useEffect(() => {
    const route = findRoute(pathname)
    const title = overrideTitle ?? route?.title ?? 'Hoshimura'
    const description = route?.description ?? 'Hoshimura pixel-art village portfolio.'

    document.title = title
    setMeta('meta[name="description"]', 'name', 'description', description)
    setMeta('meta[property="og:title"]', 'property', 'og:title', title)
    setMeta('meta[property="og:description"]', 'property', 'og:description', description)
    setMeta('meta[property="og:url"]', 'property', 'og:url', window.location.href)
  }, [pathname, overrideTitle])
}
