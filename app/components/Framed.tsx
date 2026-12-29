import { Wipe } from '~/components/Motion'

// A cropped photo. In the motion build it unveils from below,
// unless it's `still`.
export function Framed({
  image,
  className = '',
  eager = false,
  still = false,
}: {
  image: { src: string; alt: string } | null
  className?: string
  eager?: boolean
  still?: boolean
}) {
  if (!image) return <div className={className} />
  const photo = <img src={image.src} alt={image.alt} className="h-full w-full object-cover" loading={eager ? 'eager' : 'lazy'} />
  return <div className={`overflow-hidden ${className}`}>{still ? photo : <Wipe>{photo}</Wipe>}</div>
}
