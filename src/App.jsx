import { useCallback, useEffect, useRef, useState } from 'react'
import { TunnelScene } from '@/three/TunnelScene'
import { works } from '@/data/works'
import { useTheme } from '@/hooks/useTheme'
import { Header } from '@/components/Header'
import { Hud } from '@/components/Hud'
import { HoverPill } from '@/components/HoverPill'
import { CaseStudy } from '@/components/CaseStudy'
import { IndexDialog } from '@/components/IndexDialog'
import { ContactDialog } from '@/components/ContactDialog'
import { cn } from '@/lib/utils'

export default function App() {
  const canvasRef = useRef(null)
  const [scene, setScene] = useState(null)
  const [ready, setReady] = useState(false)
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const [caseIdx, setCaseIdx] = useState(-1)
  const [hover, setHover] = useState(-1)
  const [travelled, setTravelled] = useState(false)
  const [indexOpen, setIndexOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const { theme, toggle } = useTheme()
  const last = useRef(0)

  useEffect(() => {
    const s = new TunnelScene(canvasRef.current, works)
    const off = [
      s.on('ready', () => setReady(true)),
      s.on('index', (i) => {
        setDir(i >= last.current ? 1 : -1)
        last.current = i
        setIndex(i)
      }),
      s.on('hover', setHover),
      s.on('travel', () => setTravelled(true)),
      s.on('select', (i) => setCaseIdx(i)),
    ]
    setScene(s)
    window.__scene = s
    return () => {
      off.forEach((f) => f())
      s.dispose()
    }
  }, [])

  useEffect(() => scene?.setLight(theme === 'light'), [scene, theme])

  useEffect(() => {
    if (!scene) return
    if (caseIdx >= 0) scene.openCase(caseIdx)
    else scene.closeCase()
  }, [scene, caseIdx])

  const closeCase = useCallback(() => setCaseIdx(-1), [])
  const stepCase = useCallback((d) => setCaseIdx((i) => Math.min(works.length - 1, Math.max(0, i + d))), [])

  useEffect(() => {
    const onKey = (e) => {
      if (indexOpen || contactOpen) return
      if (caseIdx >= 0) {
        if (e.key === 'Escape') closeCase()
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') stepCase(1)
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') stepCase(-1)
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') scene?.step(1)
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') scene?.step(-1)
      if (e.key === 'Enter') setCaseIdx(last.current)
      if (e.key === 'Home') scene?.goTo(0)
      if (e.key === 'End') scene?.goTo(works.length - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [scene, caseIdx, indexOpen, contactOpen, closeCase, stepCase])

  const caseOpen = caseIdx >= 0
  const pickFromIndex = (i) => {
    setIndexOpen(false)
    scene?.goTo(i, 1.4)
  }

  return (
    <>
      <h1 className="sr-only">Lei Gabriel, web developer and graphic designer</h1>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn('fixed inset-0 h-full w-full', hover >= 0 && 'cursor-pointer', !caseOpen && 'cursor-grab')}
      />
      <Header
        theme={theme}
        onTheme={toggle}
        onIndex={() => setIndexOpen(true)}
        onContact={() => setContactOpen(true)}
        caseOpen={caseOpen}
        onClose={closeCase}
        visible={ready}
      />
      <Hud scene={scene} index={index} dir={dir} visible={ready && !caseOpen} showHint={!travelled && ready} />
      {caseOpen && <CaseStudy scene={scene} index={caseIdx} onStep={stepCase} />}
      <HoverPill hover={caseOpen ? -1 : hover} />
      <IndexDialog open={indexOpen} onOpenChange={setIndexOpen} onPick={pickFromIndex} />
      <ContactDialog open={contactOpen} onOpenChange={setContactOpen} />
    </>
  )
}
