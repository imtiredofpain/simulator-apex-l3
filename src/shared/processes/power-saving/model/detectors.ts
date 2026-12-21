import type { BatteryInfo } from './types';
import { usePowerSavingStore } from './store';

// --- Battery (best-effort; в некоторых браузерах недоступно)
interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  level: number; // 0..1
}

function getBattery(): Promise<BatteryInfo> {
  const navAny = navigator as Navigator & {
    getBattery?: () => Promise<BatteryManagerLike>;
  };
  if (!navAny.getBattery) {
    return Promise.resolve({ supported: false, level: null, charging: null });
  }
  return navAny
    .getBattery()
    .then((bm) => ({
      supported: true,
      level: typeof bm.level === 'number' ? bm.level : null,
      charging: typeof bm.charging === 'boolean' ? bm.charging : null,
    }))
    .catch(() => ({ supported: false, level: null, charging: null }));
}

export function initBatteryWatcher(): () => void {
  let cleanup: (() => void) | null = null;
  const apply = (info: BatteryInfo) => {
    usePowerSavingStore.getState().updateSignals({
      batterySupported: info.supported,
      batteryLevel: info.level,
      batteryCharging: info.charging,
    });
  };

  getBattery().then((info) => {
    apply(info);
    const navAny = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (!navAny.getBattery) return;

    navAny
      .getBattery?.()
      .then((bm) => {
        const onLevel = () =>
          apply({ supported: true, level: bm.level, charging: bm.charging });
        const onCharge = () =>
          apply({ supported: true, level: bm.level, charging: bm.charging });
        bm.addEventListener?.('levelchange', onLevel as EventListener);
        bm.addEventListener?.('chargingchange', onCharge as EventListener);
        cleanup = () => {
          bm.removeEventListener?.('levelchange', onLevel as EventListener);
          bm.removeEventListener?.('chargingchange', onCharge as EventListener);
        };
      })
      .catch(() => {
        /* ignore */
      });
  });

  return () => {
    cleanup?.();
  };
}

// --- Save-Data
export function initSaveDataWatcher(): () => void {
  const conn = (
    navigator as Navigator & {
      connection?: {
        saveData?: boolean;
        addEventListener?: (t: string, cb: () => void) => void;
        removeEventListener?: (t: string, cb: () => void) => void;
      };
    }
  ).connection;
  const apply = () => {
    usePowerSavingStore
      .getState()
      .updateSignals({ saveData: Boolean(conn?.saveData) });
  };
  apply();
  const onChange = () => apply();
  conn?.addEventListener?.('change', onChange);
  return () => conn?.removeEventListener?.('change', onChange);
}

// --- Reduced Motion
export function initReducedMotionWatcher(): () => void {
  const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const apply = () =>
    usePowerSavingStore
      .getState()
      .updateSignals({ prefersReducedMotion: Boolean(mq?.matches) });
  apply();
  const onChange = () => apply();
  mq?.addEventListener?.('change', onChange);
  return () => mq?.removeEventListener?.('change', onChange);
}

// --- Low FPS detector (скользящее окно)
export function initLowFpsWatcher(
  thresholdFps = 30,
  sampleMs = 3000
): () => void {
  let rafId = 0;
  const frames: number[] = [];
  const reset = () => { frames.length = 0; };

  const tick = (time: number) => {
    frames.push(time);
    // Оставляем один кадр перед границей окна. Первый кадр загрузки
    // и время в фоновой вкладке не должны отключать анимации.
    while (frames.length > 1 && frames[1] <= time - sampleMs) frames.shift();
    const elapsed = time - frames[0];
    if (elapsed >= sampleMs) {
      const fps = ((frames.length - 1) * 1000) / elapsed;
      usePowerSavingStore.getState().updateSignals({ lowFps: fps < thresholdFps });
    }
    rafId = requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange', reset);
  rafId = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(rafId);
    document.removeEventListener('visibilitychange', reset);
  };
}
