import { Link } from 'react-router'
import { lines, rise, Words } from '~/components/Motion'

export function CtaBand({ title = 'Let’s create something unforgettable.' }: { title?: string }) {
  return (
    <section className="gutter bg-charcoal py-16 text-center text-ivory sm:py-24">
      <h2 className="mx-auto mb-8 max-w-[18ch] text-[clamp(38px,5vw,68px)] leading-[1.1]" {...lines()}>
        <Words>{title}</Words>
      </h2>
      <div {...rise(300)}>
        <Link to="/inquire" className="btn-outline border-ivory [--fill:var(--color-ivory)] hover:bg-ivory hover:text-charcoal">
          Begin Your Inquiry
        </Link>
      </div>
    </section>
  )
}
