import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterSelect } from './components/CharacterSelect';
import { LikenessBoard, likenessBoardRequested } from './components/LikenessBoard';
import { MatchView } from './components/MatchView';
import { ResultsScreen } from './components/ResultsScreen';
import { TitleScreen } from './components/TitleScreen';
import { VersusScreen } from './components/VersusScreen';
import { getNextRival, pickRandomDemoMatchup } from './game/characters';
import { applyMatchToSessionStreak, INITIAL_SESSION_STREAK } from './game/sessionStreak';
import { spriteRegistry } from './game/sprites/spriteRegistry';
import {
  CharacterId,
  Difficulty,
  MatchResultSummary,
  ScreenFlow,
  SessionStreak,
} from './game/types';

export default function App() {
  const [assetsReady, setAssetsReady] = useState(() => spriteRegistry.isReady());
  const [screen, setScreen] = useState<ScreenFlow>('TITLE');
  const [matchMode, setMatchMode] = useState<'versus' | 'demo'>('versus');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [playerChar, setPlayerChar] = useState<CharacterId>('soy');
  const [cpuChar, setCpuChar] = useState<CharacterId>('damian');
  const [demoChars, setDemoChars] = useState<[CharacterId, CharacterId]>(['soy', 'damian']);
  const [cpuManuallyPicked, setCpuManuallyPicked] = useState(false);
  const [matchKey, setMatchKey] = useState(1);
  const [lastResult, setLastResult] = useState<MatchResultSummary | null>(null);
  const [sessionStreak, setSessionStreak] = useState<SessionStreak>(INITIAL_SESSION_STREAK);
  const [devLikenessOpen, setDevLikenessOpen] = useState(
    () => import.meta.env.DEV || likenessBoardRequested()
  );
  const lastDemoPairRef = useRef<[CharacterId, CharacterId] | undefined>(undefined);

  useEffect(() => {
    let active = true;
    spriteRegistry.ensureInitialized().then(() => {
      if (active) setAssetsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectPlayer = useCallback(
    (id: CharacterId) => {
      setPlayerChar(id);
      if (!cpuManuallyPicked) {
        setCpuChar(getNextRival(id));
      }
    },
    [cpuManuallyPicked]
  );

  const handleSelectCpu = useCallback((id: CharacterId) => {
    setCpuManuallyPicked(true);
    setCpuChar(id);
  }, []);

  const handleMatchComplete = useCallback((summary: MatchResultSummary) => {
    setLastResult(summary);
    setSessionStreak((prev) => applyMatchToSessionStreak(prev, summary));
    setScreen('RESULTS');
  }, []);

  const handleRematch = useCallback(() => {
    setMatchMode('versus');
    setMatchKey((k) => k + 1);
    setScreen('MATCH');
  }, []);

  const handleLaunchNextDemoMatch = useCallback(() => {
    const nextPair = pickRandomDemoMatchup(lastDemoPairRef.current);
    lastDemoPairRef.current = nextPair;
    setDemoChars(nextPair);
    setMatchMode('demo');
    setMatchKey((k) => k + 1);
    setScreen('MATCH');
  }, []);

  const handleExitToSelect = useCallback(() => {
    setMatchMode('versus');
    setScreen('SELECT');
  }, []);

  const handleExitToTitle = useCallback(() => {
    setMatchMode('versus');
    setScreen('TITLE');
  }, []);

  const handleCloseDevLikeness = useCallback(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('likeness')) {
        url.searchParams.delete('likeness');
        window.history.replaceState({}, '', url.toString());
      }
    }
    setDevLikenessOpen(false);
  }, []);

  const handleOpenDevLikeness = useCallback(() => {
    if (!import.meta.env.DEV) return;
    setDevLikenessOpen(true);
  }, []);

  if (import.meta.env.DEV && (devLikenessOpen || likenessBoardRequested())) {
    if (!assetsReady) {
      return (
        <div className="min-h-screen w-full bg-[#0B0D12] text-slate-200 flex items-center justify-center">
          <p className="text-sm text-slate-400">Baking likeness frames...</p>
        </div>
      );
    }
    return <LikenessBoard onBackToGame={handleCloseDevLikeness} />;
  }

  if (!assetsReady) {
    return (
      <div className="min-h-screen w-full bg-[#0B0D12] text-slate-200 flex flex-col items-center justify-center gap-3">
        <div className="font-display italic font-extrabold text-4xl text-amber-400">
          GHETTOBRAWLER II
        </div>
        <p className="text-sm text-slate-400">Preparing fighter sprite sheets and arenas...</p>
      </div>
    );
  }

  switch (screen) {
    case 'TITLE':
      return (
        <TitleScreen
          difficulty={difficulty}
          onChangeDifficulty={setDifficulty}
          onStart={handleExitToSelect}
          onStartDemo={handleLaunchNextDemoMatch}
          onOpenRigInspector={handleOpenDevLikeness}
        />
      );

    case 'SELECT':
      return (
        <CharacterSelect
          playerChar={playerChar}
          cpuChar={cpuChar}
          difficulty={difficulty}
          onSelectPlayer={handleSelectPlayer}
          onSelectCpu={handleSelectCpu}
          onConfirm={() => {
            setMatchMode('versus');
            setScreen('VERSUS');
          }}
          onBack={handleExitToTitle}
        />
      );

    case 'VERSUS':
      return (
        <VersusScreen
          playerChar={playerChar}
          cpuChar={cpuChar}
          difficulty={difficulty}
          onStartMatch={() => {
            setMatchMode('versus');
            setMatchKey((k) => k + 1);
            setScreen('MATCH');
          }}
          onBack={handleExitToSelect}
        />
      );

    case 'MATCH':
      return (
        <MatchView
          key={matchKey}
          playerChar={matchMode === 'demo' ? demoChars[0] : playerChar}
          cpuChar={matchMode === 'demo' ? demoChars[1] : cpuChar}
          difficulty={difficulty}
          mode={matchMode}
          onMatchComplete={handleMatchComplete}
          onExitToSelect={handleExitToSelect}
          onSkipDemoMatch={handleLaunchNextDemoMatch}
          onExitDemoToTitle={handleExitToTitle}
        />
      );

    case 'RESULTS':
      return lastResult ? (
        <ResultsScreen
          summary={lastResult}
          sessionStreak={sessionStreak}
          onRematch={handleRematch}
          onNextDemoMatch={handleLaunchNextDemoMatch}
          onCharacterSelect={handleExitToSelect}
          onTitle={handleExitToTitle}
        />
      ) : (
        <TitleScreen
          difficulty={difficulty}
          onChangeDifficulty={setDifficulty}
          onStart={handleExitToSelect}
          onStartDemo={handleLaunchNextDemoMatch}
          onOpenRigInspector={handleOpenDevLikeness}
        />
      );
  }
}
