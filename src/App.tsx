import React, { useState, useEffect, useRef } from 'react';
import GameCanvas from './components/GameCanvas';
import GameHUD from './components/GameHUD';
import SettingsPanel from './components/SettingsPanel';
import { GameSettings, CrosshairSettings, GameStats, Weapon } from './types';
import { audioEngine } from './components/AudioEngine';
import { Target, RotateCcw, AlertTriangle, ShieldCheck } from 'lucide-react';

const WEAPONS_CATALOG: Record<string, Weapon> = {
  Vandal: {
    name: 'Vandal',
    damageHead: 160,
    damageBody: 40,
    damageLeg: 34,
    fireRate: 9,
    capacity: 25,
    recoilForce: 1.3,
    recoilResetTime: 220,
    soundPitch: 1.0,
    type: 'rifle'
  },
  Sheriff: {
    name: 'Sheriff',
    damageHead: 159,
    damageBody: 55,
    damageLeg: 46,
    fireRate: 4,
    capacity: 6,
    recoilForce: 2.3,
    recoilResetTime: 350,
    soundPitch: 1.2,
    type: 'pistol'
  },
  Operator: {
    name: 'Operator',
    damageHead: 255,
    damageBody: 150,
    damageLeg: 120,
    fireRate: 1,
    capacity: 5,
    recoilForce: 4.5,
    recoilResetTime: 900,
    soundPitch: 0.6,
    type: 'sniper'
  }
};

