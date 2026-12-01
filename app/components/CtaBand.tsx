import { Link } from 'react-router'

export function CtaBand({ title = 'Let’s create something unforgettable.' }: { title?: string }) {
  return (
    <section className="gutter bg-charcoal py-16 text-center text-ivory sm:py-24">
      <h2 className="mx-auto mb-8 max-w-[18ch] text-[clamp(38px,5vw,68px)] leading-[1.1]">{title}</h2>
      <Link to="/inquire" className="btn-outline border-ivory hover:bg-ivory hover:text-charcoal">
        Begin Your Inquiry
      </Link>
    </section>
  )
}
