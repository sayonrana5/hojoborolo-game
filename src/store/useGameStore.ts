import { create } from 'zustand';
import {
  CHARACTERS,
  CODING_CHALLENGE,
  DEFAULT_STATS,
  DIALOGUES,
  INITIAL_FLAGS,
  INITIAL_INVENTORY,
  INITIAL_MISSIONS,
  ITEM_CATALOG,
  MATHS_CHALLENGE,
} from '../data/gameData';
import { soundFX } from '../game/sound';
import {
  ActivePanel,
  CharacterId,
  CodingChallenge,
  DialogueChoice,
  DialogueNode,
  GameScreen,
  GameSettings,
  InventoryItem,
  Mission,
  NearbyPrompt,
  PlayerStats,
  SavedGameState,
  ToastItem,
  WorldFlags,
} from '../types/game';

const SAVE_KEY = 'btech_survival_save_v1';
const SETTINGS_KEY = 'btech_survival_settings_v1';

function clampStat(key: keyof PlayerStats, val: number): number {
  if (key === 'cgpa') return Math.max(0, Math.min(10, Number(val.toFixed(2))));
  if (key === 'pocketMoney') return Math.max(0, Math.round(val));
  if (key === 'attendanceOverall') return Math.max(0, Math.min(100, Math.round(val)));
  return Math.max(0, Math.min(100, Math.round(val)));
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return {
        muted: false,
        mouseSensitivity: 0.9,
        invertY: false,
        dayNightAuto: true,
        attendanceRequirement: 75,
        ...JSON.parse(raw),
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    muted: false,
    mouseSensitivity: 0.9,
    invertY: false,
    dayNightAuto: true,
    attendanceRequirement: 75,
  };
}

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

