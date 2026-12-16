"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Play, RotateCcw } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";

const W = 360;
const H = 560;
const LANES = 3;
const LANE_W = 80;
const ROAD_X = (W - LANE_W * LANES) / 2;
const BEST_KEY = "lagaam_game_best";
const COLOURS = ["#DC2626", "#7F1D1D", "#1E3A8A", "#EA580C", "#4C1D95", "#0E7490"];

interface Bus { lane: number; y: number; colour: string; speed: number }

const laneX = (lane: number) => ROAD_X + lane * LANE_W + LANE_W / 2;

function drawBus(ctx: CanvasRenderingContext2D, b: Bus) {
  const x = laneX(b.lane) - 28;
  const y = b.y;
  ctx.fillStyle = "#141414";
  ctx.fillRect(x - 3, y + 14, 4, 16);
  ctx.fillRect(x + 55, y + 14, 4, 16);
  ctx.fillRect(x - 3, y + 84, 4, 16);
  ctx.fillRect(x + 55, y + 84, 4, 16);
  ctx.fillStyle = b.colour;
  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, 56, 112, 10);
  ctx.fill();
  ctx.stroke();
  // windscreen (bus drives towards the player: front at bottom)
  ctx.fillStyle = "#1E293B";
  ctx.fillRect(x + 6, y + 88, 44, 16);
  // roof hatch + chevrons
  ctx.fillStyle = "#FACC15";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 20 + i * 14);
    ctx.lineTo(x + 28, y + 30 + i * 14);
    ctx.lineTo(x + 48, y + 20 + i * 14);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#FACC15";
    ctx.stroke();
  }
  ctx.fillStyle = "#FEF9C3";
  ctx.beginPath();
  ctx.arc(x + 10, y + 110, 4, 0, Math.PI * 2);
  ctx.arc(x + 46, y + 110, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawScooter(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#141414";
  ctx.fillRect(x - 4, y - 30, 8, 14);
  ctx.fillRect(x - 4, y + 18, 8, 14);
  ctx.fillStyle = "#16A34A";
  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - 11, y - 20, 22, 42, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#FACC15";
  ctx.beginPath();
  ctx.arc(x, y - 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 22);
  ctx.lineTo(x + 16, y - 22);
  ctx.stroke();
}

export function BachkeChalo() {
  const { t, locale } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ lane: 1, px: laneX(1), buses: [] as Bus[], dist: 0, speed: 4, spawn: 0, dash: 0, running: false });
  const [phase, setPhase] = useState<"ready" | "running" | "over">("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  useEffect(() => {
    const stored = Number(window.localStorage.getItem(BEST_KEY) ?? 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage once on mount
    if (stored > 0) setBest(stored);
  }, []);

  const move = useCallback((d: -1 | 1) => {
    const s = state.current;
    if (!s.running) return;
    s.lane = Math.max(0, Math.min(LANES - 1, s.lane + d));
  }, []);

  const start = useCallback(() => {
    state.current = { lane: 1, px: laneX(1), buses: [], dist: 0, speed: 4, spawn: 40, dash: 0, running: true };
    setScore(0);
    setPhase("running");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a") { move(-1); e.preventDefault(); }
      if (e.key === "ArrowRight" || e.key === "d") { move(1); e.preventDefault(); }
      if ((e.key === " " || e.key === "Enter") && !state.current.running && document.activeElement === canvasRef.current) { start(); e.preventDefault(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, start]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    let raf = 0;
    const PLAYER_Y = H - 70;

    const frame = () => {
      const s = state.current;
      if (s.running) {
        s.dist += s.speed / 6;
        s.speed = Math.min(13, 4 + s.dist / 260);
        s.dash = (s.dash + s.speed) % 40;
        s.px += (laneX(s.lane) - s.px) * 0.35;
        if (--s.spawn <= 0) {
          const lane = Math.floor(Math.random() * LANES);
          s.buses.push({ lane, y: -120, colour: COLOURS[Math.floor(Math.random() * COLOURS.length)], speed: 1 + Math.random() * 2.5 });
          s.spawn = Math.max(22, 70 - s.dist / 40) + Math.random() * 30;
        }
        s.buses.forEach((b) => (b.y += s.speed + b.speed));
        s.buses = s.buses.filter((b) => b.y < H + 20);
        const hit = s.buses.some((b) => Math.abs(laneX(b.lane) - s.px) < 36 && b.y + 112 > PLAYER_Y - 26 && b.y < PLAYER_Y + 26);
        if (hit) {
          s.running = false;
          const final = Math.floor(s.dist);
          setScore(final);
          setPhase("over");
          const prev = Number(window.localStorage.getItem(BEST_KEY) ?? 0);
          if (final > prev) {
            window.localStorage.setItem(BEST_KEY, String(final));
            setBest(final);
          }
        } else if (Math.floor(s.dist) % 5 === 0) {
          setScore(Math.floor(s.dist));
        }
      }
      // scene
      ctx.fillStyle = "#D97706";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#B45309";
      for (let i = 0; i < 8; i++) {
        const y = ((i * 90 + s.dash * 2) % (H + 90)) - 45;
        ctx.beginPath();
        ctx.ellipse(18, y, 26, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(W - 18, y + 40, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#292524";
      ctx.fillRect(ROAD_X, 0, LANE_W * LANES, H);
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(ROAD_X - 4, 0, 4, H);
      ctx.fillRect(ROAD_X + LANE_W * LANES, 0, 4, H);
      ctx.fillStyle = "#F5F5F4";
      for (let l = 1; l < LANES; l++) {
        for (let y = -40 + s.dash; y < H; y += 40) ctx.fillRect(ROAD_X + l * LANE_W - 2, y, 4, 20);
      }
      s.buses.forEach((b) => drawBus(ctx, b));
      drawScooter(ctx, s.px, PLAYER_Y);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // touch: swipe or tap left/right half
  const touchX = useRef<number | null>(null);

  const hi = locale === "hi";
  return (
    <div className="mx-auto w-full max-w-[360px]">
      <div className="mb-3 flex items-center justify-between font-display text-lg font-bold">
        <span>{hi ? "दूरी" : "Distance"}: <span className="font-mono">{score} m</span></span>
        <span>{t.home.gameBest}: <span className="font-mono">{best} m</span></span>
      </div>
      <div className="relative overflow-hidden rounded-2xl border-[3px] border-ink shadow-[6px_6px_0_#141414]">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          aria-label={hi ? "बचके चलो खेल। बाएँ और दाएँ तीर से लेन बदलें।" : "Bachke Chalo game. Use left and right arrow keys to change lanes."}
          className="block aspect-[360/560] w-full touch-none bg-amber-600"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const start = touchX.current;
            const end = e.changedTouches[0].clientX;
            touchX.current = null;
            if (start === null) return;
            if (Math.abs(end - start) > 24) return move(end > start ? 1 : -1);
            const rect = e.currentTarget.getBoundingClientRect();
            move(end - rect.left < rect.width / 2 ? -1 : 1);
          }}
          onMouseDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            move(e.clientX - rect.left < rect.width / 2 ? -1 : 1);
          }}
        />
        {phase !== "running" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/75 p-6 text-center text-white">
            <p className="font-display text-4xl font-bold text-signal">{phase === "over" ? (hi ? "टक्कर!" : "Takkar!") : t.home.gameTitle}</p>
            <p className="text-sm">
              {phase === "over"
                ? `${hi ? "आप" : "You rode"} ${score} m. ${hi ? "असली सड़क पर हमेशा धीरे और सुरक्षित चलें।" : "On real roads, always ride slow and safe."}`
                : hi ? "तीर कुंजियों, टैप या स्वाइप से लेन बदलें।" : "Change lanes with arrow keys, tap or swipe."}
            </p>
            <button type="button" onClick={start} className="inline-flex min-h-12 items-center gap-2 rounded-xl border-[3px] border-ink bg-signal px-6 font-display text-lg font-bold text-ink shadow-[4px_4px_0_#000]">
              {phase === "over" ? <RotateCcw className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
              {phase === "over" ? (hi ? "फिर से" : "Play again") : t.home.gamePlay}
            </button>
          </div>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => move(-1)} className="flex h-14 items-center justify-center rounded-xl border-[3px] border-ink bg-white shadow-[3px_3px_0_#141414] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none" aria-label={hi ? "बाएँ" : "Left"}>
          <ArrowLeft className="size-7" />
        </button>
        <button type="button" onClick={() => move(1)} className="flex h-14 items-center justify-center rounded-xl border-[3px] border-ink bg-white shadow-[3px_3px_0_#141414] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none" aria-label={hi ? "दाएँ" : "Right"}>
          <ArrowRight className="size-7" />
        </button>
      </div>
    </div>
  );
}
