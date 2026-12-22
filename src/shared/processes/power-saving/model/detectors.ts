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

// Измеряем по полным окнам, чтобы колебания около порога не меняли режим каждый кадр.
export function initLowFpsWatcher(
  thresholdFps = 30,
  sampleMs = 3000
): () => void {
  let rafId = 0;
  let start: number | undefined;
  let frames = 0;
  let slowWindows = 0;
  let healthyWindows = 0;
  const reset = () => {
    start = undefined;
    frames = 0;
    slowWindows = 0;
    healthyWindows = 0;
  };

  const tick = (time: number) => {
    if (start === undefined) start = time;
    else frames++;
    const elapsed = time - start;
    if (elapsed >= sampleMs) {
      // На экранах с лимитом 30 Гц погрешность в один кадр не должна
      // отключать анимацию. Для смены режима нужны два устойчивых замера.
      const fps = (frames * 1000) / elapsed;
      slowWindows = fps < thresholdFps * 0.85 ? slowWindows + 1 : 0;
      healthyWindows = fps >= thresholdFps - 1 ? healthyWindows + 1 : 0;
      if (slowWindows === 2 || healthyWindows === 2) {
        usePowerSavingStore.getState().updateSignals({ lowFps: slowWindows === 2 });
      }
      start = time;
      frames = 0;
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
