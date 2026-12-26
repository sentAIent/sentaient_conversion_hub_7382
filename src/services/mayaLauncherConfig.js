const LAUNCHER_OVERRIDES_STORAGE_KEY = 'sentaient_maya_launcher_overrides_v1';

const DEFAULT_LAUNCHER_CONFIG = {
  position: 'bottom-right',
  bottomOffset: 20,
  sideOffset: 16,
  startMinimized: false,
  autoMinimizeSec: 0,
  hideOnMobile: false,
};

function readAllOverrides() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LAUNCHER_OVERRIDES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAllOverrides(map) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LAUNCHER_OVERRIDES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getAppLauncherDefaults(_appId) {
  return { ...DEFAULT_LAUNCHER_CONFIG };
}

export function getAppLauncherOverride(appId) {
  const key = String(appId || 'sentaient').trim() || 'sentaient';
  const all = readAllOverrides();
  const saved = all[key];
  if (!saved || typeof saved !== 'object') return null;
  return { ...DEFAULT_LAUNCHER_CONFIG, ...saved };
}

export function saveAppLauncherOverride(appId, launcher) {
  const key = String(appId || 'sentaient').trim() || 'sentaient';
  const next = {
    ...DEFAULT_LAUNCHER_CONFIG,
    ...(launcher && typeof launcher === 'object' ? launcher : {}),
  };
  const all = readAllOverrides();
  all[key] = next;
  writeAllOverrides(all);
  return next;
}

export function resetAppLauncherOverride(appId) {
  const key = String(appId || 'sentaient').trim() || 'sentaient';
  const all = readAllOverrides();
  if (Object.prototype.hasOwnProperty.call(all, key)) {
    delete all[key];
    writeAllOverrides(all);
  }
  return getAppLauncherDefaults(key);
}
