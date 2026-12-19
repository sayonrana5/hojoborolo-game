import { Play, RotateCcw } from 'lucide-react';
import { hasSavedGame, useGameStore } from '../store/useGameStore';

export function TitleScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const canContinue = hasSavedGame();

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#0e151d]/82 via-[#0e151d]/35 to-transparent p-8 md:p-14">
      {/* Subtle top-left context mark */}
      <div className="text-sm font-medium tracking-wide text-[#f4f1ea]/80">
        Semester 1 · Hostel Block B · Room 204
      </div>

      {/* Main Title Lockup over calm left negative space */}
      <div className="max-w-xl">
        <svg
          viewBox="0 0 460 112"
          className="mb-4 h-auto w-[340px] max-w-full sm:w-[440px]"
          aria-label="BTech Survival"
        >
          <defs>
            <linearGradient id="btechGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <rect x="0" y="6" width="10" height="96" rx="4" fill="url(#btechGold)" />
          <text
            x="24"
            y="56"
            fill="#f4f1ea"
            fontFamily="Outfit, system-ui, sans-serif"
            fontWeight="800"
            fontSize="54"
            letterSpacing="-1.5"
          >
            BTECH
          </text>
          <text
            x="24"
            y="98"
            fill="url(#btechGold)"
            fontFamily="Outfit, system-ui, sans-serif"
            fontWeight="800"
            fontSize="44"
            letterSpacing="2"
          >
            SURVIVAL
          </text>
        </svg>

        <h1 className="font-display mb-2 text-xl font-semibold text-[#f4f1ea] sm:text-2xl">
          The Real College Life
        </h1>
        <p className="mb-8 max-w-md text-sm leading-relaxed text-[#d1d9e4] sm:text-base">
          Walk from Hostel Room 204 down the stairs, cross the college gate past security, find Classroom LH-101, sit on a bench, and survive Prof. Kulkarni’s scolding before attendance closes.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setScreen('charSelect')}
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg bg-[#f59e0b] px-6 py-3 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#fbbf24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
          >
            <Play className="h-4 w-4 fill-current" />
            New Game
          </button>

          {canContinue && (
            <button
              type="button"
              onClick={() => continueSavedGame()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#f4f1ea]/25 bg-[#141b24]/92 px-5 py-3 text-sm font-semibold text-[#f4f1ea] transition-colors hover:bg-[#1d2733] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4f1ea]"
            >
              <RotateCcw className="h-4 w-4" />
              Continue
            </button>
          )}
        </div>
      </div>

      {/* Flat single-line control hint */}
      <div className="font-mono-num text-xs tracking-wide text-[#f4f1ea]/75">
        WASD Move · Shift Run · Space Jump · Drag Mouse Look · E Interact · I Bag · M Map · Esc Pause
      </div>
    </div>
  );
}
