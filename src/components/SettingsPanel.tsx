import React from 'react';
import { GameSettings, CrosshairSettings, GameMode, Weapon } from '../types';
import { Sliders, Eye, Target, Sparkles, Volume2, ShieldAlert } from 'lucide-react';

interface SettingsPanelProps {
  settings: GameSettings;
  setSettings: React.Dispatch<React.SetStateAction<GameSettings>>;
  crosshair: CrosshairSettings;
  setCrosshair: React.Dispatch<React.SetStateAction<CrosshairSettings>>;
  weapons: Record<string, Weapon>;
  onResetStats: () => void;
  highScore: number;
}

export default function SettingsPanel({
  settings,
  setSettings,
  crosshair,
  setCrosshair,
  weapons,
  onResetStats,
  highScore,
}: SettingsPanelProps) {
  const modes: { value: GameMode; label: string; desc: string }[] = [
    { value: 'STATIC', label: '열린 연습 (Static)', desc: '과녁 3개가 계속 유지되며, 사격 감각을 조율하는 가벼운 웜업 모드' },
    { value: 'MOVING', label: '트래킹 훈련 (Moving)', desc: '좌우로 왕복 이동하는 과녁을 따라가며 연사 조절 전술 훈련' },
    { value: 'FLICK', label: '순발력 테스트 (Flick)', desc: '단 하나의 과녁만 임의의 순간에 스폰되어 빠르게 에임을 타격하는 훈련' },
    { value: 'TIME_ATTACK', label: '타임 어택 (45s)', desc: '45초의 시간제한 동안 최대한 많은 과녁을 빠르게 파괴하는 모드' },
  ];

  return (
    <div id="settings-panel" className="absolute top-4 left-4 z-20 w-80 max-h-[88vh] overflow-y-auto bg-[#0F1923]/95 text-slate-100 p-4 rounded-sm border border-[#FF4655]/40 shadow-2xl backdrop-blur-md font-sans scrollbar-thin select-none">
      <div className="flex items-center gap-2 border-b border-[#FF4655]/20 pb-3 mb-4">
        <Target className="w-5 h-5 text-[#FF4655] animate-pulse" />
        <h1 className="text-sm font-black uppercase tracking-wider text-white">사격 훈련소 실시간 세팅</h1>
      </div>

      {/* Game Mode */}
      <div className="mb-4">
        <label className="flex items-center gap-1.5 text-[10px] font-black text-[#FF4655] uppercase tracking-widest mb-2">
          <Sparkles className="w-3.5 h-3.5" /> 훈련 모드 선택 (MODES)
        </label>
        <div className="flex flex-col gap-1.5">
          {modes.map((m) => (
            <button
              id={`btn-mode-${m.value}`}
              key={m.value}
              onClick={() => setSettings((s) => ({ ...s, mode: m.value }))}
              className={`w-full text-left p-2 rounded-none border text-xs transition duration-150 cursor-pointer ${
                settings.mode === m.value
                  ? 'bg-[#FF4655]/15 border-[#FF4655] text-white font-bold'
                  : 'bg-black/30 border-white/10 text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="text-xs uppercase tracking-tight">{m.label}</div>
              <div className="text-[9px] text-gray-400 mt-0.5 leading-snug">{m.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Weapon Selector */}
      <div className="mb-4">
        <label className="flex items-center gap-1.5 text-[10px] font-black text-[#FF4655] uppercase tracking-widest mb-2">
          <Target className="w-3.5 h-3.5" /> 무기 선택 (WEAPON TYPE)
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {Object.keys(weapons).map((wpnKey) => (
            <button
              id={`btn-wpn-${wpnKey}`}
              key={wpnKey}
              onClick={() => setSettings((s) => ({ ...s, weapon: wpnKey }))}
              className={`p-2 rounded-none border text-center transition duration-150 cursor-pointer text-xs ${
                settings.weapon === wpnKey
                  ? 'bg-[#FF4655]/15 border-[#FF4655] text-white font-black'
                  : 'bg-black/30 border-white/10 text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="font-bold">{wpnKey}</div>
              <div className="text-[9px] text-gray-400 mt-0.5 uppercase tracking-widest">
                {weapons[wpnKey].type}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Controller Config */}
      <div className="mb-4 space-y-3 p-3 bg-black/40 rounded-none border border-white/10">
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider text-gray-300">
              <Sliders className="w-3.5 h-3.5 text-[#FF4655]" /> 마우스 감도 (SENS)
            </span>
            <span className="text-xs font-mono font-black text-[#FF4655]">{settings.sensitivity.toFixed(2)}</span>
          </div>
          <input
            id="slider-sensitivity"
            type="range"
            min="0.1"
            max="4.0"
            step="0.05"
            value={settings.sensitivity}
            onChange={(e) => setSettings((s) => ({ ...s, sensitivity: parseFloat(e.target.value) }))}
            className="w-full accent-[#FF4655] cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider text-gray-300">
              <Eye className="w-3.5 h-3.5 text-[#FF4655]" /> 시야각 (FOV)
            </span>
            <span className="text-xs font-mono font-black text-[#FF4655]">{settings.fov}</span>
          </div>
          <input
            id="slider-fov"
            type="range"
            min="65"
            max="120"
            step="1"
            value={settings.fov}
            onChange={(e) => setSettings((s) => ({ ...s, fov: parseInt(e.target.value) }))}
            className="w-full accent-[#FF4655] cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider text-gray-300">
              <Volume2 className="w-3.5 h-3.5 text-[#FF4655]" /> 게임 볼륨 (VOL)
            </span>
            <span className="text-xs font-mono font-black text-[#FF4655]">{Math.round(settings.soundVolume * 100)}%</span>
          </div>
          <input
            id="slider-volume"
            type="range"
            min="0.0"
            max="1.0"
            step="0.05"
            value={settings.soundVolume}
            onChange={(e) => setSettings((s) => ({ ...s, soundVolume: parseFloat(e.target.value) }))}
            className="w-full accent-[#FF4655] cursor-pointer"
          />
        </div>
      </div>

      {/* Crosshair Settings */}
      <div className="mb-4">
        <label className="flex items-center gap-1.5 text-[10px] font-black text-[#FF4655] uppercase tracking-widest mb-2 border-t border-[#FF4655]/20 pt-3">
          <Eye className="w-3.5 h-3.5" /> 조준선 세부 커스텀
        </label>
        <div className="space-y-2.5 p-3 bg-black/40 rounded-none border border-white/10 text-xs">
          {/* Color Selector */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">조준선 색상</span>
            <div className="flex gap-1">
              {['#00ff00', '#00ffff', '#ff0000', '#ffffff', '#ffff00'].map((col) => (
                <button
                  id={`btn-crosshair-color-${col.substring(1)}`}
                  key={col}
                  onClick={() => setCrosshair((c) => ({ ...c, color: col }))}
                  style={{ backgroundColor: col }}
                  className={`w-4.5 h-4.5 rounded-none border cursor-pointer border-white/10 hover:scale-110 active:scale-95 transition-transform ${
                    crosshair.color === col ? 'ring-2 ring-[#FF4655] ring-offset-1 ring-offset-[#0F1923]' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-white/5">
            <div>
              <div className="flex justify-between items-center mb-0.5 text-[10px] uppercase tracking-wider">
                <span className="text-gray-400">길이 (Size)</span>
                <span className="font-mono text-gray-300">{crosshair.size}</span>
              </div>
              <input
                id="slider-crosshair-size"
                type="range"
                min="1"
                max="20"
                value={crosshair.size}
                onChange={(e) => setCrosshair((c) => ({ ...c, size: parseInt(e.target.value) }))}
                className="w-full accent-[#5CDBB5] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-0.5 text-[10px] uppercase tracking-wider">
                <span className="text-gray-400">갭 (Gap)</span>
                <span className="font-mono text-gray-300">{crosshair.gap}</span>
              </div>
              <input
                id="slider-crosshair-gap"
                type="range"
                min="0"
                max="15"
                value={crosshair.gap}
                onChange={(e) => setCrosshair((c) => ({ ...c, gap: parseInt(e.target.value) }))}
                className="w-full accent-[#5CDBB5] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-0.5 text-[10px] uppercase tracking-wider">
                <span className="text-gray-400">두께 (Thickness)</span>
                <span className="font-mono text-gray-300">{crosshair.thickness}</span>
              </div>
              <input
                id="slider-crosshair-thickness"
                type="range"
                min="1"
                max="8"
                value={crosshair.thickness}
                onChange={(e) => setCrosshair((c) => ({ ...c, thickness: parseInt(e.target.value) }))}
                className="w-full accent-[#5CDBB5] cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-white/5">
            <button
              id="btn-crosshair-dot"
              onClick={() => setCrosshair((c) => ({ ...c, dot: !c.dot }))}
              className={`p-1.5 border rounded-none cursor-pointer text-center text-[10px] uppercase font-black tracking-widest transition duration-150 ${
                crosshair.dot
                  ? 'border-[#FF4655] text-white bg-[#FF4655]/15'
                  : 'border-white/10 text-gray-400 hover:text-white hover:border-white/20'
              }`}
            >
              센터 점 {crosshair.dot ? 'ON' : 'OFF'}
            </button>

            <button
              id="btn-crosshair-outline"
              onClick={() => setCrosshair((c) => ({ ...c, outline: !c.outline }))}
              className={`p-1.5 border rounded-none cursor-pointer text-center text-[10px] uppercase font-black tracking-widest transition duration-150 ${
                crosshair.outline
                  ? 'border-[#FF4655] text-white bg-[#FF4655]/15'
                  : 'border-white/10 text-gray-400 hover:text-white hover:border-white/20'
              }`}
            >
              외곽선 {crosshair.outline ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[#FF4655]/20 pt-3 mt-4 flex flex-col gap-2">
        <div className="flex justify-between items-center text-xs text-gray-300 font-mono bg-black/40 p-2 rounded-none border border-white/5">
          <span className="text-[10px] tracking-wider uppercase">최고 점수 (RECORD):</span>
          <span className="text-[#FF4655] font-black">{highScore}</span>
        </div>
        <button
          id="btn-reset-stats"
          onClick={onResetStats}
          className="w-full py-2 bg-transparent border border-[#FF4655]/30 hover:border-[#FF4655] hover:bg-[#FF4655]/10 active:scale-[0.98] text-[#FF4655] font-bold rounded-none text-[10px] tracking-wider uppercase transition duration-150 cursor-pointer flex justify-center items-center gap-1.5"
        >
          <ShieldAlert className="w-3.5 h-3.5" /> 훈련 통계 초기화
        </button>
      </div>
    </div>
  );
}
