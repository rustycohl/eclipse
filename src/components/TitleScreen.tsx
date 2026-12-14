import React, { useEffect, useRef } from 'react';

interface TitleScreenProps {
  hasSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onQuickSkirmish: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  onStartNew,
  onContinue,
  onQuickSkirmish,
}) => {
  const rainCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartNew();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartNew]);

  // Subtle animated pixel rain overlay on top of key art
  useEffect(() => {
    const canvas = rainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drops = Array.from({ length: 72 }, (_, i) => ({
      x: (i * 197.3) % 1,
      y: (i * 83.7) % 1,
      len: 12 + (i % 5) * 5,
      speed: 0.35 + (i % 4) * 0.12,
    }));

    let rafId = 0;
    let last = performance.now();

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const d of drops) {
        d.y = (d.y + d.speed * dt) % 1;
        d.x = (d.x - 0.03 * dt + 1) % 1;
        const px = d.x * w;
        const py = d.y * h;
        ctx.moveTo(px, py);
        ctx.lineTo(px - 4, py + d.len);
      }
      ctx.stroke();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#080A10]">
      {/* Bespoke Noir-Futurist Pixel Art Key Backdrop */}
      <img
        src="/src/assets/images/title_bg_1797213683193.jpg"
        alt="Dome Nine rain-drenched noir futurist skyline with dimensional rift"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-right pixel-canvas"
      />

      {/* Measured contrast scrim strictly over left negative-space region */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(8,10,16,0.92) 0%, rgba(8,10,16,0.74) 36%, rgba(8,10,16,0.16) 66%, rgba(8,10,16,0.28) 100%)',
        }}
      />

      {/* Animated Pixel Rain Layer */}
      <canvas
        ref={rainCanvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Left-Third Asymmetric Title Lockup & Menu Actions */}
      <div className="relative z-10 flex flex-col justify-between h-full px-8 py-10 md:px-14 md:py-14 max-w-xl">
        <div />

        <div className="space-y-8">
          {/* Bespoke Inline SVG Noir-Futurist Emblem Lockup */}
          <div className="space-y-3">
            <svg
              viewBox="0 0 460 132"
              className="w-full max-w-[440px] h-auto"
              role="img"
              aria-label="Eclipse: Dome Nine"
            >
              {/* Art-Deco Geodesic Dome Crest Mark */}
              <g>
                <polygon
                  points="24,18 44,6 64,18 64,46 44,58 24,46"
                  fill="#121826"
                  stroke="#F59E0B"
                  strokeWidth="2.5"
                />
                <path d="M32 38 A12 12 0 0 1 56 38" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
                <line x1="44" y1="14" x2="44" y2="50" stroke="#F59E0B" strokeWidth="2" />
                <rect x="41" y="29" width="6" height="6" fill="#FEF08A" />
              </g>

              {/* Main Display Title with Crisp Stroke */}
              <text
                x="82"
                y="46"
                fill="#F8FAFC"
                stroke="#07090F"
                strokeWidth="4"
                paintOrder="stroke fill"
                fontFamily="Chakra Petch, sans-serif"
                fontWeight="700"
                fontSize="44"
                letterSpacing="4"
              >
                ECLIPSE
              </text>

              {/* Deco Amber Rule */}
              <rect x="24" y="68" width="388" height="2" fill="#F59E0B" />
              <rect x="24" y="73" width="160" height="2" fill="#38BDF8" />

              {/* Subtitle Plaque */}
              <text
                x="24"
                y="108"
                fill="#F59E0B"
                stroke="#07090F"
                strokeWidth="3"
                paintOrder="stroke fill"
                fontFamily="Chakra Petch, sans-serif"
                fontWeight="600"
                fontSize="24"
                letterSpacing="8"
              >
                DOME NINE
              </text>
            </svg>

            <p className="text-sm md:text-base text-slate-300 max-w-md leading-relaxed">
              Defend the last domed megacity across real-time skyway interceptions, ten rival factions, and dual-mode tactical ground combat.
            </p>
          </div>

          {/* Primary Menu Actions (<= 3 actions) */}
          <div className="flex flex-col gap-3 max-w-xs">
            <button
              type="button"
              data-start="true"
              onClick={onStartNew}
              className="noir-btn w-full px-6 py-3.5 text-left font-display font-bold text-base tracking-wider text-[#090B10] bg-[#F59E0B] hover:bg-[#FBBF24] border border-[#FCD34D] cursor-pointer whitespace-nowrap"
            >
              Start Campaign
            </button>

            {hasSave && (
              <button
                type="button"
                onClick={onContinue}
                className="noir-btn w-full px-6 py-3 text-left font-display font-semibold text-sm tracking-wider text-slate-100 bg-[#141B29] hover:bg-[#1E293B] border border-[#334155] hover:border-[#F59E0B] cursor-pointer whitespace-nowrap"
              >
                Continue Saved Campaign
              </button>
            )}

            <button
              type="button"
              onClick={onQuickSkirmish}
              className="noir-btn w-full px-6 py-3 text-left font-display font-semibold text-sm tracking-wider text-sky-300 bg-[#0F172A]/90 hover:bg-[#1E293B] border border-sky-500/40 hover:border-sky-400 cursor-pointer whitespace-nowrap"
            >
              Quick Tactical Skirmish
            </button>
          </div>
        </div>

        {/* Flat Single-Line Control Hint in Safe Margin */}
        <p className="text-xs font-mono-num text-slate-400 tracking-wide whitespace-nowrap">
          Enter Start · 1–6 Speed · Space Tactical Pause · P Menu · M Mute
        </p>
      </div>
    </main>
  );
};
