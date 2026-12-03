import './styles/main.css';
import { CozyAudioEngine } from './audio/rainAudio';
import { PixelBuffer, createDotPrintTile } from './engine/pixelBuffer';
import {
  HOTSPOT_LABELS,
  HOTSPOT_RECTS,
  type HotspotId,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  type LampMode,
  type RainIntensity,
  type Season,
  type TimeOfDay,
  createInitialState,
} from './engine/state';
import { renderDeskAndDevices } from './scene/deskAndDevices';
import { ForestWindowScene } from './scene/forestWindow';
import { renderPropsAndLighting } from './scene/propsAndLighting';
import {
  EarPodsPlayerModalController,
  InspectorModalController,
  wireCozyDialogs,
} from './ui/dialogs';
import { runCozyPreloader } from './ui/preloader';

interface ViewportTransform {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
  scale: number;
}

const TIME_ORDER: readonly TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];
const SEASON_ORDER: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

const TIME_ICONS: Record<TimeOfDay, string> = {
  morning: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 14.5h14M10 4.5v2M5.2 7.2l1.4 1.4M14.8 7.2l-1.4 1.4M6.5 14.5a3.5 3.5 0 0 1 7 0" stroke-linecap="round"/></svg>`,
  afternoon: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="3.4"/><path d="M10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M4.9 4.9l1.4 1.4M13.7 13.7l1.4 1.4M15.1 4.9l-1.4 1.4M6.3 13.7l-1.4 1.4" stroke-linecap="round"/></svg>`,
  evening: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 13.5h14M5 16.2h10M6.2 13.5a3.8 3.8 0 0 1 7.6 0M10 5.5v1.8M5.4 8.2l1.2 1.2M14.6 8.2l-1.2 1.2" stroke-linecap="round"/></svg>`,
  night: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14.8 12.6A5.6 5.6 0 0 1 7.4 5.2a5.8 5.8 0 1 0 7.4 7.4Z" stroke-linejoin="round"/></svg>`,
};

const SEASON_ICONS: Record<Season, string> = {
  spring: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="1.8"/><path d="M10 4.2c1.4 0 2 1.6 1.2 3.1M15.5 8.2c.5 1.3-.8 2.4-2.5 2.1M13.4 14.8c-1.1.9-2.6 0-2.8-1.7M6.6 14.8c-1.1-.9-.5-2.5 1-3M4.5 8.2c.5-1.3 2.2-1.4 3.4-.2" stroke-linecap="round"/></svg>`,
  summer: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15.5 4.5C9.5 4.8 5.4 8.4 4.8 15.2c6.8-.6 10.4-4.7 10.7-10.7Z" stroke-linejoin="round"/><path d="M5 15 11.5 8.5" stroke-linecap="round"/></svg>`,
  autumn: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 3.5 11.8 7l3.7-.7-2 3.2 2.4 2.2-3.6.7-.8 2.2-1.5-1.2-1.5 1.2-.8-2.2-3.6-.7 2.4-2.2-2-3.2 3.7.7L10 3.5Z" stroke-linejoin="round"/><path d="M10 13.5v3.2" stroke-linecap="round"/></svg>`,
  winter: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 3v14M4 6.5l12 7M16 6.5l-12 7M8.3 4.5 10 6l1.7-1.5M8.3 15.5 10 14l1.7 1.5" stroke-linecap="round"/></svg>`,
};

const WEATHER_ICON_RAIN = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5.5 11a3.5 3.5 0 0 1 .4-6.98A4.6 4.6 0 0 1 14.8 5.5a2.8 2.8 0 0 1-.3 5.5H5.5Z" stroke-linejoin="round"/><path d="M7.5 13.8 6.5 16.2M11 13.8 10 16.2M14.2 13.8l-1 2.4" stroke-linecap="round"/></svg>`;
const WEATHER_ICON_CLEAR = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5.5 13.5a3.5 3.5 0 0 1 .4-6.98A4.6 4.6 0 0 1 14.8 8a2.8 2.8 0 0 1-.3 5.5H5.5Z" stroke-linejoin="round"/></svg>`;

