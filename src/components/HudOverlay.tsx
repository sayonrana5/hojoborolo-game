import {
  Backpack,
  CalendarClock,
  ClipboardList,
  Map as MapIcon,
  Pause,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DAILY_TIMETABLE } from '../data/gameData';
import { useGameStore } from '../store/useGameStore';

function formatClock(minutesTotal: number): string {
  const m = Math.floor(minutesTotal);
  const hrs24 = Math.floor(m / 60) % 24;
  const mins = m % 60;
  const suffix = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return `${String(hrs12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function HudOverlay({ onTriggerInteract }: { onTriggerInteract: () => void }) {
  const timeMinutes = useGameStore((s) => s.timeMinutes);
  const day = useGameStore((s) => s.day);
  const semester = useGameStore((s) => s.semester);
  const stats = useGameStore((s) => s.stats);
  const missions = useGameStore((s) => s.missions);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const toasts = useGameStore((s) => s.toasts);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const togglePanel = useGameStore((s) => s.togglePanel);
  const setScreen = useGameStore((s) => s.setScreen);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const activeChallenge = useGameStore((s) => s.activeChallenge);
  const activePanel = useGameStore((s) => s.activePanel);
  const pointerLocked = useGameStore((s) => s.pointerLocked);
  const flags = useGameStore((s) => s.flags);

  const nextMission = missions.find((m) => m.required && !m.completed);
  const doneCount = missions.filter((m) => m.required && m.completed).length;
  const totalCount = missions.filter((m) => m.required).length;

  const isLowAttendance = stats.attendanceOverall < settings.attendanceRequirement;
  const hourNow = Math.floor(timeMinutes / 60);
  const nextClass = DAILY_TIMETABLE.find((s) => {
    const isPM = s.time.includes('PM');
    let h = parseInt(s.time.split(':')[0], 10);
    if (isPM && h !== 12) h += 12;
    return h >= hourNow;
  }) || DAILY_TIMETABLE[0];

  const showCrosshair = pointerLocked && !activeDialogue && !activeChallenge && activePanel === 'none';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Subtle center aim dot only when pointer-locked */}
      {showCrosshair && (
        <div className="fixed left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f4f1ea]/70" />
      )}

      {/* Top Bar Corners */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Clock, Next Class & Mission Objective */}
        <div className="max-w-[320px] rounded-lg border border-[#f4f1ea]/16 bg-[#141b24]/92 px-3.5 py-2.5">
          <div className="font-mono-num mb-1 flex items-center gap-2 text-xs font-semibold text-[#f59e0b]">
            <span className={timeMinutes >= 540 && !flags.enteredClassroom ? 'text-[#fb7185]' : ''}>
              {formatClock(timeMinutes)}
            </span>
            <span className="text-[#f4f1ea]/30">·</span>
            <span className="text-[#d1d9e4]">Day {day}</span>
            <span className="text-[#f4f1ea]/30">·</span>
            <span className="text-[#94a3b8]">Sem {semester}</span>
          </div>

          <div className="mb-1 text-[11px] text-[#94a3b8]">
            Next: <span className="font-medium text-[#e2e8f0]">{nextClass.activity}</span> · {nextClass.location}
          </div>

          {nextMission ? (
            <div className="border-t border-[#f4f1ea]/10 pt-1.5 text-xs leading-snug text-[#f4f1ea]">
              <span className="font-semibold text-[#34d399]">Step {doneCount + 1}/{totalCount}:</span>{' '}
              <span className="font-semibold">{nextMission.title}</span>
            </div>
          ) : (
            <div className="border-t border-[#f4f1ea]/10 pt-1.5 text-xs font-semibold text-[#34d399]">
              First Day Complete! Explore campus freely
            </div>
          )}
        </div>

        {/* Top-Center: Toast Notifications */}
        <div className="hidden max-w-sm flex-col items-center gap-1.5 md:flex">
          {toasts.map((t) => {
            const borderColor =
              t.tone === 'success'
                ? 'border-[#10b981]/50 text-[#d1fae5]'
                : t.tone === 'warn'
                  ? 'border-[#f59e0b]/55 text-[#fef3c7]'
                  : t.tone === 'funny'
                    ? 'border-[#fb7185]/50 text-[#ffe4e6]'
                    : 'border-[#38bdf8]/45 text-[#e0f2fe]';
            return (
              <div
                key={t.id}
                className={`rounded-lg border bg-[#141b24]/94 px-3.5 py-2 text-center text-xs font-medium ${borderColor}`}
              >
                {t.text}
              </div>
            );
          })}
        </div>

        {/* Top-Right: Attendance, Stats & Quick Toolbar */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3 rounded-lg border border-[#f4f1ea]/16 bg-[#141b24]/92 px-3.5 py-2 text-xs">
            <div className="font-mono-num">
              <span className="mr-1 text-[#94a3b8]">Att</span>
              <span className={`font-bold ${isLowAttendance ? 'text-[#fb7185]' : 'text-[#34d399]'}`}>
                {stats.attendanceOverall}%
              </span>
            </div>

            <div className="hidden items-center gap-1.5 sm:flex">
              <span className="text-[#94a3b8]">Energy</span>
              <div className="h-2 w-10 overflow-hidden rounded-sm bg-[#263241]">
                <div className="h-full bg-[#10b981]" style={{ width: `${stats.energy}%` }} />
              </div>
              <span className="font-mono-num font-semibold text-[#f4f1ea]">{stats.energy}</span>
            </div>

            <div className="font-mono-num font-semibold text-[#34d399]">₹{stats.pocketMoney}</div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <HudBtn icon={<Backpack className="h-4 w-4" />} label="I" title="Inventory (I)" onClick={() => togglePanel('inventory')} />
            <HudBtn icon={<ClipboardList className="h-4 w-4" />} label="J" title="Missions (J)" onClick={() => togglePanel('missions')} />
            <HudBtn icon={<MapIcon className="h-4 w-4" />} label="M" title="Campus Map (M)" onClick={() => togglePanel('map')} />
            <HudBtn icon={<CalendarClock className="h-4 w-4" />} label="T" title="Timetable (T)" onClick={() => togglePanel('timetable')} />
            <HudBtn icon={<User className="h-4 w-4" />} label="P" title="Profile (P)" onClick={() => togglePanel('profile')} />
            <HudBtn
              icon={settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              title={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
              onClick={() => updateSettings({ muted: !settings.muted })}
            />
            <HudBtn icon={<Pause className="h-4 w-4" />} title="Pause (Esc)" onClick={() => setScreen('paused')} />
          </div>
        </div>
      </div>

      {/* Bottom Center: Contextual E Interact Prompt & subtle mouse-lock hint */}
      <div className="flex flex-col items-center gap-2">
        {nearbyPrompt && !activeDialogue && !activeChallenge && activePanel === 'none' && (
          <button
            type="button"
            onClick={onTriggerInteract}
            className="pointer-events-auto inline-flex cursor-pointer items-center gap-3 rounded-lg border border-[#f59e0b]/60 bg-[#141b24]/95 px-4 py-2.5 text-left transition-transform hover:scale-[1.02]"
          >
            <span className="font-mono-num flex h-7 w-7 items-center justify-center rounded bg-[#f59e0b] text-xs font-bold text-[#111827]">
              {nearbyPrompt.keyLabel}
            </span>
            <div>
              <div className="text-xs font-semibold text-[#f4f1ea]">{nearbyPrompt.label}</div>
              <div className="text-[11px] text-[#b4becc]">{nearbyPrompt.hint}</div>
            </div>
          </button>
        )}

        {!activeDialogue && !activeChallenge && activePanel === 'none' && (
          <div className="font-mono-num text-[11px] text-[#f4f1ea]/70">
            {pointerLocked
              ? 'Mouse Look Active · Esc to Unlock · WASD Move · E Interact'
              : flags.isSeated
                ? 'Seated in LH-101 · Press E or Space to Stand Up'
                : 'Click screen to lock mouse (or drag) · M Map · J Missions'}
          </div>
        )}
      </div>
    </div>
  );
}

function HudBtn({
  icon,
  label,
  title,
  onClick,
}: {
  icon: React.ReactNode;
  label?: string;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex cursor-pointer items-center gap-1 rounded-md border border-[#f4f1ea]/16 bg-[#141b24]/92 px-2 py-1.5 text-[#e2e8f0] transition-colors hover:border-[#f59e0b]/60 hover:text-[#f59e0b]"
    >
      {icon}
      {label && <span className="font-mono-num hidden text-[10px] font-bold sm:inline">{label}</span>}
    </button>
  );
}
