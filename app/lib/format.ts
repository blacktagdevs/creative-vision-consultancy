import type { PortfolioCategory } from './api'

/** 600000 → "$6,000". Whole dollars only; nobody prices planning in cents. */
export function formatPrice(cents: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

/** Paragraphs are separated by blank lines in the admin's plain-text fields. */
export function paragraphs(text: string | null | undefined) {
  return (text || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}

export const PORTFOLIO_CATEGORY_LABEL: Record<PortfolioCategory, string> = {
  wedding: 'Wedding',
  engagement: 'Engagement',
  social: 'Celebration',
  corporate: 'Corporate',
}

/** "2025-06-14" → "June 2025". Parsed as a calendar date, not a moment in time. */
export function formatEventMonth(date: string | null) {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** "June 2025, Atlanta": whichever of the two she has filled in. */
export function eventLine(item: { event_date: string | null; location: string | null }) {
  return [formatEventMonth(item.event_date), item.location].filter(Boolean).join(', ')
}

/**
 * Splits a gallery's description into prose and "Label: value" lines, which is
 * how she credits an event ("Photographer: Sam Jasper").
 */
export function storyAndCredits(text: string | null) {
  const credits: { label: string; value: string }[] = []
  const story = (text || '')
    .split('\n')
    .filter((line) => {
      const m = /^\s*([A-Z][A-Za-z&/ ]{1,23}):\s+(\S.*?)\s*$/.exec(line)
      if (m) credits.push({ label: m[1], value: m[2] })
      return !m
    })
    .join('\n')
  return { story: paragraphs(story), credits }
}
