import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { works } from '@/data/works'
import { pad } from '@/lib/utils'

export function CaseStudy({ scene, index, onStep }) {
  const mediaRef = useRef(null)
  const panelRef = useRef(null)
  const w = works[index]

  // tell the 3D card where to land
  useLayoutEffect(() => {
    const el = mediaRef.current
    const push = () => {
      const r = el.getBoundingClientRect()
      scene?.setDetailRect({ x: r.left, y: r.top, w: r.width, h: r.height })
    }
    push()
    const ro = new ResizeObserver(push)
    ro.observe(el)
    return () => ro.disconnect()
  }, [scene])

  // text column reveal, re-runs per case
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-reveal]',
        { y: 22, opacity: 0, filter: 'blur(8px)' },
        { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, stagger: 0.07, delay: 0.55, ease: 'expo.out' },
      )
    }, panelRef)
    return () => ctx.revert()
  }, [index])

  return (
    <section className="fixed inset-0 z-20 overflow-y-auto md:overflow-visible" aria-label={`${w.title} case`}>
      <div className="relative min-h-full md:h-full">
        <div
          ref={mediaRef}
          className="absolute inset-x-[5vw] top-[11svh] h-[36svh] md:inset-x-auto md:left-[4vw] md:top-[16svh] md:h-[68svh] md:w-[59vw]"
        />

        <div
          ref={panelRef}
          key={w.id}
          className="relative px-[5vw] pb-10 pt-[52svh] md:absolute md:left-[67.5vw] md:top-0 md:flex md:h-full md:w-[29.5vw] md:flex-col md:justify-center md:p-0 md:pt-[4svh]"
        >
          <p data-reveal className="ui mb-3 flex items-center gap-1.5 text-[10px] text-(--muted)">
            <span className="size-1.5 rounded-full" style={{ background: w.accent }} />
            Case {pad(index + 1)} / {works.length} · {w.category}
          </p>
          <h3 data-reveal className="display text-[clamp(40px,3.9vw,72px)]">
            {w.title}
          </h3>
          <p data-reveal className="ui mt-3 text-[clamp(14px,1.15vw,18px)]">
            {w.tagline}
          </p>
          <p data-reveal className="mt-3 max-w-[32ch] text-[clamp(12px,0.95vw,14px)] leading-[1.5] text-(--muted)" style={{ fontVariationSettings: "'opsz' 12" }}>
            {w.description}
          </p>

          <dl data-reveal className="mt-[clamp(18px,2.4vw,36px)] grid grid-cols-2 border-t border-(--line) pt-4">
            {w.stats.map(([v, l]) => (
              <div key={l}>
                <dt className="ui text-[clamp(20px,1.9vw,30px)] tracking-tight">{v}</dt>
                <dd className="mt-0.5 text-[10px] text-(--faint)">{l}</dd>
              </div>
            ))}
          </dl>

          <div data-reveal className="mt-4 border-t border-(--line)">
            {w.rows.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between border-b border-(--line) py-2.5 text-[11px]">
                <span className="text-(--faint)">{k}</span>
                <span className="ui text-right">{v}</span>
              </div>
            ))}
          </div>

          <div data-reveal className="mt-5 flex items-center justify-between">
            {w.href ? (
              <Button asChild variant="solid" size="md">
                <a href={w.href} target="_blank" rel="noreferrer">
                  Full case study <ArrowUpRight className="size-3" />
                </a>
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-1.5">
              <Button size="icon" aria-label="Previous case" disabled={index === 0} onClick={() => onStep(-1)}>
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button size="icon" aria-label="Next case" disabled={index === works.length - 1} onClick={() => onStep(1)}>
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
