import { Award, CheckCircle2, Circle, X } from 'lucide-react';
import { CHARACTERS, DAILY_TIMETABLE, SUBJECT_ATTENDANCE } from '../data/gameData';
import { useGameStore } from '../store/useGameStore';

export function GameModals() {
  const screen = useGameStore((s) => s.screen);
  const activePanel = useGameStore((s) => s.activePanel);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const characterId = useGameStore((s) => s.characterId);
  const inventory = useGameStore((s) => s.inventory);
  const useItem = useGameStore((s) => s.useItem);
  const missions = useGameStore((s) => s.missions);
  const stats = useGameStore((s) => s.stats);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const playerSnapshot = useGameStore((s) => s.playerSnapshot);
  const saveGame = useGameStore((s) => s.saveGame);
  const flags = useGameStore((s) => s.flags);
  const mathsAttendedDelta = useGameStore((s) => s.mathsAttendedDelta);

  if (screen === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b1018]/86 p-4">
        <div className="w-full max-w-sm rounded-xl border border-[#f4f1ea]/18 bg-[#141b24] p-6 text-center">
          <h2 className="font-display mb-1 text-2xl font-bold text-[#f4f1ea]">Game Paused</h2>
          <p className="mb-6 text-xs text-[#94a3b8]">Take a chai break. Prof. Kulkarni can wait a second.</p>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setScreen('playing')}
              className="cursor-pointer rounded-lg bg-[#f59e0b] px-4 py-2.5 text-sm font-semibold text-[#111827] hover:bg-[#fbbf24]"
            >
              Resume Game
            </button>
            <button
              type="button"
              onClick={() => {
                setScreen('playing');
                setActivePanel('settings');
              }}
              className="cursor-pointer rounded-lg border border-[#f4f1ea]/16 bg-[#1c2531] px-4 py-2.5 text-sm font-medium text-[#f4f1ea] hover:bg-[#253142]"
            >
              Camera & Audio Settings
            </button>
            <button
              type="button"
              onClick={() => {
                saveGame();
                setScreen('title');
              }}
              className="cursor-pointer rounded-lg border border-[#f4f1ea]/14 px-4 py-2.5 text-sm font-medium text-[#b4becc] hover:bg-[#1c2531] hover:text-[#f4f1ea]"
            >
              Save & Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'dayComplete') {
    const char = CHARACTERS.find((c) => c.id === characterId) || CHARACTERS[0];
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b1018]/90 p-4">
        <div className="w-full max-w-lg rounded-xl border border-[#10b981]/45 bg-[#141b24] p-7">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#10b981]/20 text-[#34d399]">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#34d399]">First Day in College Complete</p>
              <h2 className="font-display text-2xl font-bold text-[#f4f1ea]">
                Survived Classroom LH-101!
              </h2>
            </div>
          </div>

          <p className="mb-5 text-sm leading-relaxed text-[#cbd5e1]">
            {char.name} walked all the way from Hostel Room 204 down the stairs, cleared Ramu Kaka’s gate check, entered Academic Block A, sat in LH-101, survived Prof. Kulkarni’s scolding, and solved the blackboard Maths question!
          </p>

          <div className="mb-6 grid grid-cols-3 gap-3 rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] p-4 text-center">
            <div>
              <div className="font-mono-num text-xl font-bold text-[#34d399]">{stats.attendanceOverall}%</div>
              <div className="text-[11px] text-[#94a3b8]">Attendance</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-bold text-[#f59e0b]">{stats.cgpa.toFixed(2)}</div>
              <div className="text-[11px] text-[#94a3b8]">CGPA</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-bold text-[#38bdf8]">{stats.knowledge}</div>
              <div className="text-[11px] text-[#94a3b8]">Knowledge</div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setScreen('playing')}
              className="cursor-pointer rounded-lg border border-[#f4f1ea]/20 px-4 py-2.5 text-sm font-medium text-[#f4f1ea] hover:bg-[#1e2937]"
            >
              Keep Exploring Campus
            </button>
            <button
              type="button"
              onClick={() => startNewGame(characterId)}
              className="cursor-pointer rounded-lg bg-[#f59e0b] px-5 py-2.5 text-sm font-semibold text-[#111827] hover:bg-[#fbbf24]"
            >
              Play Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen !== 'playing' || activePanel === 'none') return null;

  const close = () => setActivePanel('none');

  // Target beacon coordinates for live Mini-Map
  const targetCoords = !flags.leftHostelRoom
    ? { x: 0, z: -4.0, label: 'Door' }
    : !flags.crossedCorridor
      ? { x: 11.8, z: -5.9, label: 'Stairs' }
      : !flags.exitedHostel
        ? { x: 22.0, z: -5.9, label: 'Exit' }
        : !flags.reachedGate
          ? { x: 46.0, z: -6.0, label: 'Gate' }
          : !flags.enteredAcademic
            ? { x: 68.0, z: -6.0, label: 'Acad Block' }
            : !flags.enteredClassroom
              ? { x: 76.5, z: -6.0, label: 'LH-101' }
              : { x: 87.3, z: -6.0, label: 'Prof' };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0b1018]/78 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#f4f1ea]/18 bg-[#141b24]">
        {/* Header tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-[#f4f1ea]/12 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-1">
            {(['inventory', 'missions', 'map', 'timetable', 'profile', 'settings'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActivePanel(tab)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  activePanel === tab
                    ? 'bg-[#f59e0b] text-[#111827]'
                    : 'text-[#b4becc] hover:bg-[#1e2937] hover:text-[#f4f1ea]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={close}
            className="cursor-pointer rounded-md p-1.5 text-[#94a3b8] hover:bg-[#1e2937] hover:text-[#f4f1ea]"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="game-scroll flex-1 overflow-y-auto p-5">
          {activePanel === 'inventory' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {inventory.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-lg border border-[#f4f1ea]/12 bg-[#1a2430] p-4"
                >
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-[#f4f1ea]">{item.name}</h4>
                      <span className="font-mono-num text-xs text-[#f59e0b]">×{item.quantity}</span>
                    </div>
                    <p className="mb-3 text-xs leading-relaxed text-[#b4becc]">{item.description}</p>
                  </div>
                  {item.usable && (
                    <button
                      type="button"
                      onClick={() => useItem(item.id)}
                      className="cursor-pointer rounded-md bg-[#10b981]/20 px-3 py-1.5 text-xs font-semibold text-[#34d399] hover:bg-[#10b981]/30"
                    >
                      {item.useLabel || 'Use'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {activePanel === 'missions' && (
            <div className="flex flex-col gap-2">
              <p className="mb-1 text-xs font-semibold text-[#f59e0b]">
                Mission: First Day in College (10 Steps) & Hostel Bonus Tasks
              </p>
              {missions.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 ${
                    m.completed
                      ? 'border-[#10b981]/30 bg-[#13221f]'
                      : m.required
                        ? 'border-[#f59e0b]/25 bg-[#1a2430]'
                        : 'border-[#f4f1ea]/10 bg-[#17202b]'
                  }`}
                >
                  {m.completed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34d399]" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#f59e0b]" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className={`text-xs font-semibold sm:text-sm ${
                          m.completed ? 'text-[#94a3b8] line-through' : 'text-[#f4f1ea]'
                        }`}
                      >
                        {m.title}
                      </h4>
                      <span className="text-[11px] capitalize text-[#94a3b8]">{m.location}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#b4becc]">{m.completed ? 'Completed!' : m.hint}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activePanel === 'map' && (
            <div>
              <p className="mb-3 text-xs text-[#b4becc]">
                Full Hostel & College Campus Blueprint · Amber = You · Green = Next Objective ({targetCoords.label})
              </p>
              <svg
                viewBox="-15 -31 112 50"
                className="w-full rounded-lg border border-[#f4f1ea]/14 bg-[#0f1722]"
              >
                {/* Grass Base */}
                <rect x="-15" y="-31" width="112" height="50" fill="#1b2c25" />

                {/* Main Road */}
                <rect x="21" y="-10.6" width="26" height="9.2" fill="#374151" />
                <line x1="22" y1="-6" x2="46" y2="-6" stroke="#facc15" strokeWidth="0.35" strokeDasharray="1.8 1.4" />
                <text x="29" y="-11.4" fill="#cbd5e1" fontSize="1.6" fontWeight="600">MAIN ROAD</text>

                {/* Courtyard Plaza */}
                <rect x="46" y="-29" width="46" height="46" fill="#2c3338" opacity="0.7" />

                {/* Hostel Corridor & Room 204 */}
                <rect x="-13" y="-7.8" width="26" height="3.8" fill="#334155" stroke="#94a3b8" strokeWidth="0.3" />
                <rect x="-4.4" y="-4.0" width="8.8" height="8.0" fill="#115e59" stroke="#2dd4bf" strokeWidth="0.3" />
                <text x="-3.4" y="0.6" fill="#ccfbf1" fontSize="1.7" fontWeight="700">RM 204</text>
                <text x="-9.5" y="-5.2" fill="#e2e8f0" fontSize="1.5" fontWeight="600">HOSTEL BLOCK B</text>

                {/* Staircase */}
                <rect x="13" y="-7.8" width="9" height="3.8" fill="#64748b" stroke="#e2e8f0" strokeWidth="0.25" />
                <text x="14.2" y="-5.3" fill="#0f172a" fontSize="1.5" fontWeight="700">STAIRS</text>

                {/* College Gate */}
                <rect x="45.2" y="-11" width="1.6" height="10" fill="#9a3412" />
                <text x="41.2" y="1.4" fill="#fde047" fontSize="1.6" fontWeight="700">MAIN GATE</text>

                {/* Garden & Fountain */}
                <rect x="51.6" y="-21.2" width="12.5" height="9.5" fill="#166534" />
                <circle cx="57.8" cy="-16.5" r="2.0" fill="#38bdf8" />
                <text x="53.6" y="-22.2" fill="#bbf7d0" fontSize="1.5" fontWeight="600">GARDEN</text>

                {/* Canteen */}
                <rect x="52.8" y="6.8" width="11.5" height="7.6" fill="#9a3412" stroke="#fdba74" strokeWidth="0.3" />
                <text x="54.2" y="11.2" fill="#fef3c7" fontSize="1.6" fontWeight="700">CANTEEN</text>

                {/* Faculty, Computer Lab, Library */}
                <rect x="64.8" y="-27.2" width="8.5" height="6.5" fill="#7c2d12" />
                <text x="65.6" y="-23.5" fill="#fde68a" fontSize="1.35" fontWeight="600">FACULTY</text>
                <rect x="77" y="-27" width="10" height="8" fill="#1e3a8a" />
                <text x="78.2" y="-22.5" fill="#bfdbfe" fontSize="1.35" fontWeight="600">CS LAB</text>
                <rect x="76.8" y="6.8" width="10.5" height="8.5" fill="#065f46" />
                <text x="78.0" y="11.6" fill="#bbf7d0" fontSize="1.35" fontWeight="600">LIBRARY</text>

                {/* Academic Block A & Classroom 101 */}
                <rect x="68" y="-14" width="8" height="16" fill="#475569" stroke="#e2e8f0" strokeWidth="0.25" />
                <text x="68.7" y="-5.4" fill="#f8fafc" fontSize="1.4" fontWeight="700">LOBBY</text>
                <rect x="76" y="-14" width="16" height="16" fill="#1b4332" stroke="#34d399" strokeWidth="0.4" />
                <text x="79.2" y="-5.3" fill="#fef08a" fontSize="2.2" fontWeight="700">LH-101</text>

                {/* Objective Marker */}
                <circle cx={targetCoords.x} cy={targetCoords.z} r="1.4" fill="#10b981" stroke="#ffffff" strokeWidth="0.35" />
                {/* Live Player Marker */}
                <circle cx={playerSnapshot.x} cy={playerSnapshot.z} r="1.35" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.35" />
              </svg>
            </div>
          )}

          {activePanel === 'timetable' && (
            <div className="space-y-6">
              <div>
                <h4 className="font-display mb-2.5 text-sm font-bold text-[#f4f1ea]">
                  Subject Attendance (Minimum {settings.attendanceRequirement}%)
                </h4>
                <div className="space-y-2">
                  {SUBJECT_ATTENDANCE.map((sub) => {
                    const bonus = sub.code === 'MA101' ? mathsAttendedDelta : 0;
                    const att = sub.attended + bonus;
                    const tot = sub.total + bonus;
                    const pct = Math.round((att / tot) * 100);
                    const low = pct < settings.attendanceRequirement;
                    return (
                      <div key={sub.code} className="rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] px-3.5 py-2.5 text-xs">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="font-semibold text-[#f4f1ea]">
                            {sub.name} <span className="text-[#94a3b8]">· {sub.professor}</span>
                          </span>
                          <span className={`font-mono-num font-bold ${low ? 'text-[#fb7185]' : 'text-[#34d399]'}`}>
                            {pct}% ({att}/{tot})
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded bg-[#263241]">
                          <div
                            className={`h-full ${low ? 'bg-[#fb7185]' : 'bg-[#10b981]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="font-display mb-2.5 text-sm font-bold text-[#f4f1ea]">Daily Schedule</h4>
                <div className="divide-y divide-[#f4f1ea]/8 rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430]">
                  {DAILY_TIMETABLE.map((slot) => (
                    <div key={slot.time} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                      <span className="font-mono-num w-20 shrink-0 text-[#f59e0b]">{slot.time}</span>
                      <span className="flex-1 font-medium text-[#f4f1ea]">{slot.activity}</span>
                      <span className="hidden text-[#94a3b8] sm:inline">{slot.location}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activePanel === 'profile' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: 'CGPA', val: stats.cgpa.toFixed(2), color: 'text-[#f59e0b]' },
                { label: 'Attendance', val: `${stats.attendanceOverall}%`, color: 'text-[#34d399]' },
                { label: 'Pocket Money', val: `₹${stats.pocketMoney}`, color: 'text-[#34d399]' },
                { label: 'Energy', val: `${stats.energy}/100`, color: 'text-[#f4f1ea]' },
                { label: 'Stress', val: `${stats.stress}/100`, color: 'text-[#fb7185]' },
                { label: 'Knowledge', val: `${stats.knowledge}`, color: 'text-[#38bdf8]' },
                { label: 'Coding Skill', val: `${stats.codingSkill}`, color: 'text-[#38bdf8]' },
                { label: 'Communication', val: `${stats.communication}`, color: 'text-[#f4f1ea]' },
                { label: 'Friendship', val: `${stats.friendship}`, color: 'text-[#f59e0b]' },
                { label: 'Reputation', val: `${stats.reputation}`, color: 'text-[#34d399]' },
              ].map((s) => (
                <div key={s.label} className="rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] p-3.5">
                  <div className="text-[11px] text-[#94a3b8]">{s.label}</div>
                  <div className={`font-mono-num mt-1 text-lg font-bold ${s.color}`}>{s.val}</div>
                </div>
              ))}
            </div>
          )}

          {activePanel === 'settings' && (
            <div className="space-y-4 text-xs text-[#e2e8f0]">
              <div className="rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] px-4 py-3">
                <div className="mb-2 flex justify-between">
                  <span>Camera Mouse Sensitivity</span>
                  <span className="font-mono-num">{settings.mouseSensitivity.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  value={settings.mouseSensitivity}
                  onChange={(e) => updateSettings({ mouseSensitivity: parseFloat(e.target.value) })}
                  className="w-full accent-[#f59e0b]"
                />
                <p className="mt-1.5 text-[11px] text-[#94a3b8]">
                  Click the game screen to enable smooth pointer-lock camera look. Press ESC to unlock.
                </p>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] px-4 py-3">
                <span>Invert Vertical Camera Look</span>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => updateSettings({ invertY: e.target.checked })}
                  className="h-4 w-4 accent-[#f59e0b]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] px-4 py-3">
                <span>Mute Sound Effects</span>
                <input
                  type="checkbox"
                  checked={settings.muted}
                  onChange={(e) => updateSettings({ muted: e.target.checked })}
                  className="h-4 w-4 accent-[#f59e0b]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] px-4 py-3">
                <span>Auto College Clock</span>
                <input
                  type="checkbox"
                  checked={settings.dayNightAuto}
                  onChange={(e) => updateSettings({ dayNightAuto: e.target.checked })}
                  className="h-4 w-4 accent-[#f59e0b]"
                />
              </label>

              <div className="rounded-lg border border-[#f4f1ea]/10 bg-[#1a2430] px-4 py-3">
                <div className="mb-2 flex justify-between">
                  <span>College Minimum Attendance Rule</span>
                  <span className="font-mono-num">{settings.attendanceRequirement}%</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="85"
                  step="5"
                  value={settings.attendanceRequirement}
                  onChange={(e) => updateSettings({ attendanceRequirement: parseInt(e.target.value, 10) })}
                  className="w-full accent-[#f59e0b]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
