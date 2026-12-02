// Official NIKI "Backburner" pure audio track (3:57, album Nicole — NOT the 4:44 MV)
// with official album-audio Lyric Video (3:54) as silent embed fallback if Topic embed is restricted.
const BACKBURNER_AUDIO_IDS = ['6fIP_pzfd7k', 'qYwsPx-ryxk'] as const;
const BACKBURNER_DURATION_SEC = 237; // 3:57

interface YTPlayerInstance {
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  loadVideoById(videoId: string): void;
  cueVideoById(videoId: string): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getIframe(): HTMLIFrameElement;
}

interface YTNamespace {
  Player: new (
    elementId: string,
    config: {
      height?: string;
      width?: string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    const timeout = window.setTimeout(() => {
      reject(new Error('YouTube API timed out'));
    }, 8000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prevReady?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube API unavailable'));
      }
    };

    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Unable to load YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return apiPromise;
}

interface BackburnerAudioCallbacks {
  onPlayStateChange: (playing: boolean) => void;
  onStatusMessage: (msg: string) => void;
}

/**
 * Audio-only hidden YouTube IFrame Player API controller dedicated solely to
 * "Backburner" by NIKI (official album audio). Mounted outside <dialog> so audio
 * continues seamlessly when closing the popup, and stops when the laptop closes.
 */
export class BackburnerAudioController {
  private player: YTPlayerInstance | null = null;
  private initialized = false;
  private ready = false;
  private pendingPlay = false;
  private isPlaying = false;
  private repeatEnabled = true;
  private sourceIdx = 0;
  private readonly callbacks: BackburnerAudioCallbacks;

  constructor(callbacks: BackburnerAudioCallbacks) {
    this.callbacks = callbacks;
  }

  async ensureMounted(containerId: string, autoPlayWhenReady = false): Promise<void> {
    if (autoPlayWhenReady) this.pendingPlay = true;
    if (this.initialized) {
      if (this.ready && autoPlayWhenReady && this.player) {
        this.pendingPlay = false;
        this.player.playVideo();
      }
      return;
    }
    this.initialized = true;
    this.callbacks.onStatusMessage('loading track...');

    try {
      const YT = await loadYouTubeIframeAPI();
      this.player = new YT.Player(containerId, {
        width: '200',
        height: '200',
        videoId: BACKBURNER_AUDIO_IDS[this.sourceIdx],
        playerVars: {
          autoplay: 0,
          controls: 0,
          rel: 0,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (ev) => {
            this.ready = true;
            const iframe = ev.target.getIframe();
            if (iframe) {
              iframe.title = 'NIKI Backburner audio stream';
              iframe.tabIndex = -1;
              iframe.setAttribute('aria-hidden', 'true');
              iframe.allow = 'autoplay; encrypted-media';
            }
            if (this.pendingPlay) {
              this.pendingPlay = false;
              ev.target.playVideo();
            } else {
              this.callbacks.onStatusMessage('ready · earpods plugged in');
            }
          },
          onStateChange: (ev) => {
            if (ev.data === YT.PlayerState.PLAYING) {
              this.isPlaying = true;
              this.callbacks.onPlayStateChange(true);
              this.callbacks.onStatusMessage('playing via earpods');
            } else if (ev.data === YT.PlayerState.PAUSED) {
              this.isPlaying = false;
              this.callbacks.onPlayStateChange(false);
              this.callbacks.onStatusMessage('paused');
            } else if (ev.data === YT.PlayerState.ENDED) {
              if (this.repeatEnabled) {
                this.player?.seekTo(0, true);
                this.player?.playVideo();
              } else {
                this.isPlaying = false;
                this.callbacks.onPlayStateChange(false);
                this.callbacks.onStatusMessage('track ended');
              }
            }
          },
          onError: () => {
            // Silently fall back from Topic track to official album-audio lyric stream if embed-restricted
            if (this.sourceIdx + 1 < BACKBURNER_AUDIO_IDS.length && this.player) {
              this.sourceIdx += 1;
              const nextId = BACKBURNER_AUDIO_IDS[this.sourceIdx];
              if (this.pendingPlay || this.isPlaying) {
                this.player.loadVideoById(nextId);
              } else {
                this.player.cueVideoById(nextId);
              }
              return;
            }
            this.isPlaying = false;
            this.pendingPlay = false;
            this.callbacks.onPlayStateChange(false);
            this.callbacks.onStatusMessage('audio stream unavailable');
          },
        },
      });
    } catch {
      this.initialized = false;
      this.pendingPlay = false;
      this.callbacks.onStatusMessage('audio offline');
    }
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  setRepeat(repeat: boolean): void {
    this.repeatEnabled = repeat;
  }

  getProgress(): { current: number; duration: number } {
    if (!this.ready || !this.player) {
      return { current: 0, duration: BACKBURNER_DURATION_SEC };
    }
    const duration = this.player.getDuration() || BACKBURNER_DURATION_SEC;
    const current = Math.max(0, Math.min(duration, this.player.getCurrentTime() || 0));
    return { current, duration };
  }

  seekToFraction(fraction: number): void {
    if (!this.ready || !this.player) return;
    const dur = this.player.getDuration() || BACKBURNER_DURATION_SEC;
    this.player.seekTo(Math.max(0, Math.min(dur, dur * fraction)), true);
  }

  restart(): void {
    if (!this.ready || !this.player) return;
    this.player.seekTo(0, true);
    if (!this.isPlaying) {
      this.player.playVideo();
    }
  }

  togglePlay(containerId: string): void {
    if (!this.initialized) {
      void this.ensureMounted(containerId, true);
      return;
    }
    if (!this.ready || !this.player) {
      this.pendingPlay = true;
      this.callbacks.onStatusMessage('buffering Backburner...');
      return;
    }
    if (this.isPlaying) {
      this.player.pauseVideo();
    } else {
      this.player.playVideo();
    }
  }

  pause(): void {
    this.pendingPlay = false;
    if (this.ready && this.player && this.isPlaying) {
      this.player.pauseVideo();
    }
  }

  /**
   * Called automatically when the laptop lid closes and the earpods unplug.
   */
  stopUnplugged(): void {
    this.pendingPlay = false;
    if (this.ready && this.player) {
      try {
        this.player.stopVideo();
      } catch {
        this.player.pauseVideo();
      }
    }
    this.isPlaying = false;
    this.callbacks.onPlayStateChange(false);
    this.callbacks.onStatusMessage('earpods unplugged');
  }
}
