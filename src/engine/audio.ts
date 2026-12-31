/**
 * Motor de audio híbrido de Barro y Gloria:
 * - Efectos retro sintetizados vía Web Audio API (funcionan sin archivos externos).
 * - Si el usuario coloca archivos .mp3 en `public/sonidos/`, los reproduce automáticamente
 *   (bombos.mp3 en loop suave + silbato/victoria/empate/derrota/ascenso).
 */

const STORAGE_MUTE = 'barro_y_gloria_audio_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private ambientAudio: HTMLAudioElement | null = null;
  private ambientChecked = false;
  private ambientAvailable = false;
  private fileCache = new Map<string, boolean>();
  private listeners = new Set<(muted: boolean) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(STORAGE_MUTE) === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public subscribe(fn: (muted: boolean) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem(STORAGE_MUTE, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }

    if (this.muted) {
      this.pauseAmbient();
    } else {
      this.unlock();
      this.startAmbientIfAvailable();
      this.playClick();
    }

    this.listeners.forEach((fn) => fn(this.muted));
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    if (this.muted) return;
    this.getContext();
    this.startAmbientIfAvailable();
  }

  private startAmbientIfAvailable(): void {
    if (this.muted || typeof window === 'undefined') return;

    if (this.ambientAudio && this.ambientAvailable) {
      if (this.ambientAudio.paused) {
        void this.ambientAudio.play().catch(() => {});
      }
      return;
    }

    if (this.ambientChecked && !this.ambientAvailable) return;
    this.ambientChecked = true;

    // Verificamos suavemente si existe /sonidos/bombos.mp3 sin ensuciar la consola
    fetch('/sonidos/bombos.mp3', { method: 'HEAD' })
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && (ct.includes('audio') || ct.includes('octet-stream'))) {
          this.ambientAvailable = true;
          const audio = new Audio('/sonidos/bombos.mp3');
          audio.loop = true;
          audio.volume = 0.22;
          this.ambientAudio = audio;
          if (!this.muted) {
            void audio.play().catch(() => {});
          }
        }
      })
      .catch(() => {
        this.ambientAvailable = false;
      });
  }

  private pauseAmbient(): void {
    if (this.ambientAudio && !this.ambientAudio.paused) {
      this.ambientAudio.pause();
    }
  }

  /**
   * Intenta reproducir `/sonidos/<nombre>.mp3`. Si no existe, ejecuta el sintetizador retro.
   */
  private playMp3OrSynth(nombre: string, volumen: number, synthFallback: () => void): void {
    if (this.muted) return;
    this.unlock();

    const url = `/sonidos/${nombre}.mp3`;
    const cached = this.fileCache.get(nombre);

    if (cached === false) {
      synthFallback();
      return;
    }

    if (cached === true) {
      const a = new Audio(url);
      a.volume = volumen;
      void a.play().catch(() => synthFallback());
      return;
    }

    // Primera vez: chequeamos rápido con HEAD si el archivo existe realmente
    fetch(url, { method: 'HEAD' })
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        if (res.ok && (ct.includes('audio') || ct.includes('octet-stream'))) {
          this.fileCache.set(nombre, true);
          const a = new Audio(url);
          a.volume = volumen;
          void a.play().catch(() => synthFallback());
        } else {
          this.fileCache.set(nombre, false);
          synthFallback();
        }
      })
      .catch(() => {
        this.fileCache.set(nombre, false);
        synthFallback();
      });
  }

  private tone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // ==================== EFECTOS PÚBLICOS ====================

  /** Clic seco estilo PC Fútbol / arcade */
  public playClick(): void {
    if (this.muted) return;
    this.unlock();
    this.tone(540, 0, 0.045, 'square', 0.045, 760);
  }

  /** Cambio de pestaña */
  public playTab(): void {
    if (this.muted) return;
    this.unlock();
    this.tone(440, 0, 0.05, 'triangle', 0.055);
    this.tone(660, 0.04, 0.06, 'triangle', 0.055);
  }

  /** Error o acción rechazada */
  public playError(): void {
    if (this.muted) return;
    this.unlock();
    this.tone(220, 0, 0.09, 'sawtooth', 0.06, 150);
    this.tone(160, 0.08, 0.12, 'sawtooth', 0.055, 110);
  }

  /** Oferta de mercado / fichaje / caja */
  public playOferta(): void {
    if (this.muted) return;
    this.unlock();
    this.tone(659.25, 0, 0.08, 'square', 0.055); // E5
    this.tone(880, 0.075, 0.08, 'square', 0.055); // A5
    this.tone(1318.5, 0.15, 0.18, 'square', 0.06); // E6
  }

  /** Alerta de evento aleatorio / diario retro */
  public playEvento(): void {
    if (this.muted) return;
    this.unlock();
    this.tone(523.25, 0, 0.07, 'square', 0.055);
    this.tone(659.25, 0.08, 0.07, 'square', 0.055);
    this.tone(523.25, 0.16, 0.07, 'square', 0.055);
    this.tone(783.99, 0.24, 0.18, 'square', 0.06);
  }

  /** Pitazo del árbitro (usa silbato.mp3 si existe, sino silbato sintetizado con trino) */
  public playSilbato(): void {
    this.playMp3OrSynth('silbato', 0.5, () => {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      // Frecuencia clásica de silbato de árbitro (~2.85 kHz) con trino de bolita (~38 Hz)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2820, now);
      osc.frequency.linearRampToValueAtTime(2940, now + 0.08);
      osc.frequency.setValueAtTime(2860, now + 0.28);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(38, now);
      lfoGain.gain.setValueAtTime(115, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.025);
      gain.gain.setValueAtTime(0.095, now + 0.26);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.4);
      lfo.stop(now + 0.4);
    });
  }

  /** Victoria / Gol (usa victoria.mp3 si existe, sino fanfarria retro) */
  public playVictoria(): void {
    this.playMp3OrSynth('victoria', 0.55, () => {
      this.tone(523.25, 0.0, 0.11, 'square', 0.065); // C5
      this.tone(659.25, 0.1, 0.11, 'square', 0.065); // E5
      this.tone(783.99, 0.2, 0.11, 'square', 0.07);  // G5
      this.tone(1046.5, 0.31, 0.34, 'square', 0.075); // C6
      this.tone(783.99, 0.31, 0.34, 'triangle', 0.05);
    });
  }

  /** Empate (usa empate.mp3 si existe, sino acorde neutro) */
  public playEmpate(): void {
    this.playMp3OrSynth('empate', 0.45, () => {
      this.tone(440, 0.0, 0.13, 'triangle', 0.065);
      this.tone(493.88, 0.14, 0.22, 'triangle', 0.06);
    });
  }

  /** Derrota (usa derrota.mp3 si existe, sino motivo descendente) */
  public playDerrota(): void {
    this.playMp3OrSynth('derrota', 0.5, () => {
      this.tone(392.0, 0.0, 0.16, 'sawtooth', 0.055);
      this.tone(369.99, 0.16, 0.16, 'sawtooth', 0.055);
      this.tone(349.23, 0.32, 0.16, 'sawtooth', 0.055);
      this.tone(311.13, 0.48, 0.36, 'sawtooth', 0.055, 290);
    });
  }

  /** Ascenso / Campeón (usa ascenso.mp3 si existe, sino fanfarria épica arcade) */
  public playAscenso(): void {
    this.playMp3OrSynth('ascenso', 0.65, () => {
      const notes: Array<[number, number, number]> = [
        [523.25, 0.0, 0.1],
        [523.25, 0.11, 0.1],
        [523.25, 0.22, 0.1],
        [659.25, 0.33, 0.18],
        [587.33, 0.52, 0.14],
        [659.25, 0.67, 0.14],
        [783.99, 0.82, 0.2],
        [1046.5, 1.04, 0.48],
      ];
      notes.forEach(([f, t, d]) => {
        this.tone(f, t, d, 'square', 0.07);
        this.tone(f / 2, t, d, 'triangle', 0.045);
      });
    });
  }
}

export const soundEngine = new SoundEngine();
