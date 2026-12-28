'use client';

import React, { useMemo, useState } from 'react';
import {
  BODY_TYPE_PRESETS,
  FACE_SHAPE_PRESETS,
  HAIRSTYLE_OPTIONS,
  LIP_COLOR_PRESETS,
  SKIN_TONE_PRESETS,
  mergeAvatarCustomization,
  type AvatarCustomizationProfile,
} from '@/lib/avatar-customization';
import {
  ACCESSORY_CATEGORIES,
  ACCESSORY_ITEMS,
  BOTTOM_GARMENT_OPTIONS,
  EYE_COLOR_PRESETS,
  HAIR_COLOR_PRESETS,
  TOP_GARMENT_OPTIONS,
  WARDROBE_OUTFIT_CATEGORIES,
  WARDROBE_OUTFITS,
  type WardrobeOutfitCategory,
} from '@/lib/accessories-presets';
import { RotateCcw, Search, Sparkles } from 'lucide-react';

export interface AvatarCharacterStudioProps {
  value?: Partial<AvatarCustomizationProfile>;
  defaultProfile?: Partial<AvatarCustomizationProfile>;
  onChange: (next: AvatarCustomizationProfile) => void;
  compact?: boolean;
}

type StudioTab = 'body_face' | 'outfits' | 'garments_gear' | 'colors_hair';