function main(): void {
  const state = createInitialState();
  const audio = new CozyAudioEngine();
  const forestWindow = new ForestWindowScene();
  const buffer = new PixelBuffer(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  const inspector = new InspectorModalController();

  const stage = document.getElementById('stage') as HTMLElement;
  const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Unable to acquire 2D canvas context');

  const aboutDialog = document.getElementById('dialog-about') as HTMLDialogElement;
  const inspectorDialog = document.getElementById('dialog-inspector') as HTMLDialogElement;
  const earpodsDialog = document.getElementById('dialog-earpods') as HTMLDialogElement;
  wireCozyDialogs([aboutDialog, inspectorDialog, earpodsDialog]);

  const btnTime = document.getElementById('btn-time') as HTMLButtonElement;
  const timeIcon = document.getElementById('time-icon') as HTMLElement;
  const timeLabel = document.getElementById('time-label') as HTMLElement;
  const btnSeason = document.getElementById('btn-season') as HTMLButtonElement;
  const seasonIcon = document.getElementById('season-icon') as HTMLElement;
  const seasonLabel = document.getElementById('season-label') as HTMLElement;
  const btnWeather = document.getElementById('btn-weather') as HTMLButtonElement;
  const weatherIcon = document.getElementById('weather-icon') as HTMLElement;
  const weatherLabel = document.getElementById('weather-label') as HTMLElement;

  const btnRain = document.getElementById('btn-rain') as HTMLButtonElement;
  const btnMusic = document.getElementById('btn-music') as HTMLButtonElement;
  const btnAbout = document.getElementById('btn-about') as HTMLButtonElement;
  const btnFullscreen = document.getElementById('btn-fullscreen') as HTMLButtonElement;
  const cursorPill = document.getElementById('cursor-pill') as HTMLElement;
  const hintBanner = document.getElementById('hint-banner') as HTMLElement;
  const statusToast = document.getElementById('status-toast') as HTMLElement;
  const hotspotButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.hotspot'));
  const panButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.pan-btn'));

  let toastTimer: number | undefined;
  const showToast = (msg: string) => {
    statusToast.textContent = msg;
    statusToast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      statusToast.classList.remove('is-visible');
    }, 2200);
  };

  let hintDismissed = false;
  const dismissHint = () => {
    if (hintDismissed) return;
    hintDismissed = true;
    hintBanner.classList.remove('is-visible');
  };

  const syncAudioButtons = () => {
    btnRain.setAttribute('aria-pressed', String(state.rainAudioEnabled));
    btnRain.title = `Ambience sound: rain & river (${state.rainAudioEnabled ? 'on' : 'off'})`;
    btnMusic.setAttribute('aria-pressed', String(state.musicAudioEnabled));
    btnMusic.title = `Lo-fi music (${state.musicAudioEnabled ? 'on' : 'off'})`;
  };

  // Earpods NIKI — Backburner Audio Player
  // Auto-mutes procedural lo-fi when Backburner plays; auto-opens laptop if Play pressed while closed
  const earpodsPlayer = new EarPodsPlayerModalController(
    state,
    () => {
      if (state.musicAudioEnabled) {
        state.musicAudioEnabled = audio.setMusicEnabled(false);
        syncAudioButtons();
      }
    },
    () => {
      state.laptopOpen = true;
      if (state.reducedMotion) state.lidProgress = 1;
      audio.playLidToggle(true);
      showToast('laptop opened — earpods plugged in');
    },
  );

  const syncEnvButtons = () => {
    timeLabel.textContent = state.timeOfDay;
    timeIcon.innerHTML = TIME_ICONS[state.timeOfDay];
    btnTime.setAttribute('aria-label', `${state.timeOfDay} — switch time of day`);

    seasonLabel.textContent = state.season;
    seasonIcon.innerHTML = SEASON_ICONS[state.season];
    btnSeason.setAttribute('aria-label', `${state.season} — switch season`);

    const isPrecipOn = state.rainIntensity !== 'off';
    const isSnow = state.season === 'winter';
    const wText = isPrecipOn ? (isSnow ? 'snowy' : 'rainy') : 'clear';
    weatherLabel.textContent = wText;
    weatherIcon.innerHTML = isPrecipOn
      ? isSnow
        ? SEASON_ICONS.winter
        : WEATHER_ICON_RAIN
      : WEATHER_ICON_CLEAR;
    btnWeather.setAttribute('aria-pressed', String(isPrecipOn));
    btnWeather.setAttribute('aria-label', `weather: ${wText}`);
    btnWeather.title = `Weather: ${wText} — click to ${isPrecipOn ? 'clear the sky' : isSnow ? 'make it snow' : 'make it rain'}`;
  };
  syncEnvButtons();

  const getDynamicLabel = (id: HotspotId): string => {
    if (id === 'laptop') {
      return state.laptopOpen
        ? 'laptop — click to close'
        : 'laptop — click to open';
    }
    if (id === 'earpods') {
      if (!state.laptopOpen) {
        return 'earpods (unplugged) — open laptop to play Backburner';
      }
      return state.nikiPlaying
        ? 'earpods — playing NIKI - Backburner'
        : 'earpods — click to play NIKI - Backburner';
    }
    if (id === 'window') {
      if (state.rainIntensity === 'off') {
        return state.season === 'winter'
          ? 'clear winter window — click to make it snow'
          : 'clear forest window — click to make it rain';
      }
      return state.season === 'winter'
        ? 'snowy forest window — click to change how hard it snows'
        : 'rainy forest window — click to change how hard it rains';
    }
    return HOTSPOT_LABELS[id];
  };

  let dotPattern: CanvasPattern | null = null;
  let lastCellSize = 0;

  let cssWidth = window.innerWidth;
  let cssHeight = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    cssWidth = stage.clientWidth || window.innerWidth;
    cssHeight = stage.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cssWidth / Math.max(1, cssHeight) > 1.1) {
      state.mobilePanTarget = 0;
      state.mobilePan = 0;
      panButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.pan === 'center'));
    }
    const targetW = Math.min(2400, Math.round(cssWidth * dpr));
    const targetH = Math.round((targetW / Math.max(1, cssWidth)) * cssHeight);
    canvas.width = Math.max(1, targetW);
    canvas.height = Math.max(1, targetH);
  };

  resize();
  window.addEventListener('resize', resize);

  const getViewportTransform = (): ViewportTransform => {
    const scaleX = cssWidth / LOGICAL_WIDTH;
    const scaleY = cssHeight / LOGICAL_HEIGHT;
    const scale = Math.max(scaleX, scaleY);
    const drawW = LOGICAL_WIDTH * scale;
    const drawH = LOGICAL_HEIGHT * scale;

    const overflowX = Math.max(0, drawW - cssWidth);
    const panOffset = -(overflowX * 0.5) - state.mobilePan * (overflowX * 0.44);
    const drawX = overflowX > 1 ? panOffset : (cssWidth - drawW) * 0.5;
    const drawY = (cssHeight - drawH) * 0.52;

    return { drawX, drawY, drawW, drawH, scale };
  };

  // Fixed camera: hotspots map cleanly to exact scene objects (adapts for open vs closed laptop/earpods)
  const syncHotspots = (vt: ViewportTransform) => {
    for (const btn of hotspotButtons) {
      const id = btn.dataset.target as HotspotId;
      let r = HOTSPOT_RECTS[id];
      if (id === 'laptop' && !state.laptopOpen) {
        r = { x: 174, y: 200, w: 160, h: 52 };
      } else if (id === 'earpods') {
        r = state.laptopOpen
          ? { x: 124, y: 212, w: 38, h: 56 }
          : { x: 112, y: 210, w: 62, h: 48 };
      }
      btn.style.left = `${vt.drawX + r.x * vt.scale}px`;
      btn.style.top = `${vt.drawY + r.y * vt.scale}px`;
      btn.style.width = `${r.w * vt.scale}px`;
      btn.style.height = `${r.h * vt.scale}px`;
    }
  };

  // Top-left Pixel Art controls: Time of Day, Season, Weather On/Off
  btnTime.addEventListener('click', () => {
    dismissHint();
    const nextIdx = (TIME_ORDER.indexOf(state.timeOfDay) + 1) % TIME_ORDER.length;
    state.timeOfDay = TIME_ORDER[nextIdx];
    syncEnvButtons();
    const names: Record<TimeOfDay, string> = {
      morning: 'time: morning — soft dawn mist',
      afternoon: 'time: afternoon — bright daylight',
      evening: 'time: evening — golden hour',
      night: 'time: night — starry cabin sky',
    };
    showToast(names[state.timeOfDay]);
  });

  btnSeason.addEventListener('click', () => {
    dismissHint();
    const nextIdx = (SEASON_ORDER.indexOf(state.season) + 1) % SEASON_ORDER.length;
    state.season = SEASON_ORDER[nextIdx];
    syncEnvButtons();
    const names: Record<Season, string> = {
      spring: 'season: spring — cherry blossoms',
      summer: 'season: summer — lush forest',
      autumn: 'season: autumn — golden maple',
      winter: 'season: winter — snowy pines',
    };
    showToast(names[state.season]);
  });

  btnWeather.addEventListener('click', () => {
    dismissHint();
    if (state.rainIntensity === 'off') {
      state.rainIntensity = state.lastActiveRain;
    } else {
      state.lastActiveRain = state.rainIntensity;
      state.rainIntensity = 'off';
    }
    audio.setRainIntensity(state.rainIntensity);
    syncEnvButtons();
    const isSnow = state.season === 'winter';
    const hearHint = state.rainAudioEnabled ? '' : ' — turn on ambience to hear it';
    showToast(
      state.rainIntensity === 'off'
        ? isSnow
          ? 'weather: clear — crisp winter sky'
          : 'weather: clear — no more rain'
        : isSnow
          ? `weather: snowy${hearHint || ' — falling softly'}`
          : `weather: rainy${hearHint || ' — cozy rainfall'}`,
    );
  });

  // Top-right Pixel Art audio & utility controls
  btnRain.addEventListener('click', () => {
    dismissHint();
    const next = !state.rainAudioEnabled;
    state.rainAudioEnabled = audio.setRainEnabled(next, state.rainIntensity);
    syncAudioButtons();
    const ambienceOnMsg =
      state.rainIntensity === 'off'
        ? 'ambience on — river sounds (weather is clear)'
        : state.season === 'winter'
          ? 'ambience on — snowfall & river sounds'
          : 'ambience on — rain & river sounds';
    showToast(state.rainAudioEnabled ? ambienceOnMsg : 'ambience off');
  });

  btnMusic.addEventListener('click', () => {
    dismissHint();
    const next = !state.musicAudioEnabled;
    if (next) earpodsPlayer.pauseIfPlaying();
    state.musicAudioEnabled = audio.setMusicEnabled(next);
    syncAudioButtons();
    showToast(state.musicAudioEnabled ? 'music on — cozy lo-fi piano' : 'music off');
  });

  btnAbout.addEventListener('click', () => {
    dismissHint();
    if (!aboutDialog.open) aboutDialog.showModal();
  });

  // Hide the fullscreen toggle where the API is unavailable (e.g. iPhone Safari) to free up top-bar space
  if (!document.fullscreenEnabled) {
    btnFullscreen.hidden = true;
  }

  btnFullscreen.addEventListener('click', async () => {
    dismissHint();
    try {
      if (!document.fullscreenElement) {
        if (!document.documentElement.requestFullscreen) {
          showToast('fullscreen is not supported in this view');
          return;
        }
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('fullscreen blocked by browser environment');
    }
  });

  document.addEventListener('fullscreenchange', () => {
    btnFullscreen.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
  });

  const handleHotspotActivate = (target: HotspotId, clientX?: number, clientY?: number) => {
    dismissHint();

    switch (target) {
      case 'laptop': {
        state.laptopOpen = !state.laptopOpen;
        if (state.reducedMotion) {
          state.lidProgress = state.laptopOpen ? 1 : 0;
        }
        audio.playLidToggle(state.laptopOpen);

        let stoppedMusic = false;
        if (!state.laptopOpen) {
          // Closing laptop unplugs earpods -> automatically cuts off playing music
          stoppedMusic = earpodsPlayer.handleLaptopClosed();
          if (state.musicAudioEnabled) {
            state.musicAudioEnabled = audio.setMusicEnabled(false);
            syncAudioButtons();
            stoppedMusic = true;
          }
        } else {
          earpodsPlayer.syncPlugState();
        }

        if (state.hoveredTarget === 'laptop') {
          cursorPill.textContent = getDynamicLabel('laptop');
        }
        showToast(
          state.laptopOpen
            ? 'laptop opened — earpods plugged in'
            : stoppedMusic
              ? 'laptop closed — earpods unplugged, music stopped'
              : 'laptop closed — earpods resting beside laptop',
        );
        break;
      }

      case 'earpods': {
        earpodsPlayer.open();
        break;
      }

      case 'lamp': {
        const order: LampMode[] = ['warm', 'dim', 'off'];
        const next = order[(order.indexOf(state.lampMode) + 1) % order.length];
        state.lampMode = next;
        audio.playLampClick();
        const desc =
          next === 'warm'
            ? 'desk lamp: warm cozy glow'
            : next === 'dim'
              ? 'desk lamp: soft dim light'
              : 'desk lamp: off';
        showToast(desc);
        break;
      }

      case 'coffee': {
        if (state.coffeeLevel > 0) {
          state.coffeeLevel -= 1;
          state.coffeeRipple = 1;
          audio.playIceClink();
          showToast(
            state.coffeeLevel === 0
              ? 'finished the es kopi susu tuku! click again to refill'
              : `sipped es kopi susu tuku (${state.coffeeLevel * 25}% left)`,
          );
        } else {
          state.coffeeLevel = 4;
          state.coffeeRipple = 1;
          audio.playIceClink();
          showToast('fresh iced kopi susu tuku poured!');
        }
        break;
      }

      case 'window': {
        const order: RainIntensity[] = ['off', 'drizzle', 'steady', 'downpour'];
        const next = order[(order.indexOf(state.rainIntensity) + 1) % order.length];
        state.rainIntensity = next;
        if (next !== 'off') state.lastActiveRain = next;
        audio.setRainIntensity(next);
        syncEnvButtons();
        if (next !== 'off' && clientX !== undefined && clientY !== undefined) {
          const vt = getViewportTransform();
          const lx = (clientX - vt.drawX) / vt.scale;
          const ly = (clientY - vt.drawY) / vt.scale;
          forestWindow.addGlassSplash(lx, ly);
        }
        const isSnow = state.season === 'winter';
        const label =
          next === 'off'
            ? isSnow
              ? 'weather: clear — crisp winter sky'
              : 'weather: clear — no more rain'
            : next === 'drizzle'
              ? isSnow
                ? 'outside: light snowflakes'
                : 'outside: gentle mountain drizzle'
              : next === 'downpour'
                ? isSnow
                  ? 'outside: heavy winter snowfall'
                  : 'outside: heavy afternoon downpour'
                : isSnow
                  ? 'outside: steady snowfall'
                  : 'outside: steady rainy forest';
        showToast(label);
        break;
      }

      case 'books':
        inspector.openBooks();
        break;

      case 'notebook':
        inspector.openNotebook();
        break;
    }
  };

  for (const btn of hotspotButtons) {
    const id = btn.dataset.target as HotspotId;
    btn.addEventListener('pointerenter', () => {
      state.hoveredTarget = id;
      cursorPill.textContent = getDynamicLabel(id);
      cursorPill.classList.add('is-visible');
    });
    btn.addEventListener('pointerleave', () => {
      if (state.hoveredTarget === id) {
        state.hoveredTarget = null;
        cursorPill.classList.remove('is-visible');
      }
    });
    btn.addEventListener('focus', () => {
      state.hoveredTarget = id;
    });
    btn.addEventListener('blur', () => {
      if (state.hoveredTarget === id) {
        state.hoveredTarget = null;
      }
    });
    btn.addEventListener('click', (e) => {
      handleHotspotActivate(id, e.clientX || undefined, e.clientY || undefined);
    });
  }

  // Fixed camera: pointermove ONLY positions hover tooltip
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && state.hoveredTarget) {
      const pillW = cursorPill.offsetWidth || 180;
      const x = Math.min(window.innerWidth - pillW - 14, Math.max(14, e.clientX + 14));
      const y = Math.max(14, e.clientY - 34);
      cursorPill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  });

  // Mobile horizontal pan controls
  const setPan = (pan: number) => {
    state.mobilePanTarget = Math.max(-1, Math.min(1, pan));
    panButtons.forEach((b) => {
      const target = b.dataset.pan === 'left' ? -1 : b.dataset.pan === 'right' ? 1 : 0;
      b.classList.toggle('is-active', Math.abs(state.mobilePanTarget - target) < 0.35);
    });
  };

  for (const btn of panButtons) {
    btn.addEventListener('click', () => {
      dismissHint();
      setPan(btn.dataset.pan === 'left' ? -1 : btn.dataset.pan === 'right' ? 1 : 0);
    });
  }

  let touchStartX: number | null = null;
  let touchStartPan = 0;
  stage.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartPan = state.mobilePanTarget;
      }
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchmove',
    (e) => {
      if (touchStartX !== null && e.touches.length === 1) {
        const dx = e.touches[0].clientX - touchStartX;
        if (Math.abs(dx) > 12) {
          setPan(touchStartPan - dx / Math.max(180, cssWidth * 0.65));
        }
      }
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchend',
    () => {
      touchStartX = null;
    },
    { passive: true },
  );

  const motionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  motionMq?.addEventListener?.('change', (ev) => {
    state.reducedMotion = ev.matches;
  });

  // Main render loop
  let lastTs = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    state.time += dt;

    const targetLid = state.laptopOpen ? 1 : 0;
    if (state.reducedMotion) {
      state.lidProgress = targetLid;
    } else if (Math.abs(state.lidProgress - targetLid) > 0.002) {
      state.lidProgress += (targetLid - state.lidProgress) * Math.min(1, dt * 11);
    } else {
      state.lidProgress = targetLid;
    }

    state.mobilePan += (state.mobilePanTarget - state.mobilePan) * Math.min(1, dt * 8);

    if (state.coffeeRipple > 0) {
      state.coffeeRipple = Math.max(0, state.coffeeRipple - dt * 1.6);
    }

    forestWindow.update(dt, state.rainIntensity, state.season, state.reducedMotion);

    forestWindow.render(buffer, state);
    renderDeskAndDevices(buffer, state);
    renderPropsAndLighting(buffer, state);
    buffer.commit();

    const vt = getViewportTransform();
    const ratioX = canvas.width / Math.max(1, cssWidth);
    const ratioY = canvas.height / Math.max(1, cssHeight);

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#111820';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const dx = Math.round(vt.drawX * ratioX);
    const dy = Math.round(vt.drawY * ratioY);
    const dw = Math.round(vt.drawW * ratioX);
    const dh = Math.round(vt.drawH * ratioY);
    ctx.drawImage(buffer.offscreen, dx, dy, dw, dh);

    const cellSize = Math.max(2, Math.round(vt.scale * ratioX));
    if (cellSize !== lastCellSize && cellSize <= 10) {
      lastCellSize = cellSize;
      dotPattern = ctx.createPattern(createDotPrintTile(cellSize), 'repeat');
    }
    if (dotPattern && cellSize >= 3) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillStyle = dotPattern;
      ctx.fillRect(0, 0, dw, dh);
      ctx.restore();
    }

    syncHotspots(vt);
    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);

  runCozyPreloader(state.reducedMotion, () => {
    window.setTimeout(() => {
      if (!hintDismissed) {
        hintBanner.classList.add('is-visible');
        window.setTimeout(dismissHint, 5500);
      }
    }, 350);
  });
}

main();
