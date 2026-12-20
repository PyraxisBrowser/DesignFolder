import { src, type Photo } from './data'

/** A photograph that knows where its own horizon is. The stylesheet hangs it from `--h`. */
export default function Pic({ ph, sizes, eager, className }: { ph: Photo; sizes: string; eager?: boolean; className?: string }) {
  const w = ph.ratio < 1 ? 1200 : 1600
  return (
    <img
      className={className}
      src={src(ph.id)}
      srcSet={`${src(ph.id, 's')} ${ph.ratio < 1 ? 540 : 720}w, ${src(ph.id)} ${w}w`}
      sizes={sizes}
      alt={ph.alt}
      width={w}
      height={Math.round(w / ph.ratio)}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      style={{ ['--r' as string]: ph.ratio, ['--h' as string]: ph.h, ['--s' as string]: ph.s ?? 1 }}
    />
  )
}
