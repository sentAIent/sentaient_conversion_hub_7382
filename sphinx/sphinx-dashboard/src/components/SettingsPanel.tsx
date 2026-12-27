import React, { useEffect, useState } from 'react';
import {
  UserSettings,
  LocationState,
  SavedLocation,
  CursorShape,
  isHomeLocationConfigured,
  normalizeHomeLocations,
  upsertHomeLocationPreset,
  activateHomeLocationPreset,
  removeHomeLocationPreset,
} from '../lib/useSettings';
import { CURSOR_SHAPES } from './CustomCursor';
import { AccountDeletionModal } from './AccountDeletionModal';
import { exportUserData } from '../lib/userDataExport';
import { alertDispatchEngine, AlertCategory, AlertPreferences, ChannelDeliveryReceipt, resolveAlertAnchor, isDefaultUnsetHomeLocation } from '../lib/alerts/alertDispatchEngine';
import { FITZPATRICK_PROFILES } from '../lib/solar/sunExposureEngine';
import { GeocodingSearch, GeocodingResult } from './GeocodingSearch';
import { resolveUserLocation } from '../lib/geo/resolveUserLocation';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  updateSettings: (s: Partial<UserSettings>) => void;
  currentViewState: LocationState;
  onJumpTo: (loc: LocationState) => void;
  onHomeLocationChanged?: (loc: LocationState, label?: string) => void;
  onOpenAdminReputation?: () => void;
  onOpenAlertCenter?: (tab?: 'feed' | 'channels' | 'rules' | 'server') => void;
  onOpenSetupGuide?: (step?: 'home' | 'solar' | 'contacts' | 'rules' | 'cloud' | 'playbook') => void;
}

const QUICK_ALERT_CATEGORIES: Array<{ category: AlertCategory; label: string }> = [
  { category: 'optimal_sun_window', label: '☀️ Optimal Sun Window' },
  { category: 'aircraft_proximity', label: '✈️ Planes In Range' },
  { category: 'drone_proximity', label: '🚁 Drones In Range' },
  { category: 'wildfire_vector', label: '🔥 Wildfires' },
  { category: 'earthquake_seismic', label: '🌋 Earthquakes' },
  { category: 'natural_disaster', label: '🌪️ Disasters' },
  { category: 'lightning_strike', label: '⚡ Lightning' },
  { category: 'severe_weather', label: '🌩️ Severe Weather' },
  { category: 'crime_hotspot', label: '🚨 Crime Clusters' },
  { category: 'road_closure', label: '🚧 Road Closures' },
];

