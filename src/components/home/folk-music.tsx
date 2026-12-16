"use client";
import { useEffect, useRef, useState } from "react";
import { Music, Pause } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { withBase } from "@/lib/utils";

export const SONG_PATH = "/audio/rail-gadi-chale.mp3";

/* ---------- Original folk-style tune (LAGAAM's own composition) ---------- */
// Notes of a Maand-flavoured scale on D.
const N: Record<string, number> = {
  S: 293.66, R: 329.63, G: 369.99, M: 392.0, P: 440.0, D: 493.88, Ni: 554.37, "S'": 587.33,
};
type Step = [note: string | null, eighths: number];
const PHRASE_A: Step[] = [["P", 1], ["D", 1], ["P", 1], ["M", 1], ["G", 1], ["R", 1], ["S", 2], ["R", 1], ["G", 1], ["M", 1], ["P", 3], [null, 2]];
const PHRASE_B: Step[] = [["S'", 2], ["Ni", 1], ["D", 1], ["P", 2], ["M", 1], ["G", 1], ["R", 1], ["G", 1], ["R", 1], ["S", 3], [null, 2]];
const PHRASE_C: Step[] = [["G", 1], ["M", 1], ["P", 1], ["D", 1], ["Ni", 2], ["D", 1], ["P", 1], ["M", 1], ["P", 1], ["G", 1], ["R", 1], ["S", 2], [null, 2]];
const MELODY: Step[] = [...PHRASE_A, ...PHRASE_B, ...PHRASE_C, ...PHRASE_B];
const MELODY_LEN = MELODY.reduce((n, [, l]) => n + l, 0); // 64 eighths
const EIGHTH = 0.25; // seconds (quarter = 120 bpm)
// Keherwa-like dholak: low "dha" and high "ta" per bar of 8 eighths
const DHA = new Set([0, 3, 6]);
const TA = new Set([2, 4, 7]);

class FolkSynth {
  ctx: AudioContext;
  out: GainNode;
  drone: OscillatorNode[] = [];
  timer = 0;
  step = 0;
  next = 0;
  noise: AudioBuffer;
  starts = new Map<number, Step>();

  constructor(Ctor: typeof AudioContext) {
    this.ctx = new Ctor();
    this.out = this.ctx.createGain();
    this.out.gain.value = 0.0001;
    this.out.connect(this.ctx.destination);
    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.3, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    let pos = 0;
    for (const s of MELODY) {
      this.starts.set(pos, s);
      pos += s[1];
    }
  }

  start() {
    const { ctx } = this;
    void ctx.resume();
    const t = ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(0.0001, t);
    this.out.gain.exponentialRampToValueAtTime(0.5, t + 0.4);
    this.whistle(t + 0.05);
    // tanpura-like drone on Sa and Pa
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    const dg = ctx.createGain();
    dg.gain.value = 0.05;
    lp.connect(dg).connect(this.out);
    this.drone = [N.S / 2, N.P / 2, N.S / 4].map((f) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.connect(lp);
      o.start(t + 1.2);
      return o;
    });
    this.step = 0;
    this.next = t + 1.2;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  stop() {
    const t = this.ctx.currentTime;
    window.clearInterval(this.timer);
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(this.out.gain.value, t);
    this.out.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    this.drone.forEach((o) => o.stop(t + 0.35));
    this.drone = [];
  }

  schedule() {
    while (this.next < this.ctx.currentTime + 0.15) {
      const i = this.step % MELODY_LEN;
      const s = this.starts.get(i);
      if (s && s[0]) this.note(N[s[0]], this.next, s[1] * EIGHTH);
      const beat = i % 8;
      if (DHA.has(beat)) this.dha(this.next);
      if (TA.has(beat)) this.ta(this.next);
      this.chug(this.next);
      this.next += EIGHTH;
      this.step++;
    }
  }

  /** Reedy, ornamented lead (algoza / shehnai-ish). */
  note(f: number, t: number, dur: number) {
    const { ctx } = this;
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(f * 0.97, t); // little meend into the note
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.frequency.value = 5.5;
    vg.gain.value = f * 0.008;
    vib.connect(vg).connect(o.frequency);
    const bp = ctx.createBiquadFilter();
    bp.type = "lowpass";
    bp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.03);
    g.gain.setValueAtTime(0.09, t + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(bp).connect(g).connect(this.out);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.02);
    vib.stop(t + dur + 0.02);
  }

  dha(t: number) {
    const { ctx } = this;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 0.26);
  }

  ta(t: number) {
    this.noiseHit(t, 2600, 0.16, 0.06);
  }

  /** Soft "chhuk" of the rail engine on every eighth. */
  chug(t: number) {
    this.noiseHit(t, 700, 0.05, 0.09);
  }

  noiseHit(t: number, freq: number, level: number, dur: number) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.out);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  /** Two-tone engine whistle to start the journey. */
  whistle(t: number) {
    const { ctx } = this;
    for (const f of [784, 988]) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(f * 0.94, t);
      o.frequency.linearRampToValueAtTime(f, t + 0.15);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.08, t + 0.08);
      g.gain.setValueAtTime(0.08, t + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(this.out);
      o.start(t);
      o.stop(t + 1.15);
    }
  }
}

export function FolkMusicButton({ hasSong = false }: { hasSong?: boolean }) {
  const { locale } = useI18n();
  const [playing, setPlaying] = useState(false);
  const synth = useRef<FolkSynth | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      synth.current?.stop();
      audio.current?.pause();
    };
  }, []);

  const toggle = () => {
    if (hasSong) {
      audio.current ??= Object.assign(new Audio(withBase(SONG_PATH)), { loop: true, volume: 0.7 });
      if (playing) audio.current.pause();
      else void audio.current.play();
    } else {
      if (!synth.current) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        synth.current = new FolkSynth(Ctor);
      }
      if (playing) synth.current.stop();
      else synth.current.start();
    }
    setPlaying((p) => !p);
    document.documentElement.toggleAttribute("data-music", !playing);
  };

  const hi = locale === "hi";
  const label = hasSong ? (hi ? "रेल गाड़ी चाले" : "Rail Gadi Chale") : hi ? "राजस्थानी धुन" : "Rajasthani dhun";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-white/70 bg-white/10 px-4 text-sm font-bold text-white backdrop-blur hover:bg-white/20 aria-pressed:border-signal aria-pressed:bg-signal aria-pressed:text-ink"
    >
      {playing ? <Pause className="size-4" aria-hidden /> : <Music className="size-4" aria-hidden />}
      {label}
      {playing && (
        <span aria-hidden className="flex h-3 items-end gap-0.5">
          <span className="eq-bar h-full w-0.5 bg-current" />
          <span className="eq-bar h-full w-0.5 bg-current [animation-delay:.15s]" />
          <span className="eq-bar h-full w-0.5 bg-current [animation-delay:.3s]" />
        </span>
      )}
    </button>
  );
}
