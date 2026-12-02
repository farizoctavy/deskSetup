import { BackburnerAudioController } from '../audio/youtubePlayer';
import { type WorkspaceState } from '../engine/state';

// Modern Web Guidance: probe discrete display transition support reliably (handles Firefox 129+)
let cachedSupportsDisplayTransition: boolean | undefined;
function canTransitionDisplay(): boolean {
  if (cachedSupportsDisplayTransition !== undefined) return cachedSupportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedSupportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedSupportsDisplayTransition;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeDialogSmoothly(dialog: HTMLDialogElement): Promise<void> {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

export function wireCozyDialogs(dialogs: HTMLDialogElement[]): void {
  const needsClosedByFallback = !('closedBy' in HTMLDialogElement.prototype);

  for (const dialog of dialogs) {
    dialog.addEventListener('cancel', (event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        void closeDialogSmoothly(dialog);
      }
    });

    dialog.addEventListener('close', () => {
      dialog.removeAttribute('data-closing');
      dialog.returnValue = '';
    });

    if (needsClosedByFallback && dialog.getAttribute('closedby') === 'any') {
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          void closeDialogSmoothly(dialog);
        }
        pressedOutside = false;
      });
    }
  }
}

interface BookEntry {
  title: string;
  author: string;
  category: string;
  note: string;
  color: string;
}

const DESK_BOOKS: readonly BookEntry[] = [
  {
    title: 'Timun Jelita 1',
    author: 'Raditya Dika',
    category: 'Fiction',
    note: 'Sitting right on top of the desk stack — warm, witty storytelling alongside iced coffee.',
    color: '#8eb07c',
  },
  {
    title: 'Timun Jelita 2',
    author: 'Raditya Dika',
    category: 'Fiction',
    note: 'Tucked right underneath volume 1, queued up for the next rainy afternoon.',
    color: '#d97a66',
  },
  {
    title: 'MYTSKM',
    author: 'Rintik Sedu',
    category: 'Indonesian Novel',
    note: 'Quiet, reflective prose that fits Bandung rainy afternoons.',
    color: '#6c87a3',
  },
  {
    title: 'Storyworthy',
    author: 'Matthew Dicks',
    category: 'Storytelling',
    note: 'A reminder that great product design is also great everyday storytelling.',
    color: '#cf8736',
  },
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    category: 'Habits & Craft',
    note: 'Small 1% daily craft improvements compound into work you are proud of.',
    color: '#ebe5d8',
  },
  {
    title: 'Naruto',
    author: 'Masashi Kishimoto',
    category: 'Manga',
    note: 'Classic orange spine on the desk for nostalgia and creative spark.',
    color: '#f0681a',
  },
  {
    title: 'Detective Conan',
    author: 'Gosho Aoyama',
    category: 'Manga',
    note: 'Sharp observation & curiosity — surprisingly close to UX research!',
    color: '#b52b2b',
  },
];

export class InspectorModalController {
  private readonly dialog: HTMLDialogElement;
  private readonly kickerEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly bodyEl: HTMLElement;

  constructor() {
    const dialog = document.getElementById('dialog-inspector') as HTMLDialogElement | null;
    const kickerEl = document.getElementById('inspector-kicker');
    const titleEl = document.getElementById('inspector-title');
    const bodyEl = document.getElementById('inspector-body');
    if (!dialog || !kickerEl || !titleEl || !bodyEl) {
      throw new Error('Missing inspector dialog markup');
    }
    this.dialog = dialog;
    this.kickerEl = kickerEl;
    this.titleEl = titleEl;
    this.bodyEl = bodyEl;
  }

  openBooks(): void {
    this.kickerEl.textContent = 'left desk stack · books & manga';
    this.titleEl.textContent = "fariz's desk reading list";

    this.bodyEl.innerHTML = `
      <ul class="books-list" role="list">
        ${DESK_BOOKS.map(
          (book) => `
            <li class="book-item">
              <span class="book-spine-chip" style="background:${book.color}" aria-hidden="true"></span>
              <div class="book-info">
                <h2>${book.title}</h2>
                <p><strong>${book.author}</strong> — ${book.note}</p>
              </div>
              <span class="book-tag">${book.category}</span>
            </li>`,
        ).join('')}
      </ul>
    `;

    if (!this.dialog.open) this.dialog.showModal();
  }

