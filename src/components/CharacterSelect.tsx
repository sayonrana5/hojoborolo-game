import { ArrowLeft, Check } from 'lucide-react';
import { useState } from 'react';
import { CHARACTERS } from '../data/gameData';
import { useGameStore } from '../store/useGameStore';
import { CharacterId } from '../types/game';

export function CharacterSelect() {
  const [selected, setSelected] = useState<CharacterId>('aarav');
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d141c]/88 p-6">
      <div className="w-full max-w-4xl rounded-xl border border-[#f4f1ea]/15 bg-[#141b24] p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#f59e0b]">Hostel Block B · Admission</p>
            <h2 className="font-display text-2xl font-bold text-[#f4f1ea] sm:text-3xl">
              Choose Your Student
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setScreen('title')}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f4f1ea]/18 px-3.5 py-2 text-xs font-medium text-[#d1d9e4] transition-colors hover:bg-[#1e2937]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
        </div>

        <div className="mb-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CHARACTERS.map((char) => {
            const active = selected === char.id;
            const hex = `#${char.shirtColor.toString(16).padStart(6, '0')}`;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => setSelected(char.id)}
                className={`group flex cursor-pointer flex-col rounded-xl border p-5 text-left transition-colors ${
                  active
                    ? 'border-[#f59e0b] bg-[#1e2835]'
                    : 'border-[#f4f1ea]/12 bg-[#18212c] hover:border-[#f4f1ea]/30'
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-base font-bold text-white"
                    style={{ backgroundColor: hex }}
                  >
                    {char.name.charAt(0)}
                  </div>
                  {active && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f59e0b] text-[#111827]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-bold text-[#f4f1ea]">{char.name}</h3>
                <p className="mb-2 text-xs text-[#f59e0b]">{char.tag}</p>
                <p className="mb-4 text-xs leading-relaxed text-[#b4becc]">{char.tagline}</p>

                <div className="mt-auto border-t border-[#f4f1ea]/10 pt-3 text-xs text-[#d1d9e4]">
                  <div className="mb-1.5 flex justify-between">
                    <span className="text-[#94a3b8]">CGPA Target</span>
                    <span className="font-mono-num font-semibold">{char.startingStats.cgpa?.toFixed(1)}</span>
                  </div>
                  <div className="mb-1.5 flex justify-between">
                    <span className="text-[#94a3b8]">Coding Skill</span>
                    <span className="font-mono-num font-semibold">{char.startingStats.codingSkill}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94a3b8]">Pocket Money</span>
                    <span className="font-mono-num font-semibold text-[#34d399]">₹{char.startingStats.pocketMoney}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#f4f1ea]/10 pt-5">
          <p className="text-xs text-[#94a3b8]">
            Progress saves automatically in your browser.
          </p>
          <button
            type="button"
            onClick={() => startNewGame(selected)}
            className="cursor-pointer rounded-lg bg-[#f59e0b] px-7 py-2.5 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#fbbf24]"
          >
            Enter Hostel Room 204
          </button>
        </div>
      </div>
    </div>
  );
}
