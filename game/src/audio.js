// Synthesised sound effects: no audio files, no network — every sound is
// built from oscillators and filtered noise in the Web Audio API, on the
// first user gesture (browsers block audio before one).
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.32;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.5, delay = 0 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise({ duration, volume = 0.4, frequency = 1200, endFrequency, delay = 0, type = 'bandpass' }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, start);
    if (endFrequency) filter.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
    source.stop(start + duration + 0.05);
  }

  return {
    /** Unlock audio on a user gesture; call from any key or click handler. */
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    punch() {
      noise({ duration: 0.09, volume: 0.55, frequency: 900, endFrequency: 220 });
      tone({ frequency: 150, endFrequency: 55, duration: 0.12, type: 'sine', volume: 0.6 });
    },
    heavy() {
      noise({ duration: 0.16, volume: 0.7, frequency: 600, endFrequency: 120 });
      tone({ frequency: 110, endFrequency: 38, duration: 0.22, type: 'sine', volume: 0.8 });
    },
    block() {
      tone({ frequency: 620, endFrequency: 480, duration: 0.06, type: 'square', volume: 0.16 });
      noise({ duration: 0.05, volume: 0.2, frequency: 3200, endFrequency: 2400 });
    },
    counter() {
      tone({ frequency: 880, endFrequency: 1320, duration: 0.1, type: 'square', volume: 0.22 });
      noise({ duration: 0.12, volume: 0.5, frequency: 1400, endFrequency: 300 });
    },
    whoosh() {
      noise({ duration: 0.18, volume: 0.25, frequency: 500, endFrequency: 2600 });
    },
    fireball() {
      noise({ duration: 0.35, volume: 0.3, frequency: 300, endFrequency: 1800 });
      tone({ frequency: 220, endFrequency: 440, duration: 0.3, type: 'sawtooth', volume: 0.12 });
    },
    jump() {
      tone({ frequency: 280, endFrequency: 520, duration: 0.12, type: 'sine', volume: 0.14 });
    },
    bell() {
      tone({ frequency: 1180, duration: 0.5, type: 'sine', volume: 0.3 });
      tone({ frequency: 1760, duration: 0.4, type: 'sine', volume: 0.18, delay: 0.02 });
    },
    ko() {
      tone({ frequency: 90, endFrequency: 28, duration: 0.8, type: 'sine', volume: 0.9 });
      noise({ duration: 0.6, volume: 0.6, frequency: 500, endFrequency: 60 });
      tone({ frequency: 440, endFrequency: 110, duration: 0.5, type: 'sawtooth', volume: 0.2, delay: 0.05 });
    },
    select() {
      tone({ frequency: 660, duration: 0.07, type: 'square', volume: 0.18 });
      tone({ frequency: 990, duration: 0.09, type: 'square', volume: 0.18, delay: 0.07 });
    },
  };
}
