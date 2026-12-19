export type GameScreen = 'title' | 'charSelect' | 'playing' | 'paused' | 'dayComplete';

export type ActivePanel =
  | 'none'
  | 'inventory'
  | 'missions'
  | 'map'
  | 'timetable'
  | 'profile'
  | 'settings';

export type CharacterId = 'aarav' | 'rohan' | 'kabir';

export interface CharacterArchetype {
  id: CharacterId;
  name: string;
  tag: string;
  tagline: string;
  perk: string;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  shoeColor: number;
  startingStats: Partial<PlayerStats>;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'academic' | 'hostel' | 'food' | 'essential';
  description: string;
  quantity: number;
  usable?: boolean;
  useLabel?: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  hint: string;
  location: 'room' | 'corridor' | 'campus' | 'classroom';
  required: boolean;
  completed: boolean;
  rewardXp?: number;
  rewardMoney?: number;
}

export interface PlayerStats {
  cgpa: number;
  energy: number;
  pocketMoney: number;
  knowledge: number;
  codingSkill: number;
  communication: number;
  friendship: number;
  reputation: number;
  stress: number;
  attendanceOverall: number;
}

export interface SubjectAttendance {
  code: string;
  name: string;
  attended: number;
  total: number;
  professor: string;
}

export interface TimetableSlot {
  time: string;
  activity: string;
  location: string;
  type: 'hostel' | 'lecture' | 'lab' | 'break' | 'study';
}

export interface DialogueChoice {
  label: string;
  effectText?: string;
  statsDelta?: Partial<PlayerStats>;
  completeMission?: string;
  giveItem?: string;
  toast?: string;
  nextNodeId?: string;
  triggerAction?: 'blackboard_quiz' | 'scold_shake' | 'stand_shame' | 'mark_present' | 'mark_late';
}

export interface DialogueNode {
  id: string;
  speaker: string;
  role: string;
  text: string;
  choices: DialogueChoice[];
}

export interface NearbyPrompt {
  id: string;
  label: string;
  hint: string;
  keyLabel: string;
  distance: number;
}

export interface ToastItem {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warn' | 'funny';
}

export interface CodingChallenge {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  mode: 'code' | 'maths';
  rewardAttendance?: number;
  rewardCgpa?: number;
  completeMissionId?: string;
  options: { id: string; label: string; correct: boolean; feedback: string }[];
}

export interface WorldFlags {
  alarmStopped: boolean;
  bedMade: boolean;
  idCardFound: boolean;
  laptopPacked: boolean;
  notesPacked: boolean;
  rajuAwake: boolean;
  doorUnlocked: boolean;
  waterRefilled: boolean;
  noticeRead: boolean;
  maggiCooked: boolean;
  almirahSearched: boolean;
  laundryDone: boolean;
  balconyVisited: boolean;
  codingQuizSolved: boolean;
  wardenTalked: boolean;
  guitarPlayed: boolean;
  freshenedUp: boolean;
  neighbor203Visited: boolean;
  neighbor205Visited: boolean;
  // Phase 2 College & Classroom Flags
  leftHostelRoom: boolean;
  crossedCorridor: boolean;
  exitedHostel: boolean;
  reachedGate: boolean;
  guardChecked: boolean;
  enteredAcademic: boolean;
  foundClassroom101: boolean;
  enteredClassroom: boolean;
  attendedLecture: boolean;
  gotScolded: boolean;
  classroomTaskDone: boolean;
  classroomDoorOpen: boolean;
  isLateForClass: boolean;
  isSeated: boolean;
  seatStandingShame: boolean;
}

export interface GameSettings {
  muted: boolean;
  mouseSensitivity: number;
  invertY: boolean;
  dayNightAuto: boolean;
  attendanceRequirement: number;
}

export interface PlayerTransformSnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface SavedGameState {
  version: number;
  characterId: CharacterId;
  day: number;
  semester: number;
  timeMinutes: number;
  stats: PlayerStats;
  inventory: InventoryItem[];
  missions: Mission[];
  flags: WorldFlags;
  playerPos: { x: number; z: number; yaw: number };
}
