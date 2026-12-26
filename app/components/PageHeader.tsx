import { lines, rise, Words } from '~/components/Motion'
import { FocusHeader } from '~/components/focus/FocusHeader'
import { FOCUS } from '~/lib/design'

export interface PageHeaderProps {
  eyebrow: string
  title: string
  lede?: string
  /** Shown in the round window of the Into focus header; unused elsewhere. */
  image?: { src: string; alt: string }
}

// The centred header that opens every inner page (Direction A services.html).
export function PageHeader(props: PageHeaderProps) {
  if (FOCUS) return <FocusHeader {...props} />
  const { eyebrow, title, lede } = props
  return (
    <section className="gutter border-b border-line pb-12 pt-32 text-center sm:pb-14 sm:pt-36">
      <p className="label mb-7" {...rise()}>{eyebrow}</p>
      <h1 className="text-[clamp(52px,8vw,108px)] leading-none" {...lines(100)}>
        <Words>{title}</Words>
      </h1>
      {lede && (
        <p className="display mx-auto mt-6 max-w-[44ch] text-[19px] italic leading-relaxed text-warm-gray-deep sm:text-[22px]" {...rise(300)}>
          {lede}
        </p>
      )}
    </section>
  )
}
