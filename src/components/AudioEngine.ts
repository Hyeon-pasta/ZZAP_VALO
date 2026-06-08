// Procedural Audio Engine for the 3D FPS Game using Web Audio API

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume: number = 0.5;

  init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Failed to initialize Web Audio API", e);
    }
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  private createNoiseBuffer(): AudioBuffer {
    if (!this.ctx) throw new Error("Audio Context not initialized");
    const bufferSize = this.ctx.sampleRate * 1.5; // 1.5 seconds
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playShot(weaponType: 'rifle' | 'pistol' | 'sniper') {
    this.resume();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // 1. Noise Generator for the gunshot punch
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer();

    const noiseFilter = this.ctx.createBiquadFilter();
    const noiseGain = this.ctx.createGain();

    noiseFilter.type = 'lowpass';
    
    // Customize filters based on weapon profile
    if (weaponType === 'sniper') {
      // Deep, booming explosion
      noiseFilter.frequency.setValueAtTime(400, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(10, now + 0.6);
      noiseGain.gain.setValueAtTime(1.5, now);
      noiseGain.gain.linearRampToValueAtTime(0, now + 0.8);
    } else if (weaponType === 'rifle') {
      // Standard rifle snap
      noiseFilter.frequency.setValueAtTime(800, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(20, now + 0.35);
      noiseGain.gain.setValueAtTime(1.0, now);
      noiseGain.gain.linearRampToValueAtTime(0, now + 0.45);
    } else {
      // Pistol/Sheriff high-frequency crack
      noiseFilter.frequency.setValueAtTime(1200, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(50, now + 0.2);
      noiseGain.gain.setValueAtTime(0.8, now);
      noiseGain.gain.linearRampToValueAtTime(0, now + 0.3);
    }

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    // 2. Sine Oscillator for the low-end thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    osc.type = 'triangle';
    
    if (weaponType === 'sniper') {
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.3);
      oscGain.gain.setValueAtTime(1.2, now);
      oscGain.gain.linearRampToValueAtTime(0, now + 0.5);
    } else if (weaponType === 'rifle') {
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
      oscGain.gain.setValueAtTime(0.8, now);
      oscGain.gain.linearRampToValueAtTime(0, now + 0.25);
    } else {
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
      oscGain.gain.setValueAtTime(0.6, now);
      oscGain.gain.linearRampToValueAtTime(0, now + 0.15);
    }

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    noise.start(now);
    osc.start(now);

    noise.stop(now + 1.0);
    osc.stop(now + 0.8);
  }

  playHit(isHeadshot: boolean = false) {
    this.resume();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    if (isHeadshot) {
      // 1. High-frequency chime/ding
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1500, now); // Metallic ping base
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(2200, now); // Second harmonic

      bellGain.gain.setValueAtTime(0.35, now);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc1.connect(bellGain);
      osc2.connect(bellGain);
      bellGain.connect(this.masterGain);

      // 2. High frequency metal spark (bandpass filtered noise)
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(4000, now);
      filter.Q.setValueAtTime(8, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.4, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      osc1.start(now);
      osc2.start(now);
      noise.start(now);

      osc1.stop(now + 0.4);
      osc2.stop(now + 0.4);
      noise.stop(now + 0.2);
    } else {
      // Body or leg hit - the classic high-pitched body shield ping "clank"
      const osc = this.ctx.createOscillator();
      const hitFilter = this.ctx.createBiquadFilter();
      const oscGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100, now);

      hitFilter.type = 'bandpass';
      hitFilter.frequency.setValueAtTime(1800, now);
      hitFilter.Q.setValueAtTime(3, now);

      oscGain.gain.setValueAtTime(0.25, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(hitFilter);
      hitFilter.connect(oscGain);
      oscGain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.2);
    }
  }

  playReload() {
    this.resume();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;

    // Stage 1: eject magazine noise
    const noise1 = this.ctx.createBufferSource();
    noise1.buffer = this.createNoiseBuffer();
    const filter1 = this.ctx.createBiquadFilter();
    filter1.type = 'bandpass';
    filter1.frequency.setValueAtTime(800, now);
    const gain1 = this.ctx.createGain();
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.linearRampToValueAtTime(0, now + 0.15);

    noise1.connect(filter1);
    filter1.connect(gain1);
    gain1.connect(this.masterGain);

    // Stage 2: slide lock/new clip (0.25s later)
    const noise2 = this.ctx.createBufferSource();
    noise2.buffer = this.createNoiseBuffer();
    const filter2 = this.ctx.createBiquadFilter();
    filter2.type = 'bandpass';
    filter2.frequency.setValueAtTime(1500, now + 0.25);
    const gain2 = this.ctx.createGain();
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.setValueAtTime(0.18, now + 0.25);
    gain2.gain.linearRampToValueAtTime(0, now + 0.4);

    noise2.connect(filter2);
    filter2.connect(gain2);
    gain2.connect(this.masterGain);

    noise1.start(now);
    noise2.start(now + 0.25);

    noise1.stop(now + 0.2);
    noise2.stop(now + 0.5);
  }

  playEmptyClick() {
    this.resume();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    
    oscGain.gain.setValueAtTime(0.15, now);
    oscGain.gain.linearRampToValueAtTime(0, now + 0.05);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  playJump() {
    this.resume();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.15);

    gainNode.gain.setValueAtTime(0.08, now);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.25);

    osc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  playLand() {
    this.resume();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer();
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(120, now);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0.12, now);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.12);

    noise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    noise.start(now);
    noise.stop(now + 0.15);
  }
}

export const audioEngine = new AudioEngine();