function readSavedGame(): SavedGameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameState;
    if (!parsed || typeof parsed !== 'object' || !parsed.characterId) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface GameStore {
  screen: GameScreen;
  activePanel: ActivePanel;
  characterId: CharacterId;
  day: number;
  semester: number;
  timeMinutes: number;
  stats: PlayerStats;
  inventory: InventoryItem[];
  missions: Mission[];
  flags: WorldFlags;
  nearbyPrompt: NearbyPrompt | null;
  activeDialogue: DialogueNode | null;
  activeChallenge: CodingChallenge | null;
  toasts: ToastItem[];
  settings: GameSettings;
  playerSnapshot: { x: number; z: number; yaw: number };
  resetCounter: number;
  pointerLocked: boolean;
  scoldShakeNonce: number;
  mathsAttendedDelta: number;

  // Actions
  setScreen: (screen: GameScreen) => void;
  setActivePanel: (panel: ActivePanel) => void;
  togglePanel: (panel: ActivePanel) => void;
  startNewGame: (characterId: CharacterId) => void;
  continueSavedGame: () => boolean;
  saveGame: (playerPos?: { x: number; z: number; yaw: number }) => void;
  advanceClock: (deltaMinutes: number) => void;
  applyStatsDelta: (delta: Partial<PlayerStats>) => void;
  addItem: (itemId: string, qty?: number) => void;
  removeItem: (itemId: string, qty?: number) => void;
  useItem: (itemId: string) => void;
  completeMission: (missionId: string) => void;
  setFlag: (key: keyof WorldFlags, value?: boolean) => void;
  setNearbyPrompt: (prompt: NearbyPrompt | null) => void;
  openDialogue: (dialogueId: string) => void;
  selectDialogueChoice: (choice: DialogueChoice) => void;
  closeDialogue: () => void;
  openCodingChallenge: () => void;
  openMathsChallenge: () => void;
  answerCodingChallenge: (optionId: string) => void;
  closeCodingChallenge: () => void;
  pushToast: (text: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  setPlayerSnapshot: (x: number, z: number, yaw: number) => void;
  setPointerLocked: (locked: boolean) => void;
  triggerScoldShake: () => void;
  triggerDayComplete: () => void;
}

const initialSettings = loadSettings();
soundFX.setMuted(initialSettings.muted);

let toastSeq = 0;

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'title',
  activePanel: 'none',
  characterId: 'aarav',
  day: 1,
  semester: 1,
  timeMinutes: 528, // 08:48 AM — race to 09:00 AM Maths lecture!
  stats: { ...DEFAULT_STATS },
  inventory: INITIAL_INVENTORY.map((i) => ({ ...i })),
  missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
  flags: { ...INITIAL_FLAGS },
  nearbyPrompt: null,
  activeDialogue: null,
  activeChallenge: null,
  toasts: [],
  settings: initialSettings,
  playerSnapshot: { x: -1.4, z: 0.9, yaw: 0 },
  resetCounter: 0,
  pointerLocked: false,
  scoldShakeNonce: 0,
  mathsAttendedDelta: 0,

  setScreen: (screen) => set({ screen }),

  setActivePanel: (panel) => {
    set({ activePanel: panel });
    if (panel !== 'none') soundFX.blip();
  },

  togglePanel: (panel) => {
    const curr = get().activePanel;
    const next = curr === panel ? 'none' : panel;
    set({ activePanel: next });
    soundFX.blip();
  },

  startNewGame: (characterId) => {
    const char = CHARACTERS.find((c) => c.id === characterId) || CHARACTERS[0];
    const startStats: PlayerStats = { ...DEFAULT_STATS, ...char.startingStats };
    set((s) => ({
      screen: 'playing',
      activePanel: 'none',
      characterId: char.id,
      day: 1,
      semester: 1,
      timeMinutes: 528,
      stats: startStats,
      inventory: INITIAL_INVENTORY.map((i) => ({ ...i })),
      missions: INITIAL_MISSIONS.map((m) => ({ ...m })),
      flags: { ...INITIAL_FLAGS },
      nearbyPrompt: null,
      activeDialogue: null,
      activeChallenge: null,
      playerSnapshot: { x: -1.4, z: 0.9, yaw: 0 },
      resetCounter: s.resetCounter + 1,
      mathsAttendedDelta: 0,
    }));
    get().pushToast('08:48 AM — Reach Classroom 101 before attendance closes!', 'warn');
    get().saveGame({ x: -1.4, z: 0.9, yaw: 0 });
  },

  continueSavedGame: () => {
    const saved = readSavedGame();
    if (!saved) return false;

    // Merge saved mission states into updated mission catalog so old Phase 1 saves keep progress
    const savedMissionMap = new Map((saved.missions || []).map((m) => [m.id, m.completed]));
    const mergedMissions = INITIAL_MISSIONS.map((m) => ({
      ...m,
      completed: Boolean(savedMissionMap.get(m.id)),
    }));

    set((s) => ({
      screen: 'playing',
      activePanel: 'none',
      characterId: saved.characterId,
      day: saved.day || 1,
      semester: saved.semester || 1,
      timeMinutes: saved.timeMinutes ?? 528,
      stats: { ...DEFAULT_STATS, ...saved.stats },
      inventory: Array.isArray(saved.inventory) && saved.inventory.length > 0
        ? saved.inventory
        : INITIAL_INVENTORY.map((i) => ({ ...i })),
      missions: mergedMissions,
      flags: { ...INITIAL_FLAGS, ...saved.flags, isSeated: false },
      playerSnapshot: saved.playerPos || { x: -1.4, z: 0.9, yaw: 0 },
      activeDialogue: null,
      activeChallenge: null,
      resetCounter: s.resetCounter + 1,
    }));
    get().pushToast('Welcome back! Head east through the corridor to reach College!', 'success');
    return true;
  },

  saveGame: (playerPos) => {
    const s = get();
    const pos = playerPos || s.playerSnapshot;
    const payload: SavedGameState = {
      version: 2,
      characterId: s.characterId,
      day: s.day,
      semester: s.semester,
      timeMinutes: s.timeMinutes,
      stats: s.stats,
      inventory: s.inventory,
      missions: s.missions,
      flags: s.flags,
      playerPos: pos,
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  },

  advanceClock: (deltaMinutes) => {
    set((s) => {
      const nextTime = Math.min(23 * 60 + 55, s.timeMinutes + deltaMinutes);
      const justWentLate = !s.flags.isLateForClass && !s.flags.enteredClassroom && nextTime >= 540;
      if (justWentLate) {
        window.setTimeout(() => {
          get().pushToast('09:00 AM! Maths lecture started — Prof. Kulkarni will scold you!', 'warn');
        }, 10);
      }
      return {
        timeMinutes: nextTime,
        flags: justWentLate ? { ...s.flags, isLateForClass: true } : s.flags,
      };
    });
  },

  applyStatsDelta: (delta) => {
    set((s) => {
      const next = { ...s.stats };
      (Object.keys(delta) as (keyof PlayerStats)[]).forEach((k) => {
        const d = delta[k];
        if (typeof d === 'number') {
          next[k] = clampStat(k, next[k] + d);
        }
      });
      return { stats: next };
    });
  },

  addItem: (itemId, qty = 1) => {
    const template = ITEM_CATALOG[itemId];
    if (!template) return;
    set((s) => {
      const existing = s.inventory.find((i) => i.id === itemId);
      if (existing) {
        return {
          inventory: s.inventory.map((i) =>
            i.id === itemId ? { ...i, quantity: i.quantity + qty } : i
          ),
        };
      }
      return { inventory: [...s.inventory, { ...template, quantity: qty }] };
    });
    soundFX.pickup();
  },

  removeItem: (itemId, qty = 1) => {
    set((s) => ({
      inventory: s.inventory
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity - qty } : i))
        .filter((i) => i.quantity > 0),
    }));
  },

  useItem: (itemId) => {
    const s = get();
    const item = s.inventory.find((i) => i.id === itemId);
    if (!item || !item.usable) return;

    if (itemId === 'maggi_cup') {
      s.removeItem('maggi_cup', 1);
      s.applyStatsDelta({ energy: 24, stress: -12 });
      soundFX.kettleBoil();
      s.pushToast('Devoured piping hot Maggi! +24 Energy, -12 Stress.', 'funny');
    } else if (itemId === 'chai_cup') {
      s.removeItem('chai_cup', 1);
      s.applyStatsDelta({ energy: 18, stress: -10 });
      soundFX.waterFill();
      s.pushToast('Cutting Chai hit the soul! +18 Energy, -10 Stress.', 'funny');
    } else if (itemId === 'samosa_plate') {
      s.removeItem('samosa_plate', 1);
      s.applyStatsDelta({ energy: 22, stress: -8 });
      soundFX.pickup();
      s.pushToast('Crispy canteen samosa! +22 Energy, -8 Stress.', 'funny');
    } else if (itemId === 'water_bottle_full') {
      s.removeItem('water_bottle_full', 1);
      s.addItem('water_bottle', 1);
      s.applyStatsDelta({ energy: 12, stress: -6 });
      soundFX.waterFill();
      s.pushToast('Ice-cold hostel cooler water! +12 Energy, -6 Stress.', 'success');
    } else if (itemId === 'water_bottle') {
      s.applyStatsDelta({ energy: 8 });
      s.pushToast('Only a few drops left. Refill at the corridor cooler!', 'info');
    } else if (itemId === 'earphones') {
      s.applyStatsDelta({ stress: -10 });
      soundFX.guitarStrum();
      s.pushToast('Lo-fi playlist kicked in. -10 Stress!', 'success');
    }
    s.saveGame();
  },

  completeMission: (missionId) => {
    const s = get();
    const target = s.missions.find((m) => m.id === missionId);
    if (!target || target.completed) return;

    set((state) => ({
      missions: state.missions.map((m) =>
        m.id === missionId ? { ...m, completed: true } : m
      ),
    }));

    if (target.rewardXp) {
      s.applyStatsDelta({ reputation: Math.round(target.rewardXp / 2), knowledge: Math.round(target.rewardXp / 3) });
    }
    if (target.rewardMoney) {
      s.applyStatsDelta({ pocketMoney: target.rewardMoney });
    }
    soundFX.success();
    s.pushToast(`Objective complete: ${target.title}`, 'success');
    s.saveGame();
  },

  setFlag: (key, value = true) => {
    set((s) => ({ flags: { ...s.flags, [key]: value } }));
  },

  setNearbyPrompt: (prompt) => {
    const curr = get().nearbyPrompt;
    if (curr?.id === prompt?.id && curr?.label === prompt?.label && curr?.hint === prompt?.hint) {
      return;
    }
    set({ nearbyPrompt: prompt });
  },

  openDialogue: (dialogueId) => {
    const node = DIALOGUES[dialogueId];
    if (!node) return;
    soundFX.blip();
    set({ activeDialogue: node, activePanel: 'none' });
  },

  selectDialogueChoice: (choice) => {
    const s = get();
    soundFX.blip();
    if (choice.statsDelta) s.applyStatsDelta(choice.statsDelta);
    if (choice.giveItem) s.addItem(choice.giveItem, 1);
    if (choice.completeMission) s.completeMission(choice.completeMission);
    if (choice.toast) s.pushToast(choice.toast, 'funny');

    if (choice.triggerAction === 'scold_shake') {
      soundFX.error();
      s.triggerScoldShake();
    } else if (choice.triggerAction === 'stand_shame') {
      soundFX.error();
      s.triggerScoldShake();
      s.setFlag('isSeated', false);
      s.setFlag('seatStandingShame', true);
    } else if (choice.triggerAction === 'mark_late') {
      s.applyStatsDelta({ attendanceOverall: 3 });
      set((st) => ({ mathsAttendedDelta: Math.max(st.mathsAttendedDelta, 1) }));
    } else if (choice.triggerAction === 'mark_present') {
      s.applyStatsDelta({ attendanceOverall: 5 });
      set((st) => ({ mathsAttendedDelta: Math.max(st.mathsAttendedDelta, 1) }));
    } else if (choice.triggerAction === 'blackboard_quiz') {
      set({ activeDialogue: null, activeChallenge: MATHS_CHALLENGE });
      s.setFlag('gotScolded', true);
      s.saveGame();
      return;
    }

    if (choice.nextNodeId && DIALOGUES[choice.nextNodeId]) {
      set({ activeDialogue: DIALOGUES[choice.nextNodeId] });
    } else {
      set({ activeDialogue: null });
    }
    s.saveGame();
  },

  closeDialogue: () => set({ activeDialogue: null }),

  openCodingChallenge: () => {
    soundFX.blip();
    set({ activeChallenge: CODING_CHALLENGE, activePanel: 'none' });
  },

  openMathsChallenge: () => {
    soundFX.blip();
    set({ activeChallenge: MATHS_CHALLENGE, activePanel: 'none' });
  },

  answerCodingChallenge: (optionId) => {
    const s = get();
    const ch = s.activeChallenge;
    if (!ch) return;
    const picked = ch.options.find((o) => o.id === optionId);
    if (!picked) return;

    if (picked.correct) {
      soundFX.success();
      if (ch.mode === 'maths') {
        s.applyStatsDelta({
          knowledge: 14,
          cgpa: ch.rewardCgpa || 0.25,
          attendanceOverall: ch.rewardAttendance || 5,
          stress: -10,
        });
        s.setFlag('classroomTaskDone', true);
        s.setFlag('seatStandingShame', false);
        set((st) => ({ mathsAttendedDelta: Math.max(st.mathsAttendedDelta, 1) }));
        if (ch.completeMissionId) s.completeMission(ch.completeMissionId);
        s.pushToast(picked.feedback, 'success');
        set({ activeChallenge: null, screen: 'dayComplete' });
      } else {
        s.applyStatsDelta({ codingSkill: 10, knowledge: 8, stress: -4 });
        s.setFlag('codingQuizSolved', true);
        s.pushToast(picked.feedback, 'success');
        set({ activeChallenge: null });
      }
    } else {
      soundFX.error();
      s.triggerScoldShake();
      s.applyStatsDelta({ stress: 5 });
      s.pushToast(picked.feedback, 'warn');
    }
    s.saveGame();
  },

  closeCodingChallenge: () => set({ activeChallenge: null }),

  pushToast: (text, tone = 'info') => {
    const id = `t_${++toastSeq}`;
    set((s) => ({
      toasts: [...s.toasts.slice(-2), { id, text, tone }],
    }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 4500);
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  updateSettings: (partial) => {
    set((s) => {
      const next = { ...s.settings, ...partial };
      soundFX.setMuted(next.muted);
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { settings: next };
    });
  },

  setPlayerSnapshot: (x, z, yaw) => {
    set({ playerSnapshot: { x, z, yaw } });
  },

  setPointerLocked: (locked) => set({ pointerLocked: locked }),

  triggerScoldShake: () => set((s) => ({ scoldShakeNonce: s.scoldShakeNonce + 1 })),

  triggerDayComplete: () => {
    const s = get();
    s.completeMission('step_10_class_task');
    soundFX.success();
    set({ screen: 'dayComplete', activePanel: 'none', activeDialogue: null });
    s.saveGame();
  },
}));