export default function SettingsPanel({ isOpen, onClose, settings, updateSettings, currentViewState, onJumpTo, onHomeLocationChanged, onOpenAlertCenter, onOpenSetupGuide }: SettingsPanelProps) {
  const [newLocName, setNewLocName] = useState('');
  const [isDeletionOpen, setIsDeletionOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(() => alertDispatchEngine.getPreferences());

  // Alternate Home Locations manager state
  const [isAddAltOpen, setIsAddAltOpen] = useState(false);
  const [altName, setAltName] = useState('');
  const [altLat, setAltLat] = useState('');
  const [altLon, setAltLon] = useState('');
  const [altSwitchImmediately, setAltSwitchImmediately] = useState(true);
  const [altDetectBusy, setAltDetectBusy] = useState(false);
  const [altStatus, setAltStatus] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [editingHomeId, setEditingHomeId] = useState<string | null>(null);
  const [editingHomeName, setEditingHomeName] = useState('');
  const [testAlertBusy, setTestAlertBusy] = useState(false);
  const [testAlertStatus, setTestAlertStatus] = useState<{
    kind: 'ok' | 'err';
    msg: string;
    receipts?: ChannelDeliveryReceipt[];
  } | null>(null);

  useEffect(() => {
    setAlertPrefs(alertDispatchEngine.getPreferences());
    return alertDispatchEngine.subscribePreferences((next) => setAlertPrefs({ ...next }));
  }, []);

  if (!isOpen) return null;

  const homeConfigured = isHomeLocationConfigured(settings);
  const normalizedHomes = normalizeHomeLocations(settings);

  const setHomeToCurrent = () => {
    if (isDefaultUnsetHomeLocation(currentViewState)) {
      setAltStatus({
        kind: 'err',
        msg: 'Pan the map to your actual location first (or search below) instead of saving the US-center placeholder.',
      });
      return;
    }
    const updates = upsertHomeLocationPreset(
      settings,
      {
        id: normalizedHomes.active_home_location_id || undefined,
        name: settings.home_location_name || 'Primary Home',
        lat: currentViewState.lat,
        lon: currentViewState.lon,
        zoom: currentViewState.zoom,
      },
      true
    );
    updateSettings(updates);
    onHomeLocationChanged?.(currentViewState, settings.home_location_name || 'Primary Home');
    setAltStatus({ kind: 'ok', msg: 'Updated active Home Location to current map view ✓' });
  };

  const handleActivateHome = (id: string) => {
    const res = activateHomeLocationPreset(settings, id);
    if (!res) return;
    updateSettings(res.updates);
    onHomeLocationChanged?.(
      { lat: res.preset.lat, lon: res.preset.lon, zoom: res.preset.zoom },
      res.preset.name
    );
    setAltStatus({ kind: 'ok', msg: `Switched active Home to "${res.preset.name}" ✓` });
  };

  const handleRenameHomeSave = (id: string) => {
    const target = normalizedHomes.home_locations.find((h) => h.id === id);
    const trimmed = editingHomeName.trim();
    setEditingHomeId(null);
    if (!target || !trimmed || trimmed === target.name) return;
    const isActive = normalizedHomes.active_home_location_id === id;
    const updates = upsertHomeLocationPreset(
      settings,
      { id: target.id, name: trimmed, lat: target.lat, lon: target.lon, zoom: target.zoom },
      isActive
    );
    updateSettings(updates);
  };

  const handleRemoveHome = (id: string) => {
    const res = removeHomeLocationPreset(settings, id);
    updateSettings(res.updates);
    if (res.nextActive && normalizedHomes.active_home_location_id === id) {
      onHomeLocationChanged?.(
        { lat: res.nextActive.lat, lon: res.nextActive.lon, zoom: res.nextActive.zoom },
        res.nextActive.name
      );
    }
    setAltStatus({ kind: 'ok', msg: 'Removed Home Location entry.' });
  };

  const handleDetectAltLocation = async () => {
    setAltDetectBusy(true);
    setAltStatus(null);
    try {
      const res = await resolveUserLocation();
      setAltLat(res.lat.toFixed(5));
      setAltLon(res.lon.toFixed(5));
      if (!altName.trim()) {
        setAltName(res.label || 'Detected Home');
      }
      setAltStatus({
        kind: 'ok',
        msg: `Detected ${res.label} (${res.lat.toFixed(4)}, ${res.lon.toFixed(4)}). Click Save Home Location to store.`,
      });
    } catch (err: any) {
      setAltStatus({
        kind: 'err',
        msg: err?.message || 'Unable to detect location automatically. Search a city or enter coordinates below.',
      });
    } finally {
      setAltDetectBusy(false);
    }
  };

  const handleAltSearchSelected = (loc: GeocodingResult) => {
    const label = [loc.name, loc.state && loc.state !== loc.name ? loc.state : null]
      .filter(Boolean)
      .join(', ');
    if (!altName.trim()) {
      setAltName(label || loc.name || 'Alternate Home');
    }
    setAltLat(loc.lat.toFixed(5));
    setAltLon(loc.lon.toFixed(5));
    setAltStatus({
      kind: 'ok',
      msg: `Selected ${label || loc.name} — review label and click Save Home Location.`,
    });
  };

  const handleSaveAltHome = (e: React.FormEvent) => {
    e.preventDefault();
    setAltStatus(null);
    const latNum = Number(altLat.trim());
    const lonNum = Number(altLon.trim());
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      setAltStatus({ kind: 'err', msg: 'Latitude must be between -90 and 90.' });
      return;
    }
    if (!Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
      setAltStatus({ kind: 'err', msg: 'Longitude must be between -180 and 180.' });
      return;
    }
    if (isDefaultUnsetHomeLocation({ lat: latNum, lon: lonNum })) {
      setAltStatus({ kind: 'err', msg: 'Cannot save the US-center Kansas placeholder as a Home Location.' });
      return;
    }
    const label = altName.trim() || `Home ${normalizedHomes.home_locations.length + 1}`;
    const updates = upsertHomeLocationPreset(
      settings,
      { name: label, lat: latNum, lon: lonNum, zoom: 11.5 },
      altSwitchImmediately
    );
    updateSettings(updates);
    if (altSwitchImmediately) {
      onHomeLocationChanged?.({ lat: latNum, lon: lonNum, zoom: 11.5 }, label);
    }
    setAltName('');
    setAltLat('');
    setAltLon('');
    setIsAddAltOpen(false);
    setAltStatus({
      kind: 'ok',
      msg: altSwitchImmediately
        ? `Saved & switched active Home to "${label}" ✓`
        : `Saved alternate Home "${label}" ✓`,
    });
  };

  const promoteSavedTargetToHome = (loc: SavedLocation) => {
    const updates = upsertHomeLocationPreset(
      settings,
      { name: loc.name, lat: loc.lat, lon: loc.lon, zoom: loc.zoom || 11.5 },
      true
    );
    updateSettings(updates);
    onHomeLocationChanged?.({ lat: loc.lat, lon: loc.lon, zoom: loc.zoom || 11.5 }, loc.name);
    setAltStatus({ kind: 'ok', msg: `Added & switched active Home to "${loc.name}" ✓` });
  };

  const saveCurrentLocation = () => {
    if (!newLocName) return;
    const newLoc: SavedLocation = {
      id: Date.now().toString(),
      name: newLocName,
      ...currentViewState
    };
    updateSettings({ saved_locations: [...settings.saved_locations, newLoc] });
    setNewLocName('');
  };

  const removeLocation = (id: string) => {
    updateSettings({ saved_locations: settings.saved_locations.filter(l => l.id !== id) });
  };

  return (
    <div data-testid="settings-panel" className="fixed top-0 right-0 h-full max-h-screen w-full sm:w-96 max-w-[100vw] bg-[#040914]/95 border-l border-cyan-500/35 p-6 z-[60] text-white font-mono shadow-[-10px_0_35px_rgba(8,145,178,0.25)] backdrop-blur-2xl overflow-y-auto">
      <div className="flex justify-between items-center mb-6 border-b border-cyan-900/50 pb-2">
        <h2 className="text-xl font-bold text-cyan-400 tracking-widest">SYSTEM SETTINGS</h2>
        <button type="button" onClick={onClose} className="text-gray-400 hover:text-white transition-colors">✕</button>
      </div>

      {/* Interactive Setup & Operator Guide */}
      {onOpenSetupGuide && (
        <div className="mb-6 p-3.5 rounded-xl bg-gradient-to-r from-cyan-950/60 to-amber-950/35 border border-cyan-500/45 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white uppercase tracking-wider">📘 Setup &amp; Operator Guide</span>
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold border ${isHomeLocationConfigured(settings) ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : 'bg-amber-950 border-amber-500 text-amber-200'}`}>
              {isHomeLocationConfigured(settings) ? 'HOME SET' : 'SETUP NEEDED'}
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug">
            Guided setup for Home Location, Sun Window, SMS/Email/Push contacts, and ongoing mission tips.
          </p>
          <button
            type="button"
            onClick={() => onOpenSetupGuide(isHomeLocationConfigured(settings) ? 'playbook' : 'home')}
            className="w-full py-1.5 px-3 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs cursor-pointer transition-colors"
          >
            {isHomeLocationConfigured(settings) ? 'Open Operator Guide & Calibration' : 'Start Guided Home & Alert Setup'}
          </button>
        </div>
      )}

      {/* Home Locations (Primary & Alternates) */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Home Locations</h3>
          <div className="flex items-center gap-1.5">
            {!homeConfigured && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 border border-amber-500/70 text-amber-300 font-bold">UNSET</span>
            )}
            <button
              type="button"
              data-testid="btn-toggle-add-alt-home"
              onClick={() => {
                setIsAddAltOpen(!isAddAltOpen);
                setAltStatus(null);
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-600/60 text-cyan-300 font-bold transition-colors"
            >
              {isAddAltOpen ? 'Close' : '+ Add Home'}
            </button>
          </div>
        </div>

        {/* Active Home Card */}
        <div className="bg-black/50 border border-gray-800 p-3 rounded mb-2.5 text-xs text-gray-300 space-y-1">
          {!homeConfigured ? (
            <div className="text-amber-300 text-[11px]">
              Not set yet — use Guided Setup above or click <span className="font-bold text-cyan-300">+ Add Home</span> below.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-cyan-300 font-bold truncate">
                  {settings.home_location_name || 'Primary Home'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 font-bold">
                    ACTIVE
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpTo(settings.home_location)}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-700/50 text-cyan-300 font-bold"
                  >
                    Jump
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-gray-400">
                {settings.home_location.lat.toFixed(4)}, {settings.home_location.lon.toFixed(4)} • Zoom {settings.home_location.zoom.toFixed(1)}
              </div>
            </>
          )}
        </div>

        {/* Saved Home Switcher List */}
        {normalizedHomes.home_locations.length > 0 && (
          <div className="space-y-1.5 mb-2.5" data-testid="home-locations-list">
            {normalizedHomes.home_locations.map((h) => {
              const isActive = normalizedHomes.active_home_location_id === h.id;
              const isEditing = editingHomeId === h.id;
              return (
                <div
                  key={h.id}
                  className={`p-2 rounded border text-xs transition-colors ${
                    isActive
                      ? 'bg-emerald-950/25 border-emerald-600/60'
                      : 'bg-black/45 border-gray-800 hover:border-cyan-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {isEditing ? (
                      <div className="flex items-center gap-1 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingHomeName}
                          onChange={(e) => setEditingHomeName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRenameHomeSave(h.id);
                            if (e.key === 'Escape') setEditingHomeId(null);
                          }}
                          autoFocus
                          className="flex-1 min-w-0 bg-slate-950 border border-cyan-600 rounded px-2 py-0.5 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameHomeSave(h.id)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-700 text-white font-bold"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-gray-100 truncate flex items-center gap-1.5">
                          <span>{h.name}</span>
                        </div>
                        <div className="text-[10px] text-gray-500">
                          {h.lat.toFixed(4)}, {h.lon.toFixed(4)}
                        </div>
                      </div>
                    )}

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        {isActive ? (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/50 font-bold">
                            IN USE
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`btn-switch-home-${h.id}`}
                            onClick={() => handleActivateHome(h.id)}
                            className="text-[10px] px-2 py-0.5 rounded bg-cyan-600 hover:bg-cyan-500 text-black font-bold transition-colors"
                          >
                            Switch
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onJumpTo({ lat: h.lat, lon: h.lon, zoom: h.zoom })}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-black/60 border border-gray-700 text-gray-300 hover:text-white"
                          title="Preview on map without switching active Home"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHomeId(h.id);
                            setEditingHomeName(h.name);
                          }}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-black/60 border border-gray-700 text-gray-300 hover:text-cyan-300"
                          title="Rename Home Location"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveHome(h.id)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-black/60 border border-gray-800 text-red-400 hover:text-red-300"
                          title="Delete Home Location"
                        >
                          Del
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {altStatus && (
          <div
            className={`mb-2.5 p-2 rounded border text-[11px] ${
              altStatus.kind === 'ok'
                ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                : 'bg-amber-950/60 border-amber-500/60 text-amber-200'
            }`}
          >
            {altStatus.msg}
          </div>
        )}

        {/* Expandable Add Alternate Home Panel */}
        {isAddAltOpen && (
          <form
            onSubmit={handleSaveAltHome}
            className="mb-2.5 p-3 rounded-lg bg-slate-950/90 border border-cyan-700/50 space-y-2.5 text-xs"
          >
            <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
              Add Alternate Home Base
            </div>

            <div className="w-full min-w-0">
              <div className="text-[10px] text-gray-400 mb-1">Search City, Postal/ZIP, or Address</div>
              <GeocodingSearch
                placeholder="Search city, postal/ZIP, or address..."
                biasLat={settings.home_location_configured ? settings.home_location?.lat : undefined}
                biasLon={settings.home_location_configured ? settings.home_location?.lon : undefined}
                onLocationSelected={handleAltSearchSelected}
              />
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={handleDetectAltLocation}
                disabled={altDetectBusy}
                className="flex-1 py-1.5 px-2 rounded bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-700/60 text-cyan-200 text-[10px] font-bold disabled:opacity-50"
              >
                {altDetectBusy ? 'Detecting...' : 'Detect GPS / Net'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isDefaultUnsetHomeLocation(currentViewState)) {
                    setAltStatus({
                      kind: 'err',
                      msg: 'Pan map away from the US-center placeholder first.',
                    });
                    return;
                  }
                  setAltLat(currentViewState.lat.toFixed(5));
                  setAltLon(currentViewState.lon.toFixed(5));
                  setAltStatus({
                    kind: 'ok',
                    msg: 'Filled from current map center. Enter a name and Save.',
                  });
                }}
                className="flex-1 py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-gray-700 text-gray-200 text-[10px] font-bold"
              >
                Use Map Center
              </button>
            </div>

            <div>
              <label className="text-[10px] text-gray-400 block mb-1">Location Label</label>
              <input
                type="text"
                data-testid="input-alt-home-name"
                placeholder="e.g. Cabin, Office, Bug-Out Site"
                value={altName}
                onChange={(e) => setAltName(e.target.value)}
                className="w-full bg-black/60 border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-gray-400 block mb-1">Latitude</label>
                <input
                  type="text"
                  data-testid="input-alt-home-lat"
                  placeholder="39.5296"
                  value={altLat}
                  onChange={(e) => setAltLat(e.target.value)}
                  className="w-full bg-black/60 border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="text-[10px] text-gray-400 block mb-1">Longitude</label>
                <input
                  type="text"
                  data-testid="input-alt-home-lon"
                  placeholder="-119.8138"
                  value={altLon}
                  onChange={(e) => setAltLon(e.target.value)}
                  className="w-full bg-black/60 border border-gray-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={altSwitchImmediately}
                onChange={(e) => setAltSwitchImmediately(e.target.checked)}
                className="accent-cyan-500"
              />
              <span>Switch active Home here immediately</span>
            </label>

            <button
              type="submit"
              data-testid="btn-save-alt-home"
              className="w-full py-1.5 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors"
            >
              Save Home Location
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={setHomeToCurrent}
          className="w-full bg-cyan-900/30 border border-cyan-700/50 hover:bg-cyan-800/50 text-cyan-400 py-2 rounded text-xs font-bold transition-colors"
        >
          {homeConfigured ? 'Update Active Home to Current View' : 'Set Home to Current View'}
        </button>
      </div>

      {/* Display Settings */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">Display Settings</h3>
        <label className="flex items-center justify-between cursor-pointer group">
          <span className="text-sm text-gray-300 group-hover:text-cyan-400 transition-colors uppercase tracking-wide">
            Enable Clustering
          </span>
          <div className="relative">
            <input 
              type="checkbox" 
              className="sr-only" 
              checked={settings.clustering_enabled}
              onChange={(e) => updateSettings({ clustering_enabled: e.target.checked })}
            />
            <div className={`block w-10 h-6 rounded-full transition-colors ${settings.clustering_enabled ? 'bg-cyan-600' : 'bg-gray-800'}`}></div>
            <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${settings.clustering_enabled ? 'transform translate-x-4' : ''}`}></div>
          </div>
        </label>
      </div>

      {/* Custom Cursor Settings */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Custom Cursor</h3>
          <button
            type="button"
            onClick={() => updateSettings({
              cursor: { shape: 'sun', color: '#00e5ff', secondaryColor: '#fb7185', opacity: 1.0 }
            })}
            className="text-[11px] text-cyan-400 hover:text-cyan-300 font-mono transition-colors"
          >
            RESET
          </button>
        </div>

        {/* Cursor Shape Grid */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {Object.entries(CURSOR_SHAPES).map(([key, item]) => {
            const isSelected = (settings.cursor?.shape || 'sun') === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => updateSettings({
                  cursor: {
                    ...(settings.cursor || { color: '#00e5ff', opacity: 1.0 }),
                    shape: key as CursorShape
                  }
                })}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-all ${
                  isSelected
                    ? 'bg-cyan-950/60 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.4)] text-cyan-300'
                    : 'bg-black/40 border-gray-800 hover:border-gray-600 text-gray-400 hover:text-gray-200'
                }`}
              >
                <span className="text-xl mb-1 flex items-center justify-center h-7">
                  {key === 'mindwave' ? (
                    <img
                      src="/sphinx/mindwave-cursor.png"
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/mindwave-cursor.png'; }}
                      alt="MindWave"
                      className="w-6 h-6 object-contain"
                    />
                  ) : key === 'sun2' ? (
                    <img
                      src={`data:image/svg+xml;utf8,${encodeURIComponent(CURSOR_SHAPES.sun2.create(settings.cursor?.color || '#00e5ff') || '')}`}
                      alt="Tribal Sun"
                      className="w-6 h-6 object-contain"
                    />
                  ) : (
                    item.icon
                  )}
                </span>
                <span className="text-[10px] font-semibold tracking-wide truncate w-full text-center">
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Color & Presets */}
        <div className="bg-black/50 border border-gray-800 p-3 rounded mb-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-300 uppercase tracking-wider">Cursor Color</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={settings.cursor?.color || '#00e5ff'}
                onChange={(e) => updateSettings({
                  cursor: {
                    ...(settings.cursor || { shape: 'sun', opacity: 1.0 }),
                    color: e.target.value
                  }
                })}
                className="w-7 h-7 rounded border border-gray-700 bg-transparent cursor-pointer p-0"
              />
              <span className="text-xs text-cyan-400 font-mono">
                {settings.cursor?.color || '#00e5ff'}
              </span>
            </div>
          </div>

          {/* Quick Swatches */}
          <div className="flex items-center gap-2 pt-1 border-t border-gray-900">
            {['#00e5ff', '#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#a855f7', '#ffffff'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => updateSettings({
                  cursor: {
                    ...(settings.cursor || { shape: 'sun', opacity: 1.0 }),
                    color: hex
                  }
                })}
                style={{ backgroundColor: hex }}
                className={`w-5 h-5 rounded-full border transition-transform hover:scale-125 ${
                  settings.cursor?.color === hex ? 'ring-2 ring-white scale-110' : 'border-gray-700'
                }`}
                title={hex}
              />
            ))}
          </div>

          {/* Opacity Slider */}
          <div className="pt-2 border-t border-gray-900">
            <div className="flex justify-between items-center text-xs text-gray-300 mb-1">
              <span>Opacity</span>
              <span className="font-mono text-cyan-400">
                {Math.round((settings.cursor?.opacity ?? 1.0) * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[0.25, 0.5, 0.75, 1.0].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => updateSettings({ cursor: { ...(settings.cursor || { shape: 'sun', color: '#00e5ff' }), opacity: val } })}
                  className={`px-2 py-0.5 text-[10px] font-mono rounded border transition-colors ${
                    Math.abs((settings.cursor?.opacity ?? 1.0) - val) < 0.05
                      ? 'bg-cyan-950 border-cyan-400 text-cyan-300 font-bold'
                      : 'bg-black/40 border-gray-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {Math.round(val * 100)}%
                </button>
              ))}
              <div className="flex items-center gap-1 ml-auto">
                <button
                  type="button"
                  onClick={() => updateSettings({ cursor: { ...(settings.cursor || { shape: 'sun', color: '#00e5ff' }), opacity: Math.max(0.2, Math.round(((settings.cursor?.opacity ?? 1.0) - 0.1) * 10) / 10) } })}
                  className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-gray-900 border border-gray-700 text-gray-300 hover:text-cyan-300"
                >
                  -10%
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ cursor: { ...(settings.cursor || { shape: 'sun', color: '#00e5ff' }), opacity: Math.min(1.0, Math.round(((settings.cursor?.opacity ?? 1.0) + 0.1) * 10) / 10) } })}
                  className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-gray-900 border border-gray-700 text-gray-300 hover:text-cyan-300"
                >
                  +10%
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Layer Toggles */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">OSINT Layers</h3>
        <div className="space-y-2">
          {Object.entries(settings.layers).map(([layerId, isVisible]) => (
            <label key={layerId} className="flex items-center justify-between cursor-pointer group">
              <span className="text-sm text-gray-300 group-hover:text-cyan-400 transition-colors uppercase tracking-wide">
                {layerId.replace('_', ' ')}
              </span>
              <div className="relative">
                <input 
                  type="checkbox" 
                  className="sr-only" 
                  checked={isVisible}
                  onChange={(e) => {
                    const newLayers = { ...settings.layers, [layerId]: e.target.checked };
                    updateSettings({ layers: newLayers });
                  }}
                />
                <div className={`block w-10 h-6 rounded-full transition-colors ${isVisible ? 'bg-cyan-600' : 'bg-gray-800'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${isVisible ? 'transform translate-x-4' : ''}`}></div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Alerts & Optional Recurring Reminders */}
      <div className="mb-8 border-t border-cyan-900/50 pt-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-cyan-400 uppercase tracking-wider">Alerts &amp; Recurring Reminders</h3>
          <button
            type="button"
            onClick={() => alertDispatchEngine.updatePreferences({ enabled: !alertPrefs.enabled })}
            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
              alertPrefs.enabled ? 'bg-emerald-950 border-emerald-500 text-emerald-300' : 'bg-red-950 border-red-500 text-red-300'
            }`}
          >
            {alertPrefs.enabled ? 'ARMED' : 'PAUSED'}
          </button>
        </div>

        {(() => {
          const allRules = Object.values(alertPrefs.rules);
          const armedCount = allRules.filter((r) => r.enabled).length;
          const anchor = resolveAlertAnchor(alertPrefs.referenceMode, settings.home_location, currentViewState);
          const sunSnap = alertDispatchEngine.getSunWindowSnapshot(anchor.lat, anchor.lon);
          const sunRule = alertPrefs.rules.optimal_sun_window;
          const sunDone = alertDispatchEngine.isSunCompletedToday();

          return (
            <>
              <div className="text-[11px] text-gray-400">
                <strong className="text-white">{armedCount} / {allRules.length}</strong> tracked data points armed. Optional recurring reminders re-notify unacknowledged alerts.
              </div>

              {/* Global Recurring Reminders */}
              <div className="bg-black/50 border border-gray-800 p-3 rounded space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-200 font-bold">Global Recurring Reminders</span>
                  <button
                    type="button"
                    onClick={() =>
                      alertDispatchEngine.updatePreferences({
                        reminders: { ...alertPrefs.reminders, globalEnabled: !alertPrefs.reminders.globalEnabled },
                      })
                    }
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      alertPrefs.reminders.globalEnabled
                        ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                        : 'bg-gray-900 border-gray-700 text-gray-400'
                    }`}
                  >
                    {alertPrefs.reminders.globalEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[5, 15, 30, 60, 120].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updatePreferences({
                          reminders: { ...alertPrefs.reminders, defaultIntervalMinutes: mins },
                        })
                      }
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                        alertPrefs.reminders.defaultIntervalMinutes === mins
                          ? 'bg-cyan-950 border-cyan-400 text-cyan-200'
                          : 'bg-black/60 border-gray-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                    </button>
                  ))}
                  <select
                    value={alertPrefs.reminders.defaultMaxRepeats}
                    onChange={(e) =>
                      alertDispatchEngine.updatePreferences({
                        reminders: { ...alertPrefs.reminders, defaultMaxRepeats: Number(e.target.value) },
                      })
                    }
                    className="ml-auto bg-black border border-gray-700 rounded px-1.5 py-0.5 text-[10px] text-gray-200"
                  >
                    <option value={2}>Max 2×</option>
                    <option value={3}>Max 3×</option>
                    <option value={5}>Max 5×</option>
                    <option value={0}>Max ∞</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    alertDispatchEngine.applyReminderSettingsToAll(
                      alertPrefs.reminders.defaultIntervalMinutes,
                      true,
                      alertPrefs.reminders.defaultMaxRepeats,
                      true
                    )
                  }
                  className="w-full py-1.5 rounded bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-700/60 text-cyan-300 text-[11px] font-bold"
                >
                  Enable Recurring Reminders on All Armed Alerts
                </button>
              </div>

              {/* Optimal Sun Time Window Reminders */}
              <div className="bg-amber-950/20 border border-amber-700/50 p-3 rounded space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-300 font-bold">☀️ Optimal Sun Exposure</span>
                  <button
                    type="button"
                    onClick={() => alertDispatchEngine.updateRule('optimal_sun_window', { enabled: !sunRule?.enabled })}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      sunRule?.enabled ? 'bg-amber-500 text-black border-amber-300' : 'bg-gray-900 border-gray-700 text-gray-400'
                    }`}
                  >
                    {sunRule?.enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="text-[10px] text-gray-300">
                  Window: <strong className="text-white">{sunSnap.windowRangeLabel}</strong> (~{sunSnap.recommendedMinutes}m)
                </div>
                <div className="flex items-center gap-1">
                  {FITZPATRICK_PROFILES.map((fp) => (
                    <button
                      key={fp.type}
                      type="button"
                      onClick={() =>
                        alertDispatchEngine.updatePreferences({
                          solar: { ...alertPrefs.solar, skinType: fp.type },
                        })
                      }
                      className={`flex-1 py-0.5 rounded border text-[10px] font-bold ${
                        alertPrefs.solar.skinType === fp.type
                          ? 'bg-amber-500 text-black border-amber-300'
                          : 'bg-black/60 border-gray-800 text-gray-400'
                      }`}
                    >
                      {fp.type}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-1.5 text-[10px]">
                  <span className="text-gray-400">Remind:</span>
                  {[0, 10, 15, 30, 60].map((m) => {
                    const active = m === 0 ? !sunRule?.reminder?.enabled : Boolean(sunRule?.reminder?.enabled && sunRule?.reminder?.intervalMinutes === m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          alertDispatchEngine.updateRuleReminder(
                            'optimal_sun_window',
                            m === 0 ? { enabled: false } : { enabled: true, intervalMinutes: m }
                          )
                        }
                        className={`px-1.5 py-0.5 rounded border font-bold ${
                          active ? 'bg-amber-950 border-amber-400 text-amber-200' : 'bg-black/50 border-gray-800 text-gray-400'
                        }`}
                      >
                        {m === 0 ? 'Off' : `${m}m`}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    sunDone
                      ? alertDispatchEngine.clearSunExposureCompleteToday()
                      : alertDispatchEngine.markSunExposureCompleteToday()
                  }
                  className={`w-full py-1 rounded text-[10px] font-bold border ${
                    sunDone
                      ? 'bg-emerald-950/60 border-emerald-600 text-emerald-300'
                      : 'bg-amber-950/70 hover:bg-amber-900/70 border-amber-600 text-amber-200'
                  }`}
                >
                  {sunDone ? '✓ Sun Completed Today (Click to Reset)' : '✓ Mark Got My Sun Today'}
                </button>
              </div>

              {/* Quick Data-Point Alert Toggles */}
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_ALERT_CATEGORIES.map(({ category, label }) => {
                  const active = Boolean(alertPrefs.rules[category]?.enabled);
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => alertDispatchEngine.updateRule(category, { enabled: !active })}
                      className={`px-2 py-1.5 rounded border text-[10px] text-left font-bold leading-tight whitespace-normal ${
                        active
                          ? 'bg-cyan-950/60 border-cyan-500/70 text-cyan-200'
                          : 'bg-black/40 border-gray-800 text-gray-500 hover:text-gray-300'
                      }`}
                    >
                      {active ? '● ' : '○ '}{label}
                    </button>
                  );
                })}
              </div>

              {onOpenAlertCenter && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-gray-300 bg-black/40 border border-gray-800 rounded px-2.5 py-1.5">
                    <span>
                      Email: <strong className="text-white">{alertPrefs.channels.email.recipients.length}</strong> ({alertPrefs.channels.email.enabled ? 'ON' : 'OFF'}) • SMS: <strong className="text-white">{alertPrefs.channels.sms.recipients.length}</strong> ({alertPrefs.channels.sms.enabled ? 'ON' : 'OFF'})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAlertCenter('channels');
                      }}
                      className="text-cyan-300 hover:text-cyan-200 font-bold underline cursor-pointer"
                    >
                      Edit Contacts
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-gray-300 bg-black/40 border border-gray-800 rounded px-2.5 py-1.5">
                    <span>
                      24/7 Cloud Watch:{' '}
                      <strong className={alertDispatchEngine.getCloudSyncState().backgroundMonitoringEnabled ? 'text-emerald-400' : 'text-amber-300'}>
                        {alertDispatchEngine.getCloudSyncState().backgroundMonitoringEnabled ? 'ARMED (5m)' : 'OFF'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAlertCenter('server');
                      }}
                      className="text-cyan-300 hover:text-cyan-200 font-bold underline cursor-pointer"
                    >
                      Configure 24/7 Watch
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="btn-settings-send-test-alert"
                    disabled={testAlertBusy}
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setTestAlertBusy(true);
                      setTestAlertStatus(null);
                      try {
                        const targetAnchor = resolveAlertAnchor(
                          alertPrefs.referenceMode,
                          settings.home_location,
                          currentViewState,
                          homeConfigured
                        );
                        const rec = await alertDispatchEngine.dispatchAlert(
                          {
                            id: `settings_test_${Date.now()}`,
                            category: 'system_tactical',
                            title: 'SPHINX Settings Test Alert',
                            description: 'Inline channel verification from System Settings.',
                            severity: 'high',
                            distanceMeters: 0,
                            targetCoords: isDefaultUnsetHomeLocation(targetAnchor)
                              ? undefined
                              : { lat: targetAnchor.lat, lng: targetAnchor.lon },
                          },
                          { forceTest: true, bypassCooldown: true }
                        );
                        const receipts = rec?.receipts || [];
                        const delivered = receipts.filter((r) => r.status === 'delivered').length;
                        setTestAlertStatus({
                          kind: 'ok',
                          msg: `Dispatched test alert • ${delivered}/${receipts.length} channel(s) delivered.`,
                          receipts,
                        });
                      } catch (err: any) {
                        setTestAlertStatus({
                          kind: 'err',
                          msg: err?.message || 'Unable to dispatch test alert.',
                        });
                      } finally {
                        setTestAlertBusy(false);
                      }
                    }}
                    className="w-full py-2 px-3 bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-500/60 text-cyan-200 font-bold text-xs rounded transition disabled:opacity-50 cursor-pointer"
                  >
                    {testAlertBusy ? 'SENDING TEST ALERT...' : 'SEND TEST ALERT'}
                  </button>
                  {testAlertStatus && (
                    <div
                      data-testid="settings-test-alert-status"
                      className={`p-2 rounded border text-[10px] space-y-1 ${
                        testAlertStatus.kind === 'ok'
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                          : 'bg-red-950/60 border-red-500/60 text-red-200'
                      }`}
                    >
                      <div className="font-bold">{testAlertStatus.msg}</div>
                      {testAlertStatus.receipts && testAlertStatus.receipts.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {testAlertStatus.receipts.map((r) => {
                            const sym = r.status === 'delivered' ? '✓' : r.status === 'unconfigured' ? '⚠' : r.status === 'failed' ? '✗' : '•';
                            return (
                              <span
                                key={`${r.channel}-${r.status}`}
                                className="px-1.5 py-0.5 rounded bg-black/50 border border-white/10"
                                title={r.message || r.status}
                              >
                                {sym} {r.channel.replace(/_/g, ' ')}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAlertCenter();
                    }}
                    className="w-full py-2 px-3 bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs rounded transition"
                  >
                    OPEN FULL ALERT COMMAND CENTER ({allRules.length} DATA POINTS)
                  </button>
                </div>
              )}
            </>
          );
        })()}
      </div>

      {/* Saved Bookmarks */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider">Alternative Targets</h3>
        
        <div className="flex gap-2 mb-4">
          <input 
            type="text" 
            placeholder="Target Name (e.g. Tahoe)"
            value={newLocName}
            onChange={(e) => setNewLocName(e.target.value)}
            className="flex-1 bg-black/50 border border-gray-700 rounded px-3 text-sm focus:outline-none focus:border-cyan-500"
          />
          <button 
            type="button"
            onClick={saveCurrentLocation}
            className="bg-green-900/30 border border-green-700/50 hover:bg-green-800/50 text-green-400 px-3 py-1 rounded text-sm transition-colors"
          >
            Save
          </button>
        </div>

        <div className="space-y-2">
          {settings.saved_locations.map(loc => (
            <div key={loc.id} className="flex justify-between items-center bg-black/50 border border-gray-800 p-2 rounded group">
              <span className="text-sm text-gray-200 truncate mr-2">{loc.name}</span>
              <div className="flex gap-2 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                <button
                  type="button"
                  onClick={() => promoteSavedTargetToHome(loc)}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-bold"
                  title="Add and switch as an active Home Location"
                >
                  +HOME
                </button>
                <button type="button" onClick={() => onJumpTo(loc)} className="text-xs text-cyan-400 hover:text-cyan-300">JUMP</button>
                <button type="button" onClick={() => removeLocation(loc.id)} className="text-xs text-red-400 hover:text-red-300">DEL</button>
              </div>
            </div>
          ))}
          {settings.saved_locations.length === 0 && (
            <div className="text-xs text-gray-600 italic">No alternative targets saved.</div>
          )}
        </div>
      </div>

      {/* Custom Pins Manager */}
      <div className="mb-8">
        <h3 className="text-sm font-semibold text-gray-400 mb-3 uppercase tracking-wider flex items-center justify-between">
          <span>Custom Map Pins</span>
          <span className="text-xs text-purple-400 font-mono">{(settings.custom_pins || []).length} PINS</span>
        </h3>
        
        <div className="space-y-2">
          {(settings.custom_pins || []).map(pin => (
            <div key={pin.id} className="bg-black/50 border border-gray-800 p-2.5 rounded group hover:border-purple-800 transition-colors">
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: pin.color || '#a855f7' }} />
                  <span className="text-sm text-gray-200 font-bold truncate">{pin.label}</span>
                </div>
                <div className="flex gap-2 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                  <button 
                    type="button"
                    onClick={() => onJumpTo({ lat: pin.lat, lon: pin.lon, zoom: 14 })} 
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-mono"
                  >
                    JUMP
                  </button>
                  <button 
                    type="button"
                    onClick={() => updateSettings({ custom_pins: (settings.custom_pins || []).filter(p => p.id !== pin.id) })} 
                    className="text-xs text-red-400 hover:text-red-300 font-mono"
                  >
                    DEL
                  </button>
                </div>
              </div>
              {pin.description && (
                <div className="text-xs text-gray-400 line-clamp-2 mb-1">{pin.description}</div>
              )}
              <div className="text-[10px] text-gray-500 font-mono">
                {pin.category || 'Tactical'} • Lat: {pin.lat.toFixed(4)}, Lon: {pin.lon.toFixed(4)}
              </div>
            </div>
          ))}
          {(!settings.custom_pins || settings.custom_pins.length === 0) && (
            <div className="text-xs text-gray-600 italic">No custom pins saved. Use &quot;Drop Pin&quot; on map or right-click to place.</div>
          )}
        </div>
      </div>

      {/* GDPR Data Portability & Compliance */}
      <div className="mb-8 border-t border-cyan-900/50 pt-6">
        <h3 className="text-sm font-semibold text-gray-400 mb-2 uppercase tracking-wider">
          Data Portability (GDPR Art. 20)
        </h3>
        <p className="text-xs text-gray-400 mb-3">
          Download a verified copy of all your custom pins, geofences, tactical metadata, and local settings.
        </p>
        <button
          type="button"
          data-testid="btn-export-user-data"
          onClick={async () => {
            setIsExporting(true);
            await exportUserData();
            setIsExporting(false);
          }}
          disabled={isExporting}
          className="w-full py-2 px-3 bg-cyan-950/60 border border-cyan-700/60 hover:bg-cyan-900/60 text-cyan-300 font-bold text-xs rounded transition flex items-center justify-center gap-2"
        >
          {isExporting ? 'PACKAGING DATA...' : 'EXPORT MY DATA (.JSON)'}
        </button>
      </div>

      {/* Danger Zone: Account Deletion */}
      <div className="mb-8 border-t border-red-900/40 pt-6">
        <h3 className="text-sm font-semibold text-red-400 mb-2 uppercase tracking-wider flex items-center gap-1.5">
          <span>⚠️ Danger Zone</span>
        </h3>
        <p className="text-xs text-gray-400 mb-3">
          Apple Guideline 5.1.1(v) & Google Play compliant account destruction. Expunges all profiles, custom pins, and server records.
        </p>
        <button
          type="button"
          data-testid="btn-open-account-deletion"
          onClick={() => setIsDeletionOpen(true)}
          className="w-full py-2 px-3 bg-red-950/40 border border-red-700/60 hover:bg-red-900/60 text-red-400 hover:text-red-300 font-bold text-xs rounded transition"
        >
          DELETE MY ACCOUNT
        </button>
      </div>

      {/* Legal & Compliance Footer */}
      <div className="pt-4 pb-6 border-t border-gray-900 flex items-center justify-between text-[11px] text-gray-500">
        <a href="/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 underline">
          Privacy Policy
        </a>
        <span>•</span>
        <a href="/terms" target="_blank" rel="noopener noreferrer" className="hover:text-cyan-400 underline">
          Terms of Service
        </a>
        <span>•</span>
        <span>v1.0.0 (2026)</span>
      </div>

      <AccountDeletionModal
        isOpen={isDeletionOpen}
        onClose={() => setIsDeletionOpen(false)}
        userEmail="operator@sentaient.com"
      />
    </div>
  );
}
