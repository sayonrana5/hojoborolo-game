import { X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function DialogueBox() {
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const selectDialogueChoice = useGameStore((s) => s.selectDialogueChoice);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  if (!activeDialogue) return null;

  return (
    <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
      <div className="w-full max-w-2xl rounded-xl border border-[#f4f1ea]/22 bg-[#141b24]/97 p-5 shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#f59e0b]">{activeDialogue.speaker}</h3>
            <p className="text-xs text-[#94a3b8]">{activeDialogue.role}</p>
          </div>
          <button
            type="button"
            onClick={closeDialogue}
            className="cursor-pointer rounded-md p-1 text-[#94a3b8] hover:bg-[#1e2937] hover:text-[#f4f1ea]"
            aria-label="Close dialogue"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-[#f4f1ea]">{activeDialogue.text}</p>

        <div className="flex flex-col gap-2">
          {activeDialogue.choices.map((choice, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => selectDialogueChoice(choice)}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#f4f1ea]/14 bg-[#1c2531] px-4 py-2.5 text-left text-xs font-medium text-[#f4f1ea] transition-colors hover:border-[#f59e0b] hover:bg-[#243040]"
            >
              <span>{choice.label}</span>
              {choice.effectText && (
                <span className="shrink-0 text-[11px] text-[#34d399]">{choice.effectText}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
