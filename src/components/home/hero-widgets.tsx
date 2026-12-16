"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Megaphone, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

/** A two-tone "pressure horn" synthesised with WebAudio — no audio files shipped. */
export function HornButton() {
  const { t } = useI18n();
  const ctxRef = useRef<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);

  const honk = () => {
    if (playing) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = (ctxRef.current ??= new Ctor());
    void ctx.resume();
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2200;
    filter.connect(gain).connect(ctx.destination);
    // la-la-la musical horn: three short blasts
    const pattern: [number, number, number][] = [
      [0, 0.22, 392],
      [0.26, 0.22, 494],
      [0.52, 0.42, 440],
    ];
    for (const [start, dur, f] of pattern) {
      for (const mult of [1, 1.26]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f * mult;
        o.connect(filter);
        o.start(now + start);
        o.stop(now + start + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.02);
      gain.gain.setValueAtTime(0.18, now + start + dur - 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
    }
    setPlaying(true);
    window.setTimeout(() => setPlaying(false), 1000);
  };

  return (
    <button
      type="button"
      onClick={honk}
      aria-pressed={playing}
      className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-white/70 bg-white/10 px-4 text-sm font-bold text-white backdrop-blur hover:bg-white/20"
    >
      <Megaphone className={playing ? "size-4 animate-bounce" : "size-4"} aria-hidden />
      {playing ? t.home.hornStop : t.home.horn}
    </button>
  );
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallButton() {
  const { t } = useI18n();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [help, setHelp] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setDone(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const click = async () => {
    if (deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      setDeferred(null);
      if (outcome === "accepted") setDone(true);
      return;
    }
    setHelp((h) => !h);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={click}
        aria-expanded={help}
        className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-white/70 bg-white/10 px-4 text-sm font-bold text-white backdrop-blur hover:bg-white/20"
      >
        <Download className="size-4" aria-hidden />
        {t.home.install}
      </button>
      {(help || done) && (
        <div role="status" className="absolute left-0 top-full z-20 mt-2 w-72 rounded-xl border-2 border-ink bg-paper p-4 text-sm text-ink shadow-[4px_4px_0_#141414]">
          <div className="flex items-start justify-between gap-2">
            <p className="font-bold">{done ? t.home.installDone : t.home.installHowTitle}</p>
            <button type="button" onClick={() => { setHelp(false); setDone(false); }} aria-label={t.nav.close} className="-m-1 p-1">
              <X className="size-4" />
            </button>
          </div>
          {!done && (
            <ul className="mt-2 space-y-1.5 text-neutral-700">
              <li>{t.home.installHowIos}</li>
              <li>{t.home.installHowAndroid}</li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
