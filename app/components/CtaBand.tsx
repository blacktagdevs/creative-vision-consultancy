import { Link } from 'react-router'
import { lines, rise, Words } from '~/components/Motion'

export function CtaBand({
  title = 'Let’s create something unforgettable.',
  text,
  action = 'Begin Your Inquiry',
}: {
  title?: string
  text?: string
  action?: string
}) {
  return (
    <section className="gutter bg-charcoal py-16 text-center text-ivory sm:py-24">
      <h2 className={`mx-auto max-w-[18ch] text-[clamp(38px,5vw,68px)] leading-[1.1] ${text ? 'mb-6' : 'mb-8'}`} {...lines()}>
        <Words>{title}</Words>
      </h2>
      {text && (
        <p className="mx-auto mb-10 max-w-[46ch] text-balance text-[17px] leading-[1.75] text-ivory/85" {...rise(200)}>
          {text}
        </p>
      )}
      <div {...rise(300)}>
        <Link to="/inquire" className="btn-outline border-ivory [--fill:var(--color-ivory)] hover:bg-ivory hover:text-charcoal">
          {action}
        </Link>
      </div>
    </section>
  )
}
