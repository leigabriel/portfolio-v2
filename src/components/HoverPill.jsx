import { useEffect, useRef } from 'react'
import { works } from '@/data/works'
import { cn } from '@/lib/utils'

export function HoverPill({ hover }) {
  const ref = useRef(null)

  useEffect(() => {
    const move = (e) => {
      if (ref.current) ref.current.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY + 16}px, 0)`
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  const w = hover >= 0 ? works[hover] : null
  return (
    <div ref={ref} className="pointer-events-none fixed left-0 top-0 z-50 will-change-transform">
      <div
        className={cn(
          'ui flex origin-top-left items-center gap-2 rounded-full bg-(--solid) py-1.5 pl-2.5 pr-3 text-[11px] text-(--solid-fg) shadow-lg transition-[opacity,transform] duration-300',
          w ? 'scale-100 opacity-100' : 'scale-75 opacity-0',
        )}
      >
        <span className="size-1.5 rounded-full" style={{ background: w?.accent }} />
        {w?.chip}
        <span className="opacity-45">View</span>
      </div>
    </div>
  )
}
