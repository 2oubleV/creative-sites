// Plumbing every Three.js piece needs, with no look of its own.
// const stage = createStage(document.querySelector('canvas'), { maxDpr: 2 })
// stage.onFrame((dt, t) => { ... }); stage.render = () => ink.render(scene, camera); stage.start()
import * as THREE from 'three'

export function createStage(canvas, { maxDpr = 2, fov = 40, antialias = true, alpha = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha, powerPreference: 'high-performance' })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200)
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
  const frameFns = [], resizeFns = []
  // pointer: x,y in [-1,1] with y up; sx,sy are the eased versions; speed is in screens per second.
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, speed: 0, down: false, seen: false }
  let dpr = Math.min(devicePixelRatio, maxDpr), last = 0, time = 0, slow = 0, fast = 0, lastX = 0, lastY = 0

  const stage = {
    renderer, scene, camera, pointer, width: 1, height: 1,
    get reducedMotion() { return motionQuery.matches },
    get dpr() { return dpr },
    render: () => renderer.render(scene, camera),
    onFrame(fn) { frameFns.push(fn); return () => frameFns.splice(frameFns.indexOf(fn), 1) },
    onResize(fn) { resizeFns.push(fn); fn(stage.width, stage.height, dpr) },
    start() { renderer.setAnimationLoop(tick) },
    stop() { renderer.setAnimationLoop(null) },
  }

  function resize() {
    stage.width = canvas.clientWidth || innerWidth; stage.height = canvas.clientHeight || innerHeight
    renderer.setPixelRatio(dpr); renderer.setSize(stage.width, stage.height, false)
    camera.aspect = stage.width / stage.height; camera.updateProjectionMatrix()
    for (const fn of resizeFns) fn(stage.width, stage.height, dpr)
  }
  function tick(now) {
    const raw = last ? (now - last) / 1000 : 1 / 60; last = now
    const dt = Math.min(raw, 1 / 20) // a tab coming back from sleep must not teleport everything
    time += dt
    const k = 1 - Math.exp(-10 * dt) // same easing at 60 and 120 Hz
    pointer.sx += (pointer.x - pointer.sx) * k; pointer.sy += (pointer.y - pointer.sy) * k
    pointer.speed += (Math.hypot(pointer.x - lastX, pointer.y - lastY) / 2 / dt - pointer.speed) * k
    lastX = pointer.x; lastY = pointer.y
    // Adaptive resolution: drop fast, recover slowly, never below 1.
    if (raw < 0.2) { slow = raw > 1 / 45 ? slow + 1 : 0; fast = raw < 1 / 55 ? fast + 1 : 0 }
    if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); slow = 0; resize() }
    if (fast > 900 && dpr < Math.min(devicePixelRatio, maxDpr)) { dpr = Math.min(dpr + 0.25, devicePixelRatio, maxDpr); fast = 0; resize() }
    for (const fn of frameFns) fn(dt, time)
    stage.render(dt, time)
  }
  const track = e => {
    const r = canvas.getBoundingClientRect()
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1; pointer.y = 1 - ((e.clientY - r.top) / r.height) * 2
    if (!pointer.seen) { pointer.seen = true; lastX = pointer.sx = pointer.x; lastY = pointer.sy = pointer.y }
  }
  addEventListener('pointermove', track, { passive: true })
  addEventListener('pointerdown', e => { track(e); pointer.down = true }, { passive: true })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { pointer.down = false })
  addEventListener('visibilitychange', () => { last = 0 })
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  new ResizeObserver(resize).observe(canvas)
  resize()
  return stage
}
