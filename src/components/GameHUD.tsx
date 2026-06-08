import React, { useEffect, useState } from 'react';
import { GameStats, CrosshairSettings, Weapon } from '../types';
import { Crosshair, Award, Zap, Compass, RefreshCw, AlertCircle } from 'lucide-react';

interface GameHUDProps {
  stats: GameStats;
  crosshair: CrosshairSettings;
  currentWeapon: Weapon;
  reloading: boolean;
  ammo: number;
  hitResponse: { active: boolean; isHeadshot: boolean; x: number; y: number } | null;
  feedEvents: { id: string; text: string; isHeadshot: boolean }[];
  isLocked: boolean;
  isZoomed: boolean;
}

export default function GameHUD({
  stats,
  crosshair,
  currentWeapon,
  reloading,
  ammo,
  hitResponse,
  feedEvents,
  isLocked,
  isZoomed,
}: GameHUDProps) {
  // Simple CSS styling for the crosshair
  const { color, size, gap, thickness, dot, outline } = crosshair;

  // Track accuracy ratio safely
  const accuracyPercent = stats.shots > 0 ? Math.round((stats.hits / stats.shots) * 100) : 100;

  return (
    <div id="game-hud" className="absolute inset-0 pointer-events-none z-10 select-none flex flex-col justify-between p-6">
      
      {/* 1. Top Match Bar UI (High Density style) */}
      <div className="absolute top-0 left-0 w-full flex justify-center pt-4 z-10">
        <div className="bg-[#0F1923]/95 backdrop-blur-md border-b-2 border-[#FF4655]/90 px-6 py-2 flex items-center gap-8 shadow-2xl">
          <div className="flex flex-col items-center">
            <span className="text-[9px] text-gray-400 uppercase tracking-widest font-black">Score</span>
            <span className="text-xl font-black text-[#5CDBB5]">{stats.score}</span>
          </div>
          
          <div className="flex flex-col items-center bg-[#FF4655] text-white px-5 py-0.5 min-w-[70px]">
            {stats.isTimerRunning ? (
              <>
                <span className="text-lg font-black italic tracking-tighter">
                  {stats.timeRemaining.toFixed(1)}s
                </span>
                <span className="text-[8px] uppercase font-black tracking-widest">LIVE</span>
              </>
            ) : (
              <>
                <span className="text-lg font-black italic tracking-tighter">WARMUP</span>
                <span className="text-[8px] uppercase font-black tracking-widest">PRACTICE</span>
              </>
            )}
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[9px] text-gray-400 uppercase tracking-widest font-black">Hits / Shots</span>
            <span className="text-base font-black text-slate-100 font-mono">
              {stats.hits}<span className="text-gray-500 text-xs">/{stats.shots}</span>
            </span>
          </div>

          <div className="h-6 w-[1px] bg-white/10" />

          <div className="flex flex-col items-center">
            <span className="text-[9px] text-gray-400 uppercase tracking-widest font-black">Accuracy</span>
            <span className="text-base font-black text-[#5CDBB5] font-mono">{accuracyPercent}%</span>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-[9px] text-[#FF4655] uppercase tracking-widest font-black animate-pulse">Streak</span>
            <span className="text-base font-black text-orange-400">{stats.streak}</span>
          </div>
        </div>
      </div>

      {/* Target Feedback feed (Right middle) */}
      <div className="absolute right-6 top-6 flex flex-col gap-1 items-end max-w-xs overflow-hidden z-10">
        {feedEvents.slice(-4).reverse().map((event) => (
          <div
            id={`feed-${event.id}`}
            key={event.id}
            className={`flex items-center gap-2 border-r-4 px-3 py-1.5 text-xs font-black tracking-wide animate-fade-in shadow-md ${
              event.isHeadshot
                ? 'bg-[#FF4655]/20 border-[#FF4655] text-white'
                : 'bg-white/10 border-white text-gray-200'
            }`}
          >
            <span className="w-2 h-2 bg-[#FF4655] rounded-full animate-ping" />
            <span>{event.text}</span>
          </div>
        ))}
      </div>

      {/* Pointerlock locked helper details (Center-Top if unlocked) */}
      {!isLocked && (
        <div className="absolute top-[32%] left-[50%] -translate-x-[50%] -translate-y-[50%] flex flex-col items-center bg-[#0F1923]/95 border border-[#FF4655]/50 p-6 rounded-none max-w-md text-center shadow-2xl backdrop-blur-lg animate-pulse">
          <Compass className="w-10 h-10 text-[#FF4655] mb-2.5" />
          <h2 className="text-sm font-black text-white uppercase tracking-widest mb-1.5">
            화면 대상을 클릭하여 전투 시작
          </h2>
          <p className="text-gray-400 text-[11px] leading-relaxed">
            마우스 방향 전환을 완벽하게 활성화하려면 화면 중앙을 클릭하여 조준선 제어창을 고정해야 합니다. (ESC를 누르면 마우스 커서가 다시 복귀합니다)
          </p>
          <div className="grid grid-cols-3 gap-2 mt-4 text-[9px] uppercase font-black tracking-wider text-slate-300 w-full">
            <div className="p-2 bg-black/40 rounded-none border border-white/5">WASD 이동</div>
            <div className="p-2 bg-black/40 rounded-none border border-white/5">SPACE 점프</div>
            <div className="p-2 bg-black/40 rounded-none border border-white/5">MOUSE L 클릭</div>
          </div>
        </div>
      )}

      {/* CENTER HAIR AND HITMARKERS CROSSHAIR */}
      <div className="absolute inset-0 flex items-center justify-center">
        
        {/* Dynamic Sniper Scope Overlay (Only for Operator sniper + hold Zoom) */}
        {isZoomed && currentWeapon.type === 'sniper' && isLocked && (
          <div className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center animate-fade-in">
            {/* Outer Darkened Aspect Fill Area with circular transparent opening */}
            <div 
              className="absolute inset-0"
              style={{
                background: 'radial-gradient(circle 350px at center, transparent 99%, rgba(0, 0, 0, 0.96) 100%)',
              }}
            />
            {/* Dark fuzzy vignette rim around center opening */}
            <div 
              className="absolute w-[700px] h-[700px] rounded-full"
              style={{
                boxShadow: 'inset 0 0 80px rgba(0, 0, 0, 1), 0 0 0 2000px rgba(0,0,0,0.92)'
              }}
            />
            
            {/* Scope Ring Frame Design */}
            <div className="absolute w-[700px] h-[700px] border-2 border-[#FF4655]/30 rounded-full flex items-center justify-center">
              {/* Giant cross lines */}
              <div className="absolute w-[700px] h-[1px] bg-[#FF4655]/40" />
              <div className="absolute h-[700px] w-[1px] bg-[#FF4655]/40" />
              
              {/* Outer circular bezel */}
              <div className="absolute w-[680px] h-[680px] border border-white/5 rounded-full" />
              
              {/* Inner Double Circle Reticle */}
              <div className="absolute w-24 h-24 border border-[#FF4655]/60 rounded-full flex items-center justify-center">
                <div className="absolute w-2 h-2 bg-[#FF4655] rounded-full" />
              </div>
              
              {/* Sniper windage hashes */}
              <div className="absolute left-[20%] w-[35px] h-[1px] bg-[#FF4655]/50" />
              <div className="absolute right-[20%] w-[35px] h-[1px] bg-[#FF4655]/50" />
              <div className="absolute top-[20%] h-[35px] w-[1px] bg-[#FF4655]/50" />
              <div className="absolute bottom-[20%] h-[35px] w-[1px] bg-[#FF4655]/50" />
              
              {/* Extra sub ticks */}
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className="absolute text-[8px] font-mono text-[#FF4655]/40" style={{ transform: `translateY(${i * 40}px)` }}>
                  -
                </span>
              ))}
            </div>

            {/* Scope Zoom Overlay tag */}
            <div className="absolute bottom-[18%] bg-[#0F1923]/90 border border-[#FF4655]/50 px-3 py-1 font-mono text-[9px] font-black text-[#FF4655] tracking-widest uppercase shadow-xl">
              OPN-SYSTEM // ZOOM 4.5X
            </div>
          </div>
        )}

        {/* Regular Aim zoom Vignette (For rifles and handguns) */}
        {isZoomed && currentWeapon.type !== 'sniper' && isLocked && (
          <div 
            className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-300"
            style={{
              background: 'radial-gradient(circle at center, transparent 45%, rgba(15, 25, 35, 0.6) 100%)',
            }}
          />
        )}

        {/* Dynamic Crosshair (Hidden when sniping in focus zoom) */}
        {isLocked && !(isZoomed && currentWeapon.type === 'sniper') && (
          <div className="relative pointer-events-none flex items-center justify-center">
            
            {/* Center Dot */}
            {dot && (
              <div
                id="crosshair-dot"
                style={{
                  width: `${thickness}px`,
                  height: `${thickness}px`,
                  backgroundColor: color,
                  boxShadow: outline ? '0 0 0 1px #000000' : 'none',
                }}
                className="absolute rounded-full"
              />
            )}

            {/* Top tick */}
            <div
              id="crosshair-tick-top"
              style={{
                bottom: `${gap}px`,
                width: `${thickness}px`,
                height: `${size}px`,
                backgroundColor: color,
                boxShadow: outline ? '0 0 0 1px #000050' : 'none',
              }}
              className="absolute origin-bottom"
            />

            {/* Bottom tick */}
            <div
              id="crosshair-tick-bottom"
              style={{
                top: `${gap}px`,
                width: `${thickness}px`,
                height: `${size}px`,
                backgroundColor: color,
                boxShadow: outline ? '0 0 0 1px #000050' : 'none',
              }}
              className="absolute origin-top"
            />

            {/* Left tick */}
            <div
              id="crosshair-tick-left"
              style={{
                right: `${gap}px`,
                width: `${size}px`,
                height: `${thickness}px`,
                backgroundColor: color,
                boxShadow: outline ? '0 0 0 1px #000050' : 'none',
              }}
              className="absolute origin-right"
            />

            {/* Right tick */}
            <div
              id="crosshair-tick-right"
              style={{
                left: `${gap}px`,
                width: `${size}px`,
                height: `${thickness}px`,
                backgroundColor: color,
                boxShadow: outline ? '0 0 0 1px #000050' : 'none',
              }}
              className="absolute origin-left"
            />
          </div>
        )}

        {/* Dynamic Hitmarker "X" Splash */}
        {hitResponse?.active && (
          <div className="absolute flex items-center justify-center pointer-events-none animate-ping">
            {/* Cross ticks resembling red/cyan hit indicator */}
            <div className="relative w-12 h-12 flex items-center justify-center">
              <div className={`absolute w-7 h-1 rotate-45 rounded-sm ${hitResponse.isHeadshot ? 'bg-[#FF4655] scale-120' : 'bg-[#5CDBB5]'}`} />
              <div className={`absolute w-7 h-1 -rotate-45 rounded-sm ${hitResponse.isHeadshot ? 'bg-[#FF4655] scale-120' : 'bg-[#5CDBB5]'}`} />
              {hitResponse.isHeadshot && (
                <div className="absolute top-[3px] text-[8px] font-black text-[#FF4655] uppercase tracking-widest bg-[#0F1923] px-2 py-0.5 rounded-none border border-[#FF4655]">
                  HEADSHOT
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row: Weapons details and ammunition indicators */}
      <div className="flex justify-between items-end w-full mt-auto">
        
        {/* Health/Shield Panel Mockup styled real state of Game (WASD control reference high density style mockup) */}
        <div className="flex items-end gap-4 bg-[#0F1923]/95 border border-white/10 p-3.5 backdrop-blur-sm">
          <div className="flex flex-col">
            <span className="text-[8px] font-black uppercase text-gray-400 tracking-wider">Control bindings</span>
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-300">
              <span className="text-[#FF4655] font-black">[W,A,S,D]</span> MOVE
              <span className="text-gray-500">|</span>
              <span className="text-[#FF4655] font-black">[MOUSE L]</span> FIRE
              <span className="text-gray-500">|</span>
              <span className="text-[#FF4655] font-black">[MOUSE R (Hold)]</span> ZOOM
              <span className="text-gray-500">|</span>
              <span className="text-[#FF4655] font-black">[R]</span> RELOAD
            </div>
          </div>
        </div>

        {/* Ammunition and reload feedback */}
        <div className="flex flex-col items-end gap-1.5">
          {reloading && (
            <div className="flex items-center gap-1.5 bg-[#FF4655]/20 border border-[#FF4655] px-3 py-1.5 text-[#FF4655] font-bold text-xs animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              재장전 중... (RELOADING)
            </div>
          )}

          {!reloading && ammo === 0 && (
            <div className="flex items-center gap-1.5 bg-amber-500/20 border border-amber-500 px-3 py-1.5 text-amber-400 font-bold text-xs animate-pulse">
              <AlertCircle className="w-3.5 h-3.5" />
              장탄 없음! [R KEY]
            </div>
          )}

          <div className="flex items-end bg-[#0F1923]/95 border border-white/10 px-6 py-3 shadow-2xl backdrop-blur-sm">
            <div className="flex flex-col items-end pr-4 mr-4 border-r border-white/10">
              <span className="text-[8px] font-black uppercase text-gray-400 tracking-widest font-mono">현재 무기 (Arm)</span>
              <span className="text-base font-black text-white italic uppercase tracking-wider">
                {currentWeapon.name}
              </span>
            </div>

            <div className="flex flex-col items-end">
              <span className="text-[8px] font-black uppercase text-gray-400 tracking-widest font-mono">장탄 상태 (Am)</span>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black leading-none ${
                  ammo <= 5 ? 'text-[#FF4655] animate-pulse' : 'text-white'
                }`}>
                  {ammo}
                </span>
                <span className="text-gray-400 text-sm font-black">/ {currentWeapon.capacity}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
