import { Wipe } from '~/components/Motion'

// A cropped photo. In the motion build it unveils from below.
export function Framed({
  image,
  className = '',
  eager = false,
}: {
  image: { src: string; alt: string } | null
  className?: string
  eager?: boolean
}) {
  if (!image) return <div className={className} />
  return (
    <div className={`overflow-hidden ${className}`}>
      <Wipe>
        <img src={image.src} alt={image.alt} className="h-full w-full object-cover" loading={eager ? 'eager' : 'lazy'} />
      </Wipe>
    </div>
  )
}
