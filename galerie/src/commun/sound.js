// Synthesised sound, no audio files. Browsers only allow it after a click, tap or key press.
// const sound = createSound(); addEventListener('pointerdown', () => sound.unlock(), { once: true })
// sound.pluck(440); sound.thud(); sound.whoosh(); const rain = sound.bed({ freq: 900 }); rain.level(0.2)
export function createSound({ volume = 0.5 } = {}) {
  let ctx, master, noiseBuffer, muted = false
  const ready = () => ctx && ctx.state === 'running' && !muted
  function noise() { const n = ctx.createBufferSource(); n.buffer = noiseBuffer; n.loop = true; return n }
  function env(peak, attack, decay, when = ctx.currentTime) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, when)
    g.gain.exponentialRampToValueAtTime(peak, when + attack); g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay); g.connect(master); return g
  }
  return {
    get muted() { return muted },
    // creating the context takes time: do it before the first gesture, it stays silent until unlock()
    preparer() {
      if (!ctx) {
        ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = muted ? 0 : volume
        const limiter = ctx.createDynamicsCompressor(); master.connect(limiter).connect(ctx.destination)
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
    },
    async unlock() {
      this.preparer()
      if (ctx.state === 'suspended') await ctx.resume()
    },
    setMuted(value) { muted = value; if (ctx) master.gain.setTargetAtTime(value ? 0 : volume, ctx.currentTime, 0.05) },
    pluck(freq = 440, { peak = 0.3, decay = 0.6, type = 'triangle' } = {}) {
      if (!ready()) return; const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.connect(env(peak, 0.005, decay)); o.start(); o.stop(ctx.currentTime + decay + 0.1)
    },
    thud({ freq = 120, peak = 0.6, decay = 0.25 } = {}) {
      if (!ready()) return; const o = ctx.createOscillator(), t = ctx.currentTime; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq / 3, t + decay); o.connect(env(peak, 0.003, decay)); o.start(); o.stop(t + decay + 0.1)
    },
    whoosh({ from = 300, to = 2400, peak = 0.25, time = 0.4 } = {}) {
      if (!ready()) return; const n = noise(), f = ctx.createBiquadFilter(), t = ctx.currentTime; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + time)
      n.connect(f).connect(env(peak, time * 0.4, time * 0.6)); n.start(); n.stop(t + time + 0.1)
    },
    // a held tone, silent until level() is raised
    tone({ freq = 220, type = 'sine' } = {}) {
      if (!ctx) throw new Error('call unlock() before tone()')
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; g.gain.value = 0; o.connect(g).connect(master); o.start()
      return { freq: v => o.frequency.setTargetAtTime(v, ctx.currentTime, 0.02), level: v => g.gain.setTargetAtTime(v, ctx.currentTime, 0.06), stop: () => o.stop() }
    },
    bed({ freq = 600, q = 0.5, type = 'lowpass' } = {}) {
      if (!ctx) throw new Error('call unlock() before bed()')
      const n = noise(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0
      n.connect(f).connect(g).connect(master); n.start()
      return { level: v => g.gain.setTargetAtTime(v, ctx.currentTime, 0.3), tone: v => f.frequency.setTargetAtTime(v, ctx.currentTime, 0.2), stop: () => n.stop() }
    },
  }
}
