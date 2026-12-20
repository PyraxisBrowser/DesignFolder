import type { Side, Speed } from './data'

/**
 * The record. Two short generated loops, one per side, played through a little
 * surface noise. Nothing is streamed or downloaded.
 */
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12)

// Side A: slow, two hands, mostly space. Each step is an eighth at 66 bpm.
const A_BASS = [38, 43, 35, 45]
const A_TOP = [
  [62, 66, 69, 73, 69, 66, 0, 64],
  [62, 67, 71, 74, 71, 67, 0, 0],
  [59, 62, 66, 69, 66, 62, 0, 61],
  [61, 64, 69, 71, 69, 64, 0, 0],
]
// Side B: bass, hat and a stab. Each step is a sixteenth at 108 bpm.
const B_BASS = [40, 0, 0, 40, 0, 43, 0, 45, 0, 0, 40, 0, 47, 45, 43, 0]
const B_STAB = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]
const B_CHORDS = [
  [64, 67, 71, 74],
  [62, 66, 69, 74],
]

export class RecordAudio {
  private ac = new AudioContext()
  private out: GainNode
  private music: GainNode
  private noise: AudioBuffer
  private timer = 0
  private step = 0
  private next = 0
  private rate = 1
  constructor(private side: Side, speed: Speed) {
    const ac = this.ac
    this.out = ac.createGain()
    this.out.gain.value = 0
    const comp = ac.createDynamicsCompressor()
    this.out.connect(comp).connect(ac.destination)
    this.music = ac.createGain()
    const warm = ac.createBiquadFilter()
    warm.type = 'lowpass'
    warm.frequency.value = 5200
    this.music.connect(warm).connect(this.out)

    this.noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.02 + (Math.random() < 0.00012 ? Math.random() * 0.9 : 0)
    const hiss = ac.createBufferSource()
    hiss.buffer = this.noise
    hiss.loop = true
    const hg = ac.createGain()
    hg.gain.value = 0.35
    hiss.connect(hg).connect(this.out)
    hiss.start()

    this.setSpeed(speed)
    this.next = ac.currentTime + 0.5
    this.out.gain.setTargetAtTime(0.7, ac.currentTime + 0.05, 0.12)
    this.timer = window.setInterval(() => this.schedule(), 60)
  }

  setSpeed(speed: Speed) {
    this.rate = speed === 45 ? 45 / (100 / 3) : 1
  }
  setSide(side: Side) {
    this.side = side
    this.step = 0
    this.next = this.ac.currentTime + 0.9
  }

  private schedule() {
    const beat = (this.side === 'a' ? 60 / 66 / 2 : 60 / 108 / 4) / this.rate
    if (this.next < this.ac.currentTime - 1) this.next = this.ac.currentTime + 0.05
    while (this.next < this.ac.currentTime + 0.2) {
      if (this.side === 'a') this.playA(this.step, this.next, beat)
      else this.playB(this.step, this.next, beat)
      this.next += beat
      this.step++
    }
  }

  private tone(type: OscillatorType, freq: number, t: number, peak: number, attack: number, decay: number) {
    const o = this.ac.createOscillator()
    const g = this.ac.createGain()
    o.type = type
    o.frequency.value = freq * this.rate
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
    o.connect(g).connect(this.music)
    o.start(t)
    o.stop(t + attack + decay + 0.05)
  }

  private playA(step: number, t: number, beat: number) {
    const bar = Math.floor(step / 8) % 4
    const i = step % 8
    if (i === 0) {
      this.tone('sine', midi(A_BASS[bar]), t, 0.3, 0.02, beat * 9)
      this.tone('triangle', midi(A_BASS[bar] + 12), t, 0.06, 0.02, beat * 7)
    }
    const n = A_TOP[bar][i]
    if (n) {
      this.tone('sine', midi(n), t, 0.16, 0.012, 1.9)
      this.tone('triangle', midi(n + 12), t, 0.025, 0.006, 0.7)
    }
  }

  private playB(step: number, t: number, beat: number) {
    const i = step % 16
    const bar = Math.floor(step / 16) % 2
    if (i % 8 === 0) {
      const o = this.ac.createOscillator()
      const g = this.ac.createGain()
      o.frequency.setValueAtTime(130 * this.rate, t)
      o.frequency.exponentialRampToValueAtTime(44, t + 0.12)
      g.gain.setValueAtTime(0.6, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
      o.connect(g).connect(this.music)
      o.start(t)
      o.stop(t + 0.3)
    }
    if (i % 2 === 0 || i % 8 === 4) {
      const s = this.ac.createBufferSource()
      s.buffer = this.noise
      const f = this.ac.createBiquadFilter()
      f.type = i % 8 === 4 ? 'bandpass' : 'highpass'
      f.frequency.value = i % 8 === 4 ? 1600 : 7000
      const g = this.ac.createGain()
      const snare = i % 8 === 4
      g.gain.setValueAtTime(snare ? 9 : 3, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + (snare ? 0.16 : 0.05))
      s.connect(f).connect(g).connect(this.music)
      s.start(t, Math.random())
      s.stop(t + 0.2)
    }
    if (B_BASS[i]) this.tone('sawtooth', midi(B_BASS[i] - (bar ? 2 : 0)), t, 0.16, 0.005, beat * 1.7)
    if (B_STAB[i]) for (const n of B_CHORDS[bar]) this.tone('square', midi(n), t, 0.035, 0.004, 0.14)
  }

  stop() {
    clearInterval(this.timer)
    this.out.gain.setTargetAtTime(0, this.ac.currentTime, 0.08)
    setTimeout(() => this.ac.close(), 500)
  }
}
