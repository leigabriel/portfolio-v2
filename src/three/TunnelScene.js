import * as THREE from 'three'
import gsap from 'gsap'
import { CardCanvas, loadImage } from './cardCanvas'
import { createGlare } from './glare'
import { clamp } from '@/lib/utils'

const CFG = {
  fov: 38,
  d0: 3.4, // camera distance to the current card
  dz: 1.0, // depth gained per card
  radius: 1.2,
  a0: 2.62, // screen angle of the current card (rad)
  dTheta: 0.7, // angle step per card
  area: 0.44, // card area in world units²
  vanish: [0.04, 0.05], // vanishing point offset (fraction of viewport)
  detailDepth: 5,
}

const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

const vertexShader = /* glsl */ `
  uniform vec2 uSize;
  uniform float uBend;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float nx = p.x / (uSize.x * 0.5);
    float ny = p.y / (uSize.y * 0.5);
    p.z += uBend * uSize.x * (0.2 * nx * nx + 0.07 * ny * ny * nx);
    p.z += uBend * sin(ny * 2.4 + uTime * 0.9) * 0.012;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`
const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uBright;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    gl_FragColor = vec4(c.rgb * uBright, c.a * uOpacity);
  }
`

export class TunnelScene {
  constructor(canvas, works, opts = {}) {
    this.canvas = canvas
    this.works = works
    this.N = works.length
    this.listeners = {}
    this.light = false
    this.mouse = new THREE.Vector2(0, 0)
    this.mouseSmooth = new THREE.Vector2(0, 0)
    this.pointer = { x: -1, y: -1, inside: false }
    this.hovered = -1
    this.progress = -4
    this.target = 0
    this.index = 0
    this.open = new Float32Array(this.N) // per-card detail mix
    this.hover = new Float32Array(this.N)
    this.intro = 0
    this.detailRect = null
    this.activeDetail = -1
    this.videoEl = null
    this.disposed = false
    this.ready = false

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(this.dpr)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(CFG.fov, 1, 0.1, 60)
    this.glare = createGlare()
    this.scene.add(this.glare)

    this.cards = []
    this.raycaster = new THREE.Raycaster()
    this.clock = { last: performance.now(), elapsed: 0 }
    this.tmpQ = new THREE.Quaternion()
    this.tmpE = new THREE.Euler()
    this.tmpV = new THREE.Vector3()
    this.detailQ = new THREE.Quaternion()

    this.texSize = (window.innerWidth < 700 ? 896 : 1280)
    this.resize()
    this.bind()
    this.build().then(() => {
      if (this.disposed) return
      this.ready = true
      this.emit('ready')
      this.playIntro()
    })
    this.renderer.setAnimationLoop(() => this.frame())
  }

  /* ---------- events ---------- */
  on(name, fn) {
    ;(this.listeners[name] ||= new Set()).add(fn)
    return () => this.listeners[name].delete(fn)
  }
  emit(name, ...a) {
    this.listeners[name]?.forEach((fn) => fn(...a))
  }

  /* ---------- build ---------- */
  async build() {
    if (document.fonts?.load) {
      await Promise.all([
        document.fonts.load('700 32px "Bricolage Grotesque Variable"'),
        document.fonts.ready,
      ]).catch(() => {})
    }
    const images = await Promise.all(this.works.map((w) => loadImage(w.image)))
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy()

    this.works.forEach((work, i) => {
      const cc = new CardCanvas(work, this.texSize)
      cc.draw(images[i])
      const tex = new THREE.CanvasTexture(cc.canvas)
      tex.anisotropy = Math.min(8, maxAniso)
      tex.generateMipmaps = true
      tex.minFilter = THREE.LinearMipmapLinearFilter

      const r = work.ratio
      const h = Math.sqrt(CFG.area / r)
      const w = h * r
      const geo = new THREE.PlaneGeometry(w, h, 28, 14)
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: tex },
          uOpacity: { value: 0 },
          uBright: { value: 1 },
          uBend: { value: 1 },
          uTime: { value: 0 },
          uSize: { value: new THREE.Vector2(w, h) },
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.frustumCulled = false
      mesh.userData = { i, w, h, cc, tex, image: images[i] }
      mesh.visible = false
      this.scene.add(mesh)
      this.cards.push(mesh)
    })
  }

  playIntro() {
    gsap.to(this, { progress: 0, duration: 2.6, ease: 'expo.out' })
    gsap.to(this, { intro: 1, duration: 1.6, ease: 'power2.out' })
  }

  /* ---------- input ---------- */
  bind() {
    const el = this.canvas
    this._onResize = () => this.resize()
    this._onMove = (e) => {
      const r = el.getBoundingClientRect()
      this.pointer.x = e.clientX - r.left
      this.pointer.y = e.clientY - r.top
      this.pointer.inside = true
      this.mouse.set((this.pointer.x / r.width) * 2 - 1, -((this.pointer.y / r.height) * 2 - 1))
      if (this.drag) this.dragMove(e)
    }
    this._onLeave = () => {
      this.pointer.inside = false
      this.mouse.set(0, 0)
    }
    this._onWheel = (e) => {
      if (this.detailActive) return
      e.preventDefault()
      const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      this.nudge(clamp(d, -120, 120) * 0.0021)
    }
    this._onDown = (e) => {
      if (this.detailActive) return
      this.drag = { x: e.clientX, y: e.clientY, moved: 0, last: e.clientY, t: performance.now() }
      el.setPointerCapture?.(e.pointerId)
    }
    this._onUp = (e) => {
      if (!this.drag) return
      const moved = this.drag.moved
      this.drag = null
      el.releasePointerCapture?.(e.pointerId)
      if (moved < 6) this.click()
      else this.scheduleSnap()
    }
    window.addEventListener('resize', this._onResize)
    el.addEventListener('pointermove', this._onMove)
    el.addEventListener('pointerleave', this._onLeave)
    el.addEventListener('wheel', this._onWheel, { passive: false })
    el.addEventListener('pointerdown', this._onDown)
    el.addEventListener('pointerup', this._onUp)
    el.addEventListener('pointercancel', this._onUp)
  }

  dragMove(e) {
    const dy = e.clientY - this.drag.last
    const dx = e.movementX || 0
    this.drag.last = e.clientY
    this.drag.moved += Math.abs(dy) + Math.abs(dx)
    if (this.drag.moved > 6) this.nudge(-(dy + dx * 0.0) * 0.0055)
  }

  nudge(dp) {
    if (!this.ready) return
    this.snapTween?.kill()
    this.target = clamp(this.target + dp, -0.35, this.N - 0.65)
    this.emit('travel')
    this.scheduleSnap()
  }

  scheduleSnap() {
    clearTimeout(this._snap)
    this._snap = setTimeout(() => this.snapTo(Math.round(clamp(this.target, 0, this.N - 1))), 140)
  }

  snapTo(i, duration = 0.7) {
    this.snapTween?.kill()
    const state = { v: this.target }
    this.snapTween = gsap.to(state, {
      v: i,
      duration,
      ease: 'power3.out',
      onUpdate: () => (this.target = state.v),
    })
  }

  goTo(i, duration = 1.1) {
    this.snapTo(clamp(i, 0, this.N - 1), duration)
  }
  step(dir) {
    this.goTo(this.index + dir)
  }

  /* ---------- picking ---------- */
  pick() {
    if (!this.pointer.inside || this.detailActive || this.drag?.moved > 6) return -1
    const r = this.canvas.getBoundingClientRect()
    this.raycaster.setFromCamera(
      new THREE.Vector2((this.pointer.x / r.width) * 2 - 1, -((this.pointer.y / r.height) * 2 - 1)),
      this.camera,
    )
    const live = this.cards.filter((m) => m.visible && m.material.uniforms.uOpacity.value > 0.35)
    const hit = this.raycaster.intersectObjects(live, false)[0]
    return hit ? hit.object.userData.i : -1
  }

  click() {
    const i = this.pick()
    if (i < 0) return
    this.emit('select', i)
  }

  /* ---------- detail ---------- */
  setDetailRect(rect) {
    this.detailRect = rect
  }

  get detailActive() {
    return this.activeDetail >= 0
  }

  openCase(i) {
    if (!this.ready) return
    const swap = this.activeDetail >= 0 && this.activeDetail !== i
    const prev = this.activeDetail
    this.activeDetail = i
    this.snapTween?.kill()
    const dur = swap ? 1.0 : 1.25
    const tgt = { v: this.target }
    this.snapTween = gsap.to(tgt, { v: i, duration: dur, ease: 'expo.inOut', onUpdate: () => (this.target = tgt.v) })
    if (swap) gsap.to(this.open, { [prev]: 0, duration: dur * 0.85, ease: 'expo.inOut' })
    gsap.to(this.open, { [i]: 1, duration: dur, ease: 'expo.inOut', overwrite: false })
    this.startVideo(i)
  }

  closeCase() {
    const i = this.activeDetail
    if (i < 0) return
    this.activeDetail = -1
    gsap.to(this.open, { [i]: 0, duration: 1.0, ease: 'expo.inOut' })
    this.stopVideo()
  }

  startVideo(i) {
    this.stopVideo()
    const w = this.works[i]
    if (!w.video) return
    const v = document.createElement('video')
    v.src = w.video
    v.muted = true
    v.loop = true
    v.playsInline = true
    v.crossOrigin = 'anonymous'
    v.preload = 'auto'
    this.videoEl = v
    this.videoIdx = i
    v.play().catch(() => {})
  }
  stopVideo() {
    if (!this.videoEl) return
    const i = this.videoIdx
    const v = this.videoEl
    this.videoEl = null
    v.pause()
    v.removeAttribute('src')
    v.load()
    // settle back to the still after the card has left the foreground
    setTimeout(() => {
      if (this.disposed || this.videoEl) return
      const m = this.cards[i]
      m.userData.cc.draw(m.userData.image)
      m.userData.tex.needsUpdate = true
    }, 1100)
  }

  /* ---------- theme ---------- */
  setLight(light) {
    this.light = light
  }

  /* ---------- layout ---------- */
  resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.w = w
    this.h = h
    this.renderer.setSize(w, h, false)
    this.aspect = w / h
    this.fit = this.aspect < 1 ? clamp(this.aspect * 1.5, 0.6, 1) : 1
    // keep the helix readable on portrait screens
    this.camera.fov = this.aspect < 1 ? 2 * Math.atan(Math.tan((CFG.fov * Math.PI) / 360) / Math.max(this.aspect, 0.55) * 0.95) * (180 / Math.PI) : CFG.fov
    this.camera.aspect = this.aspect
    this.glare.material.uniforms.uAspect.value = this.aspect
    this.applyView(this._D || 0)
  }

  applyView(D) {
    const k = 1 - D
    this.camera.setViewOffset(
      this.w,
      this.h,
      -CFG.vanish[0] * this.w * k,
      -CFG.vanish[1] * this.h * k,
      this.w,
      this.h,
    )
    this.camera.updateProjectionMatrix()
    this.glare.material.uniforms.uCenter.value.set(0.5 + CFG.vanish[0] * k, 0.5 - CFG.vanish[1] * k)
  }

  /* ---------- frame ---------- */
  detailPose(m, out) {
    const rect = this.detailRect
    const { w, h } = m.userData
    const D = CFG.detailDepth
    const halfH = Math.tan((this.camera.fov * Math.PI) / 360) * D
    const pxToWorld = (2 * halfH) / this.h
    let cx = this.w * 0.28, cy = this.h * 0.5, bw = this.w * 0.5, bh = this.h * 0.6
    if (rect) {
      cx = rect.x + rect.w / 2
      cy = rect.y + rect.h / 2
      bw = rect.w
      bh = rect.h
    }
    const fit = Math.min((bw * pxToWorld) / w, (bh * pxToWorld) / h)
    out.pos.set((cx - this.w / 2) * pxToWorld, -(cy - this.h / 2) * pxToWorld, -D)
    out.scale = fit
  }

  frame() {
    if (this.disposed) return
    const now = performance.now()
    const dt = Math.min((now - this.clock.last) / 1000, 0.05)
    this.clock.last = now
    this.clock.elapsed += dt
    const t = this.clock.elapsed
    if (!this.ready) {
      this.renderer.render(this.scene, this.camera)
      return
    }

    // progress follows the target with damping once the intro has settled
    if (this.intro >= 0.999 || this.activeDetail >= 0) {
      this.progress += (this.target - this.progress) * (1 - Math.exp(-dt * 7))
    } else {
      this.target = Math.max(this.target, this.progress)
    }
    const p = this.progress
    const idx = clamp(Math.round(p), 0, this.N - 1)
    if (idx !== this.index) {
      this.index = idx
      this.emit('index', idx)
    }
    this.emit('progress', p)

    // overall detail factor
    let D = 0
    for (let i = 0; i < this.N; i++) D = Math.max(D, this.open[i])
    if (Math.abs(D - (this._D ?? -1)) > 0.0005) {
      this._D = D
      this.applyView(D)
      this.emit('detail', D)
    }

    // pointer parallax
    this.mouseSmooth.lerp(this.mouse, 1 - Math.exp(-dt * 4))
    const par = 1 - D
    this.camera.position.set(this.mouseSmooth.x * 0.16 * par, this.mouseSmooth.y * 0.1 * par, 0)
    this.camera.lookAt(this.mouseSmooth.x * 0.1 * par, this.mouseSmooth.y * 0.06 * par, -6)

    // hover
    const hit = this.pick()
    if (hit !== this.hovered) {
      this.hovered = hit
      this.emit('hover', hit)
    }

    const pose = { pos: new THREE.Vector3(), scale: 1 }
    const q = this.tmpQ
    const e = this.tmpE
    for (const m of this.cards) {
      const { i, w, h } = m.userData
      const rel = i - p
      const depth = CFG.d0 + rel * CFG.dz
      const ang = CFG.a0 + rel * CFG.dTheta
      const r = CFG.radius * this.fit * (1 + Math.max(rel, 0) * 0.015)
      const o = this.open[i]

      this.hover[i] += ((this.hovered === i ? 1 : 0) - this.hover[i]) * (1 - Math.exp(-dt * 10))

      // fade: gone behind the camera, soft fog far away
      let alpha =
        smooth(0.9, 2.0, depth) * (1 - smooth(9, 17, depth)) * (0.35 + 0.65 * smooth(-3.8, 0.2, rel))
      alpha *= this.intro
      const tunnelOp = alpha * (1 - 0.86 * D * (1 - o))
      const opacity = tunnelOp * (1 - o) + o * 1
      if (opacity < 0.003) {
        m.visible = false
        continue
      }
      m.visible = true

      const hash = Math.sin(i * 12.9898) * 43758.5453
      const rnd = hash - Math.floor(hash) - 0.5
      e.set(Math.sin(ang) * 0.32 + rnd * 0.1, -Math.cos(ang) * 0.42 + rnd * 0.12, rnd * 0.55 - (ang - CFG.a0) * 0.05 * Math.sin(i), 'XYZ')
      q.setFromEuler(e)

      const sc = (1 + 0.2 * Math.exp(-rel * rel * 2.4)) * (1 + 0.07 * this.hover[i]) * this.fit
      m.position.set(Math.cos(ang) * r, Math.sin(ang) * r, -depth)
      m.quaternion.copy(q)
      m.scale.setScalar(sc)

      if (o > 0.0001) {
        this.detailPose(m, pose)
        m.position.lerp(pose.pos, o)
        m.quaternion.slerp(this.detailQ.identity(), o)
        m.scale.setScalar(sc + (pose.scale - sc) * o)
      }
      m.renderOrder = o > 0.01 ? 50 : -depth

      const u = m.material.uniforms
      u.uOpacity.value = opacity
      u.uBend.value = (1 - o) * (1 - this.hover[i] * 0.35)
      u.uBright.value = 1 + this.hover[i] * 0.06
      u.uTime.value = t
    }

    // live video texture for the open case
    if (this.videoEl && this.videoEl.readyState >= 2) {
      const m = this.cards[this.videoIdx]
      m.userData.cc.draw(this.videoEl)
      m.userData.tex.needsUpdate = true
    }

    const gu = this.glare.material.uniforms
    gu.uRot.value = p * 0.55 + t * 0.03
    gu.uPulse.value = Math.sin(t * 1.3)
    gu.uIntensity.value = (this.light ? 1.05 : 0.95) * (this.aspect < 1 ? 0.8 : 1) * (1 - 0.75 * D) * this.intro

    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    clearTimeout(this._snap)
    gsap.killTweensOf(this)
    gsap.killTweensOf(this.open)
    window.removeEventListener('resize', this._onResize)
    const el = this.canvas
    el.removeEventListener('pointermove', this._onMove)
    el.removeEventListener('pointerleave', this._onLeave)
    el.removeEventListener('wheel', this._onWheel)
    el.removeEventListener('pointerdown', this._onDown)
    el.removeEventListener('pointerup', this._onUp)
    el.removeEventListener('pointercancel', this._onUp)
    this.stopVideo()
    this.cards.forEach((m) => {
      m.geometry.dispose()
      m.material.uniforms.uMap.value.dispose()
      m.material.dispose()
    })
    this.glare.geometry.dispose()
    this.glare.material.dispose()
    this.renderer.dispose()
  }
}
