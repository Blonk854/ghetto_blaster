import { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterSelect } from './components/CharacterSelect';
import { LikenessBoard, likenessBoardRequested } from './components/LikenessBoard';
import { MatchView } from './components/MatchView';
import { ResultsScreen } from './components/ResultsScreen';
import { StageSelect } from './components/StageSelect';
import { TitleScreen } from './components/TitleScreen';
import { VersusScreen } from './components/VersusScreen';
import { gamepad } from './components/useGamepad';
import { getNextRival, pickRandomDemoMatchup } from './game/characters';
import { applyMatchToSessionStreak, INITIAL_SESSION_STREAK } from './game/sessionStreak';
import type { Exchange } from './game/versus';
import { spriteRegistry } from './game/sprites/spriteRegistry';
import { loadDamianArena } from './game/rendering/arenas/damianPaintedArena';
import { loadDylanArena } from './game/rendering/arenas/dylanPaintedArena';
import { loadLorenaArena } from './game/rendering/arenas/lorenaPaintedArena';
import { loadPlazaArena } from './game/rendering/arenas/plazaArena';
import { loadSoyArena } from './game/rendering/arenas/soyPaintedArena';
import { loadRollerArena } from './game/rendering/arenas/rollerArena';
import { loadDetroitArena } from './game/rendering/arenas/detroitArena';
import { pickRandomArena, type ArenaId, type VenueAvailability } from './game/venues';
import {
  CharacterId,
  Difficulty,
  MatchResultSummary,
  ScreenFlow,
  SessionStreak,
} from './game/types';

function autostartRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [assetsReady, setAssetsReady] = useState(false);
  const [screen, setScreen] = useState<ScreenFlow>(() => (autostartRequested() ? 'MATCH' : 'TITLE'));
  const [matchMode, setMatchMode] = useState<'versus' | 'local' | 'demo' | 'attract'>('versus');
  const local = matchMode === 'local';
  const demo = matchMode === 'demo' || matchMode === 'attract';
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [playerChar, setPlayerChar] = useState<CharacterId>('soy');
  const [soloRival, setCpuChar] = useState<CharacterId>('damian');
  const [secondPlayer, setSecondPlayer] = useState<CharacterId>('damian');
  const cpuChar = local ? secondPlayer : soloRival;
  const [arena, setArena] = useState<ArenaId>('damian');
  const [availability, setAvailability] = useState<VenueAvailability>({ roller: null, detroit: null });
  const lastDemoArena = useRef<ArenaId>(undefined);
  const [demoChars, setDemoChars] = useState<[CharacterId, CharacterId]>(['soy', 'damian']);
  const [cpuManuallyPicked, setCpuManuallyPicked] = useState(false);
  const [matchKey, setMatchKey] = useState(1);
  const [exchange, setExchange] = useState<Exchange>();
  const [lastResult, setLastResult] = useState<{ summary: MatchResultSummary; newBest: boolean } | null>(null);
  const [sessionStreak, setSessionStreak] = useState<SessionStreak>(INITIAL_SESSION_STREAK);
  const [devLikenessOpen, setDevLikenessOpen] = useState(() => likenessBoardRequested());
  const lastDemoPairRef = useRef<[CharacterId, CharacterId] | undefined>(undefined);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (import.meta.env.DEV && (devLikenessOpen || likenessBoardRequested())) {
      document.body.dataset.state = 'inspector';
    } else if (screen === 'MATCH') {
      document.body.dataset.state = 'playing';
    } else if (screen === 'RESULTS') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'title';
    }
  }, [devLikenessOpen, screen]);

  useEffect(() => {
    let active = true;
    // Bonus arenas load independently of home matches and demos.
    function trackVenue(id: keyof VenueAvailability, loading: Promise<boolean>) {
      loading.then(ready => {
        if (active) setAvailability(current => ({ ...current, [id]: ready }));
      });
    }
    trackVenue('roller', loadRollerArena());
    trackVenue('detroit', loadDetroitArena());
    Promise.all([
      spriteRegistry.ensureInitialized(),
      loadDylanArena(),
      loadDamianArena(),
      loadLorenaArena(),
      loadPlazaArena(),
      loadSoyArena(),
    ]).then(() => {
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
    const next = applyMatchToSessionStreak(sessionStreak, summary);
    setLastResult({ summary, newBest: next.bestWinStreak > sessionStreak.bestWinStreak });
    setSessionStreak(next);
    setScreen('RESULTS');
  }, [sessionStreak]);

  const handleRematch = useCallback(() => {
    setExchange(undefined);
    setMatchKey((k) => k + 1);
    setScreen('MATCH');
  }, []);

  const launchDemo = useCallback((mode: 'demo' | 'attract') => {
    const nextPair = pickRandomDemoMatchup(lastDemoPairRef.current);
    lastDemoPairRef.current = nextPair;
    lastDemoArena.current = pickRandomArena(availability, lastDemoArena.current);
    setArena(lastDemoArena.current);
    setExchange(undefined);
    setDemoChars(nextPair);
    setMatchMode(mode);
    setMatchKey((k) => k + 1);
    setScreen('MATCH');
  }, [availability]);
  const handleLaunchNextDemoMatch = useCallback(() => launchDemo('demo'), [launchDemo]);
  const handleAttract = useCallback(() => launchDemo('attract'), [launchDemo]);

  const handleChangeStage = useCallback(() => setScreen('STAGE_SELECT'), []);

  const handleExitToSelect = useCallback(() => {
    setMatchMode(current => current === 'local' ? 'local' : 'versus');
    setScreen('SELECT');
  }, []);

  const startLocal = useCallback((firstIndex?: number) => {
    gamepad.beginLocal(firstIndex);
    setMatchMode('local');
    setScreen('SELECT');
  }, []);

  const handleExitToTitle = useCallback(() => {
    gamepad.endLocal();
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

  // Menus use independent portraits. Only start a match once the sprite cache is ready.
  if (!assetsReady && screen === 'MATCH') {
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
          onStartLocal={startLocal}
          onStartDemo={handleLaunchNextDemoMatch}
          onAttract={assetsReady ? handleAttract : undefined}
          onOpenRigInspector={handleOpenDevLikeness}
        />
      );

    case 'SELECT':
      return (
        <CharacterSelect
          local={local}
          playerChar={playerChar}
          cpuChar={cpuChar}
          difficulty={difficulty}
          onSelectPlayer={handleSelectPlayer}
          onSelectCpu={local ? setSecondPlayer : handleSelectCpu}
          onConfirm={() => {
            setArena(cpuChar);
            handleChangeStage();
          }}
          onBack={handleExitToTitle}
        />
      );

    case 'STAGE_SELECT':
      return (
        <StageSelect
          local={local}
          playerChar={playerChar}
          cpuChar={cpuChar}
          initialArena={arena}
          assetsReady={assetsReady}
          availability={availability}
          onBack={handleExitToSelect}
          onConfirm={id => {
            setArena(id);
            setScreen('VERSUS');
          }}
        />
      );

    case 'VERSUS':
      return (
        <VersusScreen
          local={local}
          assetsReady={assetsReady}
          playerChar={playerChar}
          cpuChar={cpuChar}
          arena={arena}
          difficulty={difficulty}
          onStartMatch={lines => {
            setExchange(lines);
            setMatchKey((k) => k + 1);
            setScreen('MATCH');
          }}
          onBack={handleChangeStage}
        />
      );

    case 'MATCH':
      return (
        <MatchView
          key={matchKey}
          playerChar={demo ? demoChars[0] : playerChar}
          cpuChar={demo ? demoChars[1] : cpuChar}
          arena={arena}
          difficulty={difficulty}
          mode={matchMode}
          onMatchComplete={matchMode === 'attract' ? handleExitToTitle : handleMatchComplete}
          onExitToSelect={handleExitToSelect}
          onSkipDemoMatch={handleLaunchNextDemoMatch}
          onExitDemoToTitle={handleExitToTitle}
        />
      );

    case 'RESULTS':
      return lastResult ? (
        <ResultsScreen
          summary={lastResult.summary}
          newBest={lastResult.newBest}
          arena={arena}
          exchange={exchange}
          sessionStreak={sessionStreak}
          onRematch={handleRematch}
          onChangeStage={handleChangeStage}
          onNextDemoMatch={handleLaunchNextDemoMatch}
          onCharacterSelect={handleExitToSelect}
          onTitle={handleExitToTitle}
        />
      ) : (
        <TitleScreen
          difficulty={difficulty}
          onChangeDifficulty={setDifficulty}
          onStart={handleExitToSelect}
          onStartLocal={startLocal}
          onStartDemo={handleLaunchNextDemoMatch}
          onAttract={assetsReady ? handleAttract : undefined}
          onOpenRigInspector={handleOpenDevLikeness}
        />
      );
  }
}
