import { BookOpen, Terminal, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function CodingMiniGame() {
  const challenge = useGameStore((s) => s.activeChallenge);
  const answerCodingChallenge = useGameStore((s) => s.answerCodingChallenge);
  const closeCodingChallenge = useGameStore((s) => s.closeCodingChallenge);

  if (!challenge) return null;

  const isMaths = challenge.mode === 'maths';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d141c]/84 p-4">
      <div
        className={`w-full max-w-xl rounded-xl border p-6 ${
          isMaths ? 'border-[#10b981]/45 bg-[#12201b]' : 'border-[#38bdf8]/35 bg-[#111827]'
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {isMaths ? (
              <BookOpen className="h-5 w-5 text-[#34d399]" />
            ) : (
              <Terminal className="h-5 w-5 text-[#38bdf8]" />
            )}
            <div>
              <h3 className="font-display text-lg font-bold text-[#f4f1ea]">{challenge.title}</h3>
              <p className="text-xs text-[#94a3b8]">{challenge.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCodingChallenge}
            className="cursor-pointer rounded-md p-1 text-[#94a3b8] hover:bg-[#1f2937] hover:text-[#f4f1ea]"
            aria-label="Close challenge"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <pre
          className={`font-mono-num mb-5 overflow-x-auto rounded-lg border p-4 text-xs leading-relaxed text-[#f8fafc] ${
            isMaths
              ? 'border-[#34d399]/30 bg-[#1b4332]'
              : 'border-[#f4f1ea]/12 bg-[#0b1019]'
          }`}
        >
          {challenge.code}
        </pre>

        <div className="flex flex-col gap-2">
          {challenge.options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => answerCodingChallenge(opt.id)}
              className={`cursor-pointer rounded-lg border border-[#f4f1ea]/14 bg-[#1c2531] px-4 py-2.5 text-left text-xs font-medium text-[#f4f1ea] transition-colors ${
                isMaths
                  ? 'hover:border-[#34d399] hover:bg-[#1f3b31]'
                  : 'hover:border-[#38bdf8] hover:bg-[#233142]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