  openNotebook(): void {
    this.kickerEl.textContent = 'desk stationery · field notes';
    this.titleEl.textContent = 'cozy desk checklist';

    this.bodyEl.innerHTML = `
      <div class="notebook-sheet">
        <h2>Bandung · Cozy Desk Checklist</h2>
        <ul>
          <li>[x] Order Es Kopi Susu Tetangga (Tuku)</li>
          <li>[x] Plug and playing music with earpods on laptop</li>
          <li>[x] Turn on warm desk lamp + NIKI — Backburner</li>
          <li>[x] Watch the seasons &amp; sky shift outside the wooden window</li>
          <li>[ ] Finish Timun Jelita 2 before night falls</li>
        </ul>
      </div>
    `;

    if (!this.dialog.open) this.dialog.showModal();
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

const WAVE_HEIGHTS = [4, 7, 11, 8, 14, 19, 13, 22, 16, 20, 12, 18, 22, 15, 19, 11, 16, 9, 12, 6, 4];

export class EarPodsPlayerModalController {
  private readonly dialog: HTMLDialogElement;
  private readonly statusEl: HTMLElement;
  private readonly playBtn: HTMLButtonElement;
  private readonly repeatBtn: HTMLButtonElement;
  private readonly heartBtn: HTMLButtonElement;
  private readonly scrubber: HTMLInputElement;
  private readonly timeCurEl: HTMLElement;
  private readonly timeDurEl: HTMLElement;
  private readonly unpluggedOverlay: HTMLElement;
  private readonly waveCanvas: HTMLCanvasElement;
  private readonly waveCtx: CanvasRenderingContext2D | null;
  private readonly yt: BackburnerAudioController;
  private readonly state: WorkspaceState;
  private readonly onNeedOpenLaptop: () => void;
  private rafId: number | null = null;
  private isScrubbing = false;
  private repeatOn = true;

  constructor(
    state: WorkspaceState,
    onNikiStartsPlaying: () => void,
    onNeedOpenLaptop: () => void,
  ) {
    this.state = state;
    this.onNeedOpenLaptop = onNeedOpenLaptop;

    const dialog = document.getElementById('dialog-earpods') as HTMLDialogElement | null;
    const statusEl = document.getElementById('earpods-api-status');
    const playBtn = document.getElementById('earpods-play') as HTMLButtonElement | null;
    const restartBtn = document.getElementById('earpods-restart') as HTMLButtonElement | null;
    const nextBtn = document.getElementById('earpods-next') as HTMLButtonElement | null;
    const repeatBtn = document.getElementById('earpods-repeat') as HTMLButtonElement | null;
    const heartBtn = document.getElementById('earpods-heart') as HTMLButtonElement | null;
    const scrubber = document.getElementById('earpods-scrubber') as HTMLInputElement | null;
    const timeCurEl = document.getElementById('earpods-time-cur');
    const timeDurEl = document.getElementById('earpods-time-dur');
    const unpluggedOverlay = document.getElementById('earpods-unplugged-badge');
    const waveCanvas = document.getElementById('backburner-wave-canvas') as HTMLCanvasElement | null;

    if (
      !dialog ||
      !statusEl ||
      !playBtn ||
      !restartBtn ||
      !nextBtn ||
      !repeatBtn ||
      !heartBtn ||
      !scrubber ||
      !timeCurEl ||
      !timeDurEl ||
      !unpluggedOverlay ||
      !waveCanvas
    ) {
      throw new Error('Missing EarPods player dialog markup');
    }

    this.dialog = dialog;
    this.statusEl = statusEl;
    this.playBtn = playBtn;
    this.repeatBtn = repeatBtn;
    this.heartBtn = heartBtn;
    this.scrubber = scrubber;
    this.timeCurEl = timeCurEl;
    this.timeDurEl = timeDurEl;
    this.unpluggedOverlay = unpluggedOverlay;
    this.waveCanvas = waveCanvas;
    this.waveCtx = waveCanvas.getContext('2d');

    this.yt = new BackburnerAudioController({
      onPlayStateChange: (playing) => {
        this.state.nikiPlaying = playing;
        this.playBtn.setAttribute('aria-pressed', String(playing));
        this.playBtn.setAttribute('aria-label', playing ? 'Pause Backburner' : 'Play Backburner');
        if (playing) onNikiStartsPlaying();
      },
      onStatusMessage: (msg) => {
        this.statusEl.textContent = msg;
      },
    });

    playBtn.addEventListener('click', () => {
      if (!this.state.laptopOpen) {
        // Automatically open laptop & plug earpods in so Backburner plays seamlessly
        this.onNeedOpenLaptop();
        this.syncPlugState();
      }
      this.yt.togglePlay('yt-backburner-engine');
    });

    restartBtn.addEventListener('click', () => {
      if (!this.state.laptopOpen) return;
      this.yt.restart();
    });

    nextBtn.addEventListener('click', () => {
      if (!this.state.laptopOpen) return;
      this.yt.restart();
    });

    repeatBtn.addEventListener('click', () => {
      this.repeatOn = !this.repeatOn;
      this.yt.setRepeat(this.repeatOn);
      this.repeatBtn.setAttribute('aria-pressed', String(this.repeatOn));
      this.repeatBtn.classList.toggle('is-active', this.repeatOn);
      this.repeatBtn.title = this.repeatOn ? 'Repeat on' : 'Repeat off';
    });

    heartBtn.addEventListener('click', () => {
      const next = this.heartBtn.getAttribute('aria-pressed') !== 'true';
      this.heartBtn.setAttribute('aria-pressed', String(next));
    });

    scrubber.addEventListener('pointerdown', () => {
      this.isScrubbing = true;
    });
    scrubber.addEventListener('change', () => {
      this.isScrubbing = false;
      if (this.state.laptopOpen) {
        this.yt.seekToFraction(Number(this.scrubber.value) / 1000);
      }
    });

    this.dialog.addEventListener('close', () => {
      this.stopVisualLoop();
    });

    this.drawWaveform(0);
  }

  private stopVisualLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private startVisualLoop(): void {
    this.stopVisualLoop();
    const tick = () => {
      if (!this.dialog.open) return;
      this.syncPlugState();
      this.drawWaveform(this.state.time);

      const { current, duration } = this.yt.getProgress();
      if (!this.isScrubbing) {
        this.scrubber.value = String(Math.round((current / Math.max(1, duration)) * 1000));
      }
      this.timeCurEl.textContent = formatTime(current);
      this.timeDurEl.textContent = formatTime(duration);

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private drawWaveform(t: number): void {
    const ctx = this.waveCtx;
    if (!ctx) return;
    const w = this.waveCanvas.width;
    const h = this.waveCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const active = this.state.nikiPlaying && this.state.laptopOpen && !this.state.reducedMotion;
    const barW = 4;
    const gap = 3;
    const totalW = WAVE_HEIGHTS.length * (barW + gap) - gap;
    const startX = Math.floor((w - totalW) / 2);

    for (let i = 0; i < WAVE_HEIGHTS.length; i++) {
      const base = WAVE_HEIGHTS[i];
      const mod = active ? 0.65 + 0.5 * Math.abs(Math.sin(t * 5.2 + i * 0.65)) : 0.85;
      const bh = Math.max(4, Math.min(h - 2, Math.round(base * mod)));
      const bx = startX + i * (barW + gap);
      const by = Math.floor((h - bh) / 2);
      ctx.fillStyle = active ? '#b54b27' : '#171c26';
      ctx.fillRect(bx, by, barW, bh);
    }
  }

  syncPlugState(): void {
    const plugged = this.state.laptopOpen;
    this.unpluggedOverlay.hidden = plugged;
    if (!plugged && !this.state.nikiPlaying) {
      this.statusEl.textContent = 'earpods unplugged';
    } else if (plugged && this.statusEl.textContent.includes('unplugged')) {
      this.statusEl.textContent = 'ready · earpods plugged in';
    }
  }

  open(): void {
    this.syncPlugState();
    if (!this.dialog.open) {
      this.dialog.showModal();
    }
    this.startVisualLoop();
    if (this.state.laptopOpen) {
      void this.yt.ensureMounted('yt-backburner-engine', false);
    }
  }

  pauseIfPlaying(): void {
    this.yt.pause();
  }

  handleLaptopClosed(): boolean {
    const wasPlaying = this.yt.getIsPlaying() || this.state.nikiPlaying;
    this.yt.stopUnplugged();
    this.scrubber.value = '0';
    this.timeCurEl.textContent = '0:00';
    this.syncPlugState();
    return wasPlaying;
  }
}