export default function App() {
  // 1. Initial State configurations
  const [settings, setSettings] = useState<GameSettings>({
    sensitivity: 1.0,
    fov: 103, // Standard competitive FPS FOV
    soundVolume: 0.4,
    weapon: 'Vandal',
    mode: 'STATIC',
  });

  const [crosshair, setCrosshair] = useState<CrosshairSettings>({
    color: '#00ff00', // Green
    size: 6,
    gap: 4,
    thickness: 2,
    dot: false,
    outline: true,
  });

  const [stats, setStats] = useState<GameStats>({
    score: 0,
    hits: 0,
    shots: 0,
    headshots: 0,
    accuracy: 100,
    streak: 0,
    highScore: 0,
    timeRemaining: 45,
    isTimerRunning: false,
  });

  const [ammo, setAmmo] = useState<number>(WEAPONS_CATALOG['Vandal'].capacity);
  const [reloading, setReloading] = useState<boolean>(false);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);

  // Hit Feed states
  const [hitResponse, setHitResponse] = useState<{ active: boolean; isHeadshot: boolean; x: number; y: number } | null>(null);
  const [feedEvents, setFeedEvents] = useState<{ id: string; text: string; isHeadshot: boolean }[]>([]);

  // Time attack game finished modal
  const [showFinishedModal, setShowFinishedModal] = useState<boolean>(false);
  const [sessionRecord, setSessionRecord] = useState<GameStats | null>(null);

  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const currentWeapon = WEAPONS_CATALOG[settings.weapon] || WEAPONS_CATALOG['Vandal'];

  // --- PERSISTENCE: LOAD HIGH SCORE ---
  useEffect(() => {
    const savedHighScore = localStorage.getItem('fps_training_highscore');
    if (savedHighScore) {
      const high = parseInt(savedHighScore);
      setStats((s) => ({ ...s, highScore: high }));
    }
  }, []);

  // Sync volume with Audiosystem
  useEffect(() => {
    audioEngine.setVolume(settings.soundVolume);
  }, [settings.soundVolume]);

  // Sync ammo when switching weapons
  useEffect(() => {
    setAmmo(currentWeapon.capacity);
    setReloading(false);
  }, [settings.weapon]);

  // Restart Time-Attack routine
  useEffect(() => {
    // If the player changes modes, immediately cancel running intervals and reset scores
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    setStats((s) => ({
      ...s,
      score: 0,
      hits: 0,
      shots: 0,
      headshots: 0,
      streak: 0,
      timeRemaining: 45,
      isTimerRunning: false,
    }));
    setShowFinishedModal(false);
  }, [settings.mode]);

  // --- TIMER CHOREOGRAPHY FOR TIME-ATTACK CHALLENGE ---
  useEffect(() => {
    if (settings.mode === 'TIME_ATTACK' && isLocked && !stats.isTimerRunning && !showFinishedModal) {
      // Start countdown
      setStats((s) => ({ ...s, isTimerRunning: true, score: 0, hits: 0, shots: 0, headshots: 0, streak: 0 }));
      
      const startTime = Date.now();
      const initialTime = 45;

      timerIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTime) / 1000;
        const remain = Math.max(0, initialTime - elapsed);

        setStats((s) => {
          if (remain <= 0) {
            // Game end routine
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            
            // Release pointerlock so they can click menus
            document.exitPointerLock();
            
            // Record stats record
            setSessionRecord({
              ...s,
              timeRemaining: 0,
              isTimerRunning: false,
            });
            setShowFinishedModal(true);

            // Record high score
            if (s.score > s.highScore) {
              localStorage.setItem('fps_training_highscore', s.score.toString());
              return { ...s, highScore: s.score, timeRemaining: 0, isTimerRunning: false };
            }
            return { ...s, timeRemaining: 0, isTimerRunning: false };
          }
          return { ...s, timeRemaining: remain };
        });
      }, 100);
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isLocked, settings.mode, showFinishedModal]);

  // --- GAME ACTIONS: GUNSHOT FIRED ---
  const handleShot = () => {
    setStats((s) => ({ ...s, shots: s.shots + 1 }));
  };

  // --- GAME ACTIONS: TARGET BODY OR HEADSHOT HIT ---
  const handleHit = (isHeadshot: boolean, distance: number) => {
    const points = isHeadshot ? 30 : 10;
    
    // Add event log
    const eventText = isHeadshot
      ? `💥 헤드샷 격추 (+30pts) - ${Math.round(distance)}m`
      : `🎯 몸통 타격 (+10pts) - ${Math.round(distance)}m`;
    
    const eventId = Math.random().toString(36).substring(2, 9);
    setFeedEvents((prev) => [...prev, { id: eventId, text: eventText, isHeadshot }]);

    setStats((s) => {
      const nextScore = s.score + points;
      const nextStreak = s.streak + 1;
      
      // Update high score instantly in open/practice modes
      let nextHigh = s.highScore;
      if (settings.mode !== 'TIME_ATTACK' && nextScore > s.highScore) {
        nextHigh = nextScore;
        localStorage.setItem('fps_training_highscore', nextHigh.toString());
      }

      return {
        ...s,
        score: nextScore,
        hits: s.hits + 1,
        headshots: s.headshots + (isHeadshot ? 1 : 0),
        streak: nextStreak,
        highScore: nextHigh,
      };
    });

    // Handle Floating Hit Splashes
    setHitResponse({ active: true, isHeadshot, x: 0, y: 0 });
    setTimeout(() => {
      setHitResponse(null);
    }, 450);
  };

  // Reset training details
  const handleResetStats = () => {
    setStats((s) => ({
      ...s,
      score: 0,
      hits: 0,
      shots: 0,
      headshots: 0,
      streak: 0,
    }));
    setFeedEvents([]);
    setShowFinishedModal(false);
  };

  // Close completed game report
  const restartTimeAttack = () => {
    handleResetStats();
    setShowFinishedModal(false);
  };

  return (
    <div id="app-root" className="relative w-screen h-screen overflow-hidden bg-[#0F1923] font-sans">
      
      {/* 1. Left-Side Options Dashboard */}
      <SettingsPanel
        settings={settings}
        setSettings={setSettings}
        crosshair={crosshair}
        setCrosshair={setCrosshair}
        weapons={WEAPONS_CATALOG}
        onResetStats={handleResetStats}
        highScore={stats.highScore}
      />

      {/* 2. Interactive Three.js 3D Firing Arena */}
      <GameCanvas
        settings={settings}
        crosshair={crosshair}
        stats={stats}
        setStats={setStats}
        currentWeapon={currentWeapon}
        ammo={ammo}
        setAmmo={setAmmo}
        reloading={reloading}
        setReloading={setReloading}
        isLocked={isLocked}
        setIsLocked={setIsLocked}
        onHit={handleHit}
        onShot={handleShot}
        isZoomed={isZoomed}
        setIsZoomed={setIsZoomed}
      />

      {/* 3. Operational Combat HUD Overlay */}
      <GameHUD
        stats={stats}
        crosshair={crosshair}
        currentWeapon={currentWeapon}
        reloading={reloading}
        ammo={ammo}
        hitResponse={hitResponse}
        feedEvents={feedEvents}
        isLocked={isLocked}
        isZoomed={isZoomed}
      />

      {/* 4. Time Attack Challenge Completed Summary Modal */}
      {showFinishedModal && sessionRecord && (
        <div id="modal-finished-overlay" className="absolute inset-0 bg-[#0F1923]/95 z-30 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in pointer-events-auto">
          <div className="bg-[#0F1923] border border-[#FF4655]/40 rounded-none max-w-lg w-full p-6 text-slate-100 shadow-2xl relative select-none">
            
            <div className="flex flex-col items-center text-center border-b border-white/10 pb-4 mb-5">
              <div className="w-12 h-12 bg-[#FF4655]/10 border border-[#FF4655]/40 rounded-none flex items-center justify-center mb-3">
                <Target className="w-6 h-6 text-[#FF4655]" />
              </div>
              <h2 className="text-sm font-black text-white tracking-widest uppercase">
                타임 어택 종료 (CHALLENGE COMPLETE)
              </h2>
              <p className="text-gray-400 text-[11px] mt-1.5">
                45초 동안 사격 훈련을 성공적으로 마쳤습니다. 사격 보고서를 검토하세요.
              </p>
            </div>

            {/* Statistics report grids */}
            <div className="grid grid-cols-2 gap-4 text-center my-4">
              <div className="bg-black/30 border border-white/5 p-3.5 rounded-none">
                <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest">최종 훈련 점수</div>
                <div className="text-3xl font-black text-[#FF4655] tracking-tight mt-0.5">{sessionRecord.score}</div>
              </div>

              <div className="bg-black/30 border border-white/5 p-3.5 rounded-none">
                <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest">적중 명중률</div>
                <div className="text-3xl font-black text-[#5CDBB5] tracking-tight mt-0.5">
                  {sessionRecord.shots > 0 ? Math.round((sessionRecord.hits / sessionRecord.shots) * 100) : 100}%
                </div>
              </div>

              <div className="bg-black/30 border border-white/5 p-3 rounded-none flex flex-col justify-center">
                <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest">타격 (적중 / 발사)</div>
                <div className="text-lg font-black text-slate-300 mt-0.5">
                  {sessionRecord.hits} <span className="text-gray-500 font-normal text-xs">/ {sessionRecord.shots}</span>
                </div>
              </div>

              <div className="bg-black/30 border border-white/5 p-3 rounded-none flex flex-col justify-center">
                <div className="text-[9px] text-gray-400 font-black uppercase tracking-widest">💥 정밀 헤드샷</div>
                <div className="text-lg font-black text-[#5CDBB5] mt-0.5">
                  {sessionRecord.headshots} <span className="text-gray-500 font-normal text-xs">회</span>
                </div>
              </div>
            </div>

            {/* Highscore celebrate alert */}
            {sessionRecord.score >= stats.highScore && sessionRecord.score > 0 && (
              <div className="flex items-center gap-2.5 bg-[#FF4655]/10 border border-[#FF4655]/30 p-3 rounded-none text-rose-200 text-xs my-4">
                <ShieldCheck className="w-4 h-4 text-[#FF4655] shrink-0" />
                <span className="text-[11px]">축하합니다! <strong>NEW RECORD</strong> 최고 훈련 점수를 새롭게 경신하셨습니다!</span>
              </div>
            )}

            {/* Actions button */}
            <div className="flex gap-2.5 mt-6 border-t border-white/10 pt-5">
              <button
                id="btn-re-time-attack"
                onClick={restartTimeAttack}
                className="w-full py-3.5 bg-[#FF4655] hover:bg-[#FF4655]/90 active:scale-[0.98] text-white font-black rounded-none text-[11px] tracking-widest uppercase transition duration-150 cursor-pointer flex justify-center items-center gap-1.5 shadow-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 다시 도전하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