export function AvatarCharacterStudio({
  value,
  defaultProfile,
  onChange,
  compact = false,
}: AvatarCharacterStudioProps) {
  const [tab, setTab] = useState<StudioTab>('body_face');
  const [outfitCategory, setOutfitCategory] = useState<WardrobeOutfitCategory>('all');
  const [gearCategory, setGearCategory] = useState<string>('all');
  const [gearSearch, setGearSearch] = useState('');

  const profile = useMemo(
    () => mergeAvatarCustomization(defaultProfile, value),
    [defaultProfile, value]
  );

  const patchProfile = (patch: Partial<AvatarCustomizationProfile>) => {
    onChange(mergeAvatarCustomization(profile, patch));
  };

  const filteredOutfits = useMemo(() => {
    if (outfitCategory === 'all') return WARDROBE_OUTFITS;
    return WARDROBE_OUTFITS.filter((o) => o.category === outfitCategory);
  }, [outfitCategory]);

  const filteredGear = useMemo(() => {
    const q = gearSearch.trim().toLowerCase();
    return ACCESSORY_ITEMS.filter((item) => {
      if (gearCategory !== 'all' && item.category !== gearCategory) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [gearCategory, gearSearch]);

  return (
    <div className="space-y-3 text-xs text-slate-200">
      {/* Header + 4-Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { id: 'body_face', label: '🧬 Body & Face' },
              { id: 'outfits', label: `🧥 Outfits (${WARDROBE_OUTFITS.length})` },
              { id: 'garments_gear', label: `🏂 Garments & Gear (${ACCESSORY_ITEMS.length})` },
              { id: 'colors_hair', label: '🎨 Skin, Hair & Colors' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                tab === t.id
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:border-cyan-400/50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onChange(mergeAvatarCustomization(defaultProfile))}
          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-semibold text-amber-300 inline-flex items-center gap-1 cursor-pointer"
          title="Reset proportions, skin, hair, and wardrobe to avatar default"
        >
          <RotateCcw className="w-3 h-3" /> Reset Avatar
        </button>
      </div>

      {/* TAB 1: BODY & FACE SCULPTING */}
      {tab === 'body_face' && (
        <div className="space-y-3">
          <div>
            <div className="text-[10px] font-mono uppercase text-cyan-300 mb-1.5">
              1-Click Body Types
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {BODY_TYPE_PRESETS.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => patchProfile({ ...bp.patch, bodyPresetId: bp.id })}
                  className={`p-1.5 rounded-lg border text-left transition cursor-pointer ${
                    profile.bodyPresetId === bp.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-cyan-400/40'
                  }`}
                >
                  <div className="text-[11px] font-bold truncate">
                    {bp.icon} {bp.label}
                  </div>
                  {!compact && <div className="text-[9px] text-slate-400 truncate">{bp.desc}</div>}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase text-cyan-300 mb-1.5">
              1-Click Face Shapes
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {FACE_SHAPE_PRESETS.map((fp) => (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => patchProfile({ ...fp.patch, facePresetId: fp.id })}
                  className={`p-1.5 rounded-lg border text-left transition cursor-pointer ${
                    profile.facePresetId === fp.id
                      ? 'bg-emerald-500/20 border-emerald-400 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-emerald-400/40'
                  }`}
                >
                  <div className="text-[11px] font-bold truncate">
                    {fp.icon} {fp.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(
              [
                { key: 'height', label: 'Height', min: 0.84, max: 1.16, step: 0.01 },
                { key: 'build', label: 'Overall Build / Mass', min: 0.82, max: 1.28, step: 0.01 },
                { key: 'shoulderWidth', label: 'Shoulder Width', min: 0.84, max: 1.28, step: 0.01 },
                { key: 'chestDepth', label: 'Chest / Bust Depth', min: 0.84, max: 1.26, step: 0.01 },
                { key: 'waistWidth', label: 'Waist Width', min: 0.8, max: 1.26, step: 0.01 },
                { key: 'hipWidth', label: 'Hip Width', min: 0.82, max: 1.28, step: 0.01 },
                { key: 'armThickness', label: 'Arm Tone & Thickness', min: 0.82, max: 1.28, step: 0.01 },
                { key: 'legThickness', label: 'Leg Strength & Size', min: 0.82, max: 1.28, step: 0.01 },
                { key: 'neckLength', label: 'Neck Length', min: 0.88, max: 1.14, step: 0.01 },
                { key: 'headScale', label: 'Head Size', min: 0.84, max: 1.18, step: 0.01 },
                { key: 'faceWidth', label: 'Face Width', min: 0.8, max: 1.22, step: 0.01 },
                { key: 'faceLength', label: 'Face Length', min: 0.84, max: 1.18, step: 0.01 },
                { key: 'jawWidth', label: 'Jawline Width', min: 0.78, max: 1.28, step: 0.01 },
                { key: 'cheekFullness', label: 'Cheek Fullness', min: -0.6, max: 0.85, step: 0.05 },
                { key: 'eyeSize', label: 'Eye Scale', min: 0.82, max: 1.24, step: 0.01 },
                { key: 'noseScale', label: 'Nose Scale', min: 0.82, max: 1.22, step: 0.01 },
                { key: 'lipFullness', label: 'Lip Fullness', min: -0.4, max: 0.8, step: 0.05 },
                { key: 'browIntensity', label: 'Brow Contour', min: -0.6, max: 0.7, step: 0.05 },
              ] as const
            ).map((slider) => {
              const rawVal = Number(profile[slider.key]);
              return (
                <label key={slider.key} className="bg-slate-900/75 p-2 rounded-lg border border-slate-800/80 space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-300 font-semibold">{slider.label}</span>
                    <span className="font-mono text-cyan-300">{rawVal.toFixed(2)}</span>
                  </div>
                  <input
                    aria-label={slider.label}
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={rawVal}
                    onChange={(e) =>
                      patchProfile({
                        [slider.key]: parseFloat(e.target.value),
                      } as Partial<AvatarCustomizationProfile>)
                    }
                    className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: FULL OUTFITS & COSTUMES (ALL SEASONS & SPORTS) */}
      {tab === 'outfits' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1">
            {WARDROBE_OUTFIT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setOutfitCategory(cat.id)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                  outfitCategory === cat.id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400/50'
                }`}
              >
                {cat.icon} {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-72 overflow-y-auto pr-1">
            {filteredOutfits.map((outfit) => {
              const active = profile.outfitId === outfit.id;
              return (
                <button
                  key={outfit.id}
                  type="button"
                  onClick={() =>
                    patchProfile({
                      outfitId: outfit.id,
                      topGarment: outfit.topGarment || 'none',
                      bottomGarment: outfit.bottomGarment || 'none',
                      accessories: [...outfit.accessories],
                      clothingColor: outfit.clothingColor || profile.clothingColor,
                      secondaryColor: outfit.secondaryColor || profile.secondaryColor,
                      accentColor: outfit.accentColor || profile.accentColor,
                      ...(outfit.hairColor ? { hairColor: outfit.hairColor } : {}),
                      ...(outfit.eyeColor ? { eyeColor: outfit.eyeColor } : {}),
                    })
                  }
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-md shadow-cyan-500/15'
                      : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:border-cyan-400/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-sm">{outfit.icon}</span>
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan-200">
                      {outfit.tag}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-white leading-snug">{outfit.name}</div>
                  <div className="text-[9px] text-slate-400 line-clamp-2 mt-0.5">{outfit.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: INDIVIDUAL GARMENTS, BOTTOMS & 95+ GEAR */}
      {tab === 'garments_gear' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-cyan-300 block">
                Tops / Outerwear ({TOP_GARMENT_OPTIONS.length})
              </span>
              <select
                aria-label="Top Outerwear Garment"
                value={profile.topGarment}
                onChange={(e) => patchProfile({ topGarment: e.target.value as any, outfitId: undefined })}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
              >
                {TOP_GARMENT_OPTIONS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.icon} {g.label} ({g.season})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-cyan-300 block">
                Bottoms / Footwear ({BOTTOM_GARMENT_OPTIONS.length})
              </span>
              <select
                aria-label="Bottom Garment Style"
                value={profile.bottomGarment}
                onChange={(e) => patchProfile({ bottomGarment: e.target.value as any, outfitId: undefined })}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
              >
                {BOTTOM_GARMENT_OPTIONS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.icon} {b.label} ({b.season})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase text-cyan-300">
                Gear &amp; Accessories ({profile.accessories.length} equipped)
              </span>
              <div className="flex items-center gap-2">
                {profile.accessories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => patchProfile({ accessories: [] })}
                    className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                  >
                    Clear Gear
                  </button>
                )}
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={gearSearch}
                onChange={(e) => setGearSearch(e.target.value)}
                placeholder="Search snowboard, skateboard, goggles, helmet, guitar, bikini/surf, chef..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              {ACCESSORY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setGearCategory(cat.id)}
                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap border cursor-pointer ${
                    gearCategory === cat.id
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {filteredGear.map((acc) => {
                const isOn = profile.accessories.includes(acc.id);
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      const nextAcc = isOn
                        ? profile.accessories.filter((x) => x !== acc.id)
                        : [...profile.accessories, acc.id];
                      patchProfile({ accessories: nextAcc });
                    }}
                    className={`p-1.5 rounded-lg border text-left flex items-center gap-2 transition cursor-pointer ${
                      isOn
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-cyan-400/40'
                    }`}
                  >
                    <span className="text-base shrink-0">{acc.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold truncate">{acc.label}</div>
                      <div className="text-[9px] text-slate-400 truncate">{acc.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SKIN TONE, HAIRSTYLES, FACIAL HAIR & COLORS */}
      {tab === 'colors_hair' && (
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-cyan-300 mb-1.5">
              <span>Skin Complexion</span>
              {profile.skinTone && (
                <button
                  type="button"
                  onClick={() => onChange({ ...profile, skinTone: undefined })}
                  className="text-amber-300 hover:underline cursor-pointer"
                >
                  Reset Skin
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SKIN_TONE_PRESETS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  title={st.label}
                  onClick={() => patchProfile({ skinTone: st.color })}
                  className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                    profile.skinTone === st.color ? 'border-white scale-110 ring-2 ring-cyan-400' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: st.color }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-cyan-300 block">
                3D Hairstyle ({HAIRSTYLE_OPTIONS.length})
              </span>
              <select
                aria-label="3D Hairstyle"
                value={profile.hairStyle}
                onChange={(e) => patchProfile({ hairStyle: e.target.value as any })}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
              >
                {HAIRSTYLE_OPTIONS.map((hs) => (
                  <option key={hs.id} value={hs.id}>
                    {hs.icon} {hs.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono uppercase text-cyan-300 block">
                Facial Hair Style
              </span>
              <select
                aria-label="Facial Hair Style"
                value={profile.facialHairStyle}
                onChange={(e) => patchProfile({ facialHairStyle: e.target.value as any })}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
              >
                <option value="none">Clean Shaven</option>
                <option value="stubble">Heavy Stubble</option>
                <option value="full_beard">Executive Full Beard</option>
                <option value="rugged_beard">Rugged Trail Beard</option>
                <option value="goatee">Van Dyke Goatee</option>
                <option value="mustache">Handlebar Mustache</option>
                <option value="chinstrap">Sharp Chinstrap</option>
              </select>
            </label>
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase text-cyan-300 mb-1">Hair Color</div>
            <div className="flex flex-wrap gap-1.5">
              {HAIR_COLOR_PRESETS.map((hc) => (
                <button
                  key={hc.label}
                  type="button"
                  title={hc.label}
                  onClick={() => patchProfile({ hairColor: hc.color })}
                  className={`w-5 h-5 rounded-full border cursor-pointer ${
                    profile.hairColor === hc.color ? 'border-white ring-2 ring-cyan-400 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: hc.color }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase text-cyan-300 mb-1">Eye Color &amp; Lip Tint</div>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {EYE_COLOR_PRESETS.map((ec) => (
                <button
                  key={ec.label}
                  type="button"
                  title={ec.label}
                  onClick={() => patchProfile({ eyeColor: ec.color })}
                  className={`w-5 h-5 rounded-full border cursor-pointer ${
                    profile.eyeColor === ec.color ? 'border-white ring-2 ring-cyan-400 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: ec.color }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              {LIP_COLOR_PRESETS.map((lc) => (
                <button
                  key={lc.id}
                  type="button"
                  onClick={() => onChange({ ...profile, lipColor: lc.color })}
                  className={`px-2 py-0.5 rounded-full text-[9px] font-semibold border cursor-pointer ${
                    profile.lipColor === lc.color
                      ? 'bg-pink-500/25 border-pink-400 text-white'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {lc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { key: 'clothingColor', label: 'Primary Color', fallback: '#0ea5e9' },
              { key: 'secondaryColor', label: 'Secondary', fallback: '#f8fafc' },
              { key: 'accentColor', label: 'Gear / Accent', fallback: '#06b6d4' },
            ].map((c) => (
              <label
                key={c.key}
                className="flex flex-col items-center gap-1 p-1.5 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer"
              >
                <input
                  aria-label={c.label}
                  type="color"
                  value={(profile as any)[c.key] || c.fallback}
                  onChange={(e) => patchProfile({ [c.key]: e.target.value } as Partial<AvatarCustomizationProfile>)}
                  className="w-8 h-8 rounded-full cursor-pointer border border-white/20 bg-transparent p-0"
                />
                <span className="text-[9px] font-semibold text-white">{c.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-1.5 text-[9px] text-cyan-300/75 font-mono">
        <Sparkles className="w-3 h-3 shrink-0" />
        <span>Live 3D proportions, skin, hair, outerwear, sports &amp; seasonal gear apply across all avatars.</span>
      </div>
    </div>
  );
}
