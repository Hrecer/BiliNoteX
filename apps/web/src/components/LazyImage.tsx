import { useInView } from 'react-intersection-observer'
import { FC, useEffect, useState } from 'react'
import clsx from 'clsx'
import PressSpinner from '@/components/PressSpinner'

interface LazyImageProps {
  src: string
  alt?: string
  className?: string
  placeholder?: string
}

const DEFAULT_PLACEHOLDER = '/placeholder.svg'

const LazyImage: FC<LazyImageProps> = ({
  src,
  alt,
  className,
  placeholder = DEFAULT_PLACEHOLDER,
}) => {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.1 })
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setFailed(false)
  }, [src])

  return (
    <div
      ref={ref}
      className={clsx(
        'relative h-12 w-[76px] shrink-0 overflow-hidden rounded-[10px] border border-line bg-card',
        className,
      )}
    >
      {(!inView || failed) ? (
        <img src={placeholder} alt={alt || '封面'} className="block h-full w-full object-cover" />
      ) : (
        <>
          {!loaded && (
            <div className="press-thumb-loading" aria-hidden="true">
              <PressSpinner className="h-5 w-5" accent="var(--yellow)" />
            </div>
          )}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={clsx(
              'relative block h-full w-full object-cover transition-opacity duration-300',
              loaded ? 'opacity-100' : 'opacity-0',
            )}
          />
        </>
      )}
    </div>
  )
}

export default LazyImage
