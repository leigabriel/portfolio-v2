import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { works } from '@/data/works'
import { cn, pad } from '@/lib/utils'

/* Big title that swaps per card: chars rise in with a blur, the old one lifts away. */
function TitleSwap({ index, dir }) {
  const [layers, setLayers] = useState([{ key: index, text: works[index].title, accent: works[index].accent }])
  const refs = useRef({})

  useEffect(() => {
    setLayers((l) => {
      if (l[l.length - 1].key === index) return l
      return [...l, { key: index, text: works[index].title, accent: works[index].accent }]
    })
  }, [index])

  useLayoutEffect(() => {
    if (layers.length < 2) {
      const first = refs.current[layers[0].key]
      if (first && !first.dataset.in) {
        first.dataset.in = '1'
        animateIn(first, 1)
      }
      return
    }
    const cur = layers[layers.length - 1]
    const olds = layers.slice(0, -1)
    olds.forEach((o) => {
      const el = refs.current[o.key]
      if (!el) return
      gsap.to(el.querySelectorAll('[data-c]'), {
        yPercent: -dir * 45,
        opacity: 0,
        filter: 'blur(10px)',
        duration: 0.5,
        stagger: 0.012,
        ease: 'power2.in',
        onComplete: () => setLayers((l) => l.filter((x) => x.key !== o.key)),
      })
      gsap.to(el.querySelector('[data-dot]'), { opacity: 0, duration: 0.3 })
    })
    const el = refs.current[cur.key]
    if (el && !el.dataset.in) {
      el.dataset.in = '1'
      animateIn(el, dir)
    }
  }, [layers, dir])

  return (
    <div className="relative">
      {layers.map((l, n) => (
        <div
          key={l.key}
          ref={(el) => (refs.current[l.key] = el)}
          className={cn('flex items-center text-[clamp(46px,5.6vw,108px)]', n > 0 || layers.length > 1 ? 'absolute inset-x-0 top-0' : '')}
          aria-hidden={n !== layers.length - 1}
        >
          <span
            data-dot
            className="mr-[0.12em] size-[0.17em] shrink-0 translate-y-[0.1em] rounded-full"
            style={{ background: l.accent, boxShadow: `0 0 0.6em ${l.accent}66` }}
          />
          <h2 className="display whitespace-nowrap text-[1em] text-(--fg)">
            {[...l.text].map((c, i) => (
              <span key={i} data-c className="inline-block will-change-transform" style={{ whiteSpace: 'pre' }}>
                {c}
              </span>
            ))}
          </h2>
        </div>
      ))}
    </div>
  )
}

function animateIn(el, dir) {
  gsap.fromTo(
    el.querySelectorAll('[data-c]'),
    { yPercent: dir * 70, opacity: 0, filter: 'blur(12px)' },
    { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 1.0, stagger: 0.028, ease: 'expo.out' },
  )
  gsap.fromTo(el.querySelector('[data-dot]'), { scale: 0 }, { scale: 1, duration: 0.8, ease: 'back.out(2)' })
}

function Ticks({ scene, index }) {
  const barRef = useRef(null)
  const lineRef = useRef(null)
  const N = works.length

  useEffect(() => {
    if (!scene) return
    return scene.on('progress', (p) => {
      const bar = barRef.current
      if (!bar) return
      const ticks = bar.children
      for (let i = 0; i < N; i++) {
        const d = Math.abs(i - p)
        const k = Math.exp(-d * d * 1.6)
        const t = ticks[i]
        t.style.transform = `scaleY(${(0.55 + k * 1.45).toFixed(3)})`
        t.style.opacity = (0.35 + k * 0.65).toFixed(3)
      }
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${Math.min(Math.max(p / (N - 1), 0), 1).toFixed(4)})`
    })
  }, [scene, N])

  return (
    <div className="absolute bottom-[clamp(14px,2.6vw,36px)] right-[clamp(16px,2.6vw,40px)] hidden flex-col items-stretch gap-1.5 sm:flex">
      <div ref={barRef} className="flex h-5 items-end justify-between gap-[9px]">
        {works.map((w, i) => (
          <span
            key={w.id}
            className="h-2.5 w-px origin-bottom transition-colors duration-500"
            style={{ background: i === index ? w.accent : 'var(--faint)' }}
          />
        ))}
      </div>
      <div className="h-px w-full bg-(--line)">
        <div ref={lineRef} className="h-full origin-left bg-(--fg)/60" style={{ transform: 'scaleX(0)' }} />
      </div>
    </div>
  )
}

export function Hud({ scene, index, dir, visible, showHint }) {
  const w = works[index]
  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-0 z-20 px-[clamp(16px,2.6vw,40px)] transition-[opacity,transform,filter] duration-700',
        visible ? 'opacity-100' : 'translate-y-3 opacity-0 blur-md',
      )}
    >
      <div className="absolute bottom-[clamp(18px,3vw,44px)] left-[clamp(16px,2.6vw,40px)] right-[clamp(16px,2.6vw,40px)]">
        <p className="ui mb-2.5 text-[10px] tabular-nums text-(--fg)">
          {pad(index + 1)} <span className="text-(--faint)">/ {works.length}</span>
        </p>
        <TitleSwap index={index} dir={dir} />
        <p className="ui mt-3 text-[clamp(10px,0.85vw,12px)] text-(--muted)">
          <span className="text-(--fg)">{w.tagline}</span>
          {w.meta.map((m) => (
            <span key={m}> · {m}</span>
          ))}
        </p>
        <p
          className={cn(
            'ui mt-3 hidden items-center gap-2 text-[10px] text-(--faint) transition-opacity duration-700 sm:flex',
            showHint ? 'opacity-100' : 'opacity-0',
          )}
        >
          <span className="h-px w-4 bg-(--faint)" />
          Scroll to travel · click a card to open
        </p>
      </div>
      <Ticks scene={scene} index={index} />
    </div>
  )
}
