import { Children, cloneElement, Fragment, isValidElement, type CSSProperties, type ReactNode } from 'react'
import { MOTION } from '~/lib/design'

// Building blocks for the motion layer (app/lib/motion.ts, app/motion.css).
// In a build without motion each one leaves its content exactly as it was.

/** Delay, in ms, for a reveal. */
export const at = (ms: number) => ({ '--at': `${ms}ms` }) as CSSProperties

/** Spread on an element to fade and lift it into place. */
export function rise(ms = 0) {
  return MOTION ? { 'data-r': '', style: at(ms) } : {}
}

/** Spread on a heading whose text is wrapped in <Words>. */
export function lines(ms = 0) {
  return MOTION ? { 'data-lines': '', style: at(ms) } : {}
}

/** Wraps each word so a heading can rise line by line. It stays real text. */
export function Words({ children }: { children: ReactNode }) {
  return <>{MOTION ? split(children) : children}</>
}

/** A heading of short sentences breaks between them, not inside one, where there's room. */
export function Sentences({ text }: { text: string }) {
  const parts = text.split(/(?<=[.!?])\s+/)
  if (parts.length === 1) return <Words>{text}</Words>
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="inline-block">
        <Words>{part}</Words>
      </span>
    </Fragment>
  ))
}

function split(node: ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === 'string' || typeof child === 'number') {
      return String(child)
        .split(/(\s+)/)
        .map((part, i) =>
          part === '' ? null : /^\s+$/.test(part) ? (
            ' '
          ) : (
            <span className="wd" key={i}>
              <span>{part}</span>
            </span>
          )
        )
    }
    if (isValidElement<{ children?: ReactNode }>(child)) {
      return cloneElement(child, undefined, split(child.props.children))
    }
    return child
  })
}

/** Unveils a photo from its bottom edge while it settles into size. */
export function Wipe({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  if (!MOTION) return <>{children}</>
  return (
    <div className="wipe h-full" style={at(delay)}>
      <div className="settle">{children}</div>
    </div>
  )
}
