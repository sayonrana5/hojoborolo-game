import { useEffect, useRef } from 'react';
import { CharacterSelect } from './components/CharacterSelect';
import { CodingMiniGame } from './components/CodingMiniGame';
import { DialogueBox } from './components/DialogueBox';
import { GameModals } from './components/GameModals';
import { HudOverlay } from './components/HudOverlay';
import { TitleScreen } from './components/TitleScreen';
import { BTechGameEngine } from './game/engine';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BTechGameEngine | null>(null);
  const screen = useGameStore((s) => s.screen);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new BTechGameEngine(mountRef.current);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleInteractClick = () => {
    engineRef.current?.tryInteract();
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#18212b]">
      {/* Isolated WebGL canvas mount so React UI updates never tear down the 3D scene */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {screen === 'title' && <TitleScreen />}
      {screen === 'charSelect' && <CharacterSelect />}
      {screen === 'playing' && <HudOverlay onTriggerInteract={handleInteractClick} />}

      <DialogueBox />
      <CodingMiniGame />
      <GameModals />
    </div>
  );
}
