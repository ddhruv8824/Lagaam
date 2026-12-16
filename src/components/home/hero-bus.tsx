import { BusArt } from "@/components/art/bus-art";

/** The hero bus "driving" towards the viewer: bouncing suspension, rushing road, dust. */
export function HeroBus() {
  return (
    <div className="relative mx-auto w-60 pb-6 sm:w-72 lg:w-full lg:max-w-sm">
      {/* road under the bus */}
      <svg viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden className="absolute -bottom-2 left-1/2 h-[72%] w-[190%] -translate-x-1/2">
        <defs>
          <linearGradient id="hero-edge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FACC15" stopOpacity="0" />
            <stop offset="0.35" stopColor="#FACC15" />
          </linearGradient>
          <linearGradient id="hero-road" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#292524" stopOpacity="0" />
            <stop offset="0.25" stopColor="#292524" />
            <stop offset="1" stopColor="#0C0A09" />
          </linearGradient>
        </defs>
        <path d="M188 0 L212 0 L400 220 L0 220 Z" fill="url(#hero-road)" />
        <path className="road-edge" d="M188 0 L0 220" stroke="url(#hero-edge)" strokeWidth="4" fill="none" />
        <path className="road-edge" d="M212 0 L400 220" stroke="url(#hero-edge)" strokeWidth="4" fill="none" />
        <path className="road-dash" d="M200 0 L200 220" stroke="#FACC15" strokeWidth="8" fill="none" />
      </svg>
      {/* dust puffs */}
      <span aria-hidden className="dust absolute bottom-6 left-[12%] size-6 rounded-full bg-amber-200/60" />
      <span aria-hidden className="dust dust-right absolute bottom-5 right-[12%] size-7 rounded-full bg-amber-200/60 [animation-delay:.45s]" />
      <span aria-hidden className="dust absolute bottom-8 left-[22%] size-4 rounded-full bg-amber-100/50 [animation-delay:.8s]" />
      <div className="bus-drive relative">
        <BusArt
          registration="RJ00LGM0001"
          busType="private"
          led="LAGAAM · लगाम"
          lightsOn
          className="w-full drop-shadow-[0_18px_20px_rgba(0,0,0,0.55)]"
          title="Illustrated Rajasthan bus driving on a desert highway (demo plate)"
        />
      </div>
    </div>
  );
}
