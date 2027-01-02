import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

export function MountainOpsDrawer({
  isOpen,
  onClose,
  onOpenCompanion,
  onToggleZones,
  onToggleBlackMarket,
  onToggleGameMode,
  gameMode,
  onToggleBuilder,
  showBuilder,
  onToggleCareer,
  showCareer,
  onToggleBinaural,
  binauralActive,
  onCycleBoard,
  onToggleReplay,
  isReplayActive,
  onToggleEscort,
  escortMode,
  onToggleSky,
  skyMode,
  onToggleAvalanche,
  avalancheActive,
  speedwingDeployed,
  onToggleSpeedwing,
  onNextEra,
  isTorchActive,
  onToggleTorch,
  isBeaconSearching,
  onToggleBeacon,
  isAirbagInflated,
  onInflateAirbag,
  isSplitboardTouring,
  onToggleSplitboard,
  isTramBoarded,
  onToggleTram,
  showReelStudio,
  onToggleReels,
  showWorkshop,
  onToggleWorkshop,
  onOpenSettings,
  showBankedSlalom,
  onToggleSlalom,
  showHeliDrop,
  onToggleHeliDrop,
  showFWT,
  onToggleFWT,
  showDogAcademy,
  onToggleDogAcademy,
  showLodge,
  onToggleLodge,
  showXGames,
  onToggleXGames,
  showRopeModal,
  onToggleRope,
  showGuide,
  onToggleGuide,
  showMedevac,
  onToggleMedevac,
  showDrone,
  onToggleDrone,
  showSkiPlane,
  onToggleSkiPlane,
  showCogwheel,
  onToggleCogwheel,
  showSkiPort,
  onToggleSkiPort,
  showSnowPit,
  onToggleSnowPit,
  isSkijoring,
  onToggleSkijoring,
  showSculptor,
  onToggleSculptor,
  winterfestActive,
  onToggleWinterfest,
  showProCloset,
  onToggleProCloset,
  showTraverse,
  onToggleTraverse,
  showGeocache,
  onToggleGeocache,
  onTriggerAction,
}) {
  const [activeCategory, setActiveCategory] = useState('ALL');

  if (!isOpen) return null;

  const categories = [
    { id: 'ALL', label: 'ALL OPS' },
    { id: 'VEHICLES', label: '🚁 TRANSIT' },
    { id: 'BACKCOUNTRY', label: '🎿 BACKCOUNTRY' },
    { id: 'COMPETITION', label: '🏆 CONTESTS' },
    { id: 'FACILITIES', label: '🏔️ LODGES & LABS' },
  ];

  const actions = [
    // TRANSIT & VEHICLES
    { id: 'heli_pilot', cat: 'VEHICLES', label: 'PILOT HELI', icon: '🚁', hotkey: 'H', desc: 'Eurocopter B3 cockpit control', action: () => onTriggerAction('pilotHeli') },
    { id: 'heli_drop', cat: 'VEHICLES', label: 'HELI-DROP', icon: '🚁', active: showHeliDrop, desc: 'Peak ridge hover drops', action: onToggleHeliDrop },
    { id: 'heli_lz', cat: 'VEHICLES', label: 'HELI LZ', icon: '🚁', hotkey: 'H', desc: 'Call helicopter extraction', action: () => onTriggerAction('heliLZ') },
    { id: 'tram', cat: 'VEHICLES', label: 'CABLE TRAM', icon: '🚡', hotkey: 'T', active: isTramBoarded, desc: 'Aerial tramway cabin & roof ride', action: onToggleTram },
    { id: 'cog_transit', cat: 'VEHICLES', label: 'COG TRAIN', icon: '🚂', desc: 'Gornergrat Glacier Express transit', action: () => onTriggerAction('cogTransit') },
    { id: 'cogwheel', cat: 'VEHICLES', label: 'COG RAILWAY', icon: '🚂', active: showCogwheel, desc: 'Alpine rack railway system', action: onToggleCogwheel },
    { id: 'ski_plane', cat: 'VEHICLES', label: 'SKI-PLANE', icon: '🛩️', active: showSkiPlane, desc: 'Twin Otter glacier runway', action: onToggleSkiPlane },
    { id: 'ski_port', cat: 'VEHICLES', label: 'SKI-PORT', icon: '🌐', active: showSkiPort, desc: 'Global expedition terminal', action: onToggleSkiPort },
    { id: 'chase_drone', cat: 'VEHICLES', label: 'CHASE DRONE', icon: '🛸', hotkey: 'D', desc: 'Autonomous 4K action director', action: () => onTriggerAction('chaseDrone') },
    { id: 'cinema_drone', cat: 'VEHICLES', label: 'CINEMA DRONE', icon: '🚁', active: showDrone, desc: 'Director camera tracking modes', action: onToggleDrone },
    { id: 'shred_train', cat: 'VEHICLES', label: 'SHRED TRAIN', icon: '🚂', hotkey: 'P', desc: 'Synchronized freeride train draft', action: () => onTriggerAction('shredTrain') },
    { id: 'zipline', cat: 'VEHICLES', label: 'ZIPLINE', icon: '🚡', hotkey: 'Y', desc: 'High-speed cable traverse', action: () => onTriggerAction('zipline') },

    // BACKCOUNTRY OPS
    { id: 'splitboard', cat: 'BACKCOUNTRY', label: 'SPLITBOARD', icon: '🎿', hotkey: 'O/T', active: isSplitboardTouring, desc: 'Uphill skinning touring mode', action: onToggleSplitboard },
    { id: 'airbag', cat: 'BACKCOUNTRY', label: 'AVALANCHE AIRBAG', icon: '🎈', hotkey: 'U', active: isAirbagInflated, desc: 'BCA Float avalanche airbag trigger', action: onInflateAirbag },
    { id: 'beacon', cat: 'BACKCOUNTRY', label: 'SEARCH BEACON', icon: '🚨', hotkey: 'X', active: isBeaconSearching, desc: 'Digital avalanche transceiver scan', action: onToggleBeacon },
    { id: 'avalanche_trigger', cat: 'BACKCOUNTRY', label: 'SLAB AVALANCHE', icon: '❄️', hotkey: 'V', active: avalancheActive, desc: 'Trigger or outrun slab avalanche', action: onToggleAvalanche },
    { id: 'avalauncher', cat: 'BACKCOUNTRY', label: 'AVALAUNCHER', icon: '🎯', desc: 'Nitrogen cannon cornice mitigation', action: () => onTriggerAction('avalauncher') },
    { id: 'bivouac', cat: 'BACKCOUNTRY', label: 'CLIFF BIVOUAC', icon: '⛺', hotkey: 'B', desc: 'Portaledge big-wall camp', action: () => onTriggerAction('bivouac') },
    { id: 'rope_rescue', cat: 'BACKCOUNTRY', label: 'ROPE RESCUE', icon: '🧗', active: showRopeModal, desc: '3:1 Z-pulley crevasse rigging', action: onToggleRope },
    { id: 'rappel', cat: 'BACKCOUNTRY', label: 'RAPPEL', icon: '🧗', hotkey: 'R', desc: 'High-angle technical descent', action: () => onTriggerAction('rappel') },
    { id: 'via_ferrata', cat: 'BACKCOUNTRY', label: 'VIA FERRATA', icon: '🧗', hotkey: 'E', desc: 'Iron cable cliff route traverse', action: () => onTriggerAction('viaFerrata') },
    { id: 'rescue_sled', cat: 'BACKCOUNTRY', label: 'RESCUE SLED', icon: '🛷', hotkey: 'J', desc: 'Ski patrol toboggan evacuation', action: () => onTriggerAction('rescueSled') },
    { id: 'sar_911', cat: 'BACKCOUNTRY', label: 'SAR 911', icon: '🚨', hotkey: 'R', desc: 'Emergency alpine search & rescue', action: () => onTriggerAction('sar911') },
    { id: 'medevac', cat: 'BACKCOUNTRY', label: 'MEDEVAC WINCH', icon: '🚑', active: showMedevac, desc: 'Helicopter hoist air ambulance', action: onToggleMedevac },
    { id: 'amga_guide', cat: 'BACKCOUNTRY', label: 'AMGA GUIDE', icon: '💵', active: showGuide, desc: 'AIARE Level 2 guided clients', action: onToggleGuide },
    { id: 'k9_academy', cat: 'BACKCOUNTRY', label: 'K-9 RESCUE DOG', icon: '🐕‍🦺', active: showDogAcademy, desc: 'Avalanche search dog companion', action: onToggleDogAcademy },
    { id: 'skijoring', cat: 'BACKCOUNTRY', label: 'SKIJORING', icon: '🐕', active: isSkijoring, desc: 'Harnessed sled dog mountain tow', action: onToggleSkijoring },
    { id: 'speedwing', cat: 'BACKCOUNTRY', label: 'SPEEDWING', icon: '🪂', hotkey: 'K/F', active: speedwingDeployed, desc: 'Speedriding paraglider canopy', action: onToggleSpeedwing },
    { id: 'foil_kite', cat: 'BACKCOUNTRY', label: 'FOIL KITE', icon: '🪁', hotkey: 'K', desc: 'Snow-kiting uphill traverse power', action: () => onTriggerAction('foilKite') },
    { id: 'torch', cat: 'BACKCOUNTRY', label: 'ALPEN FLARE', icon: '🔥', hotkey: 'T/L', active: isTorchActive, desc: 'Illumination torch & flare gun', action: onToggleTorch },
    { id: 'snow_pit', cat: 'BACKCOUNTRY', label: 'SNOW PIT STUDY', icon: '❄️', active: showSnowPit, desc: 'Stratigraphy & shear stability test', action: onToggleSnowPit },
    { id: 'loupe', cat: 'BACKCOUNTRY', label: 'CRYSTAL LOUPE', icon: '🔬', hotkey: 'L', desc: '20x crystal metamorphic inspection', action: () => onTriggerAction('loupe') },
    { id: 'vhf_radio', cat: 'BACKCOUNTRY', label: 'VHF RADIO', icon: '📻', hotkey: 'R', desc: 'Backcountry repeater channel 1', action: () => onTriggerAction('vhfRadio') },
    { id: 'radiosonde', cat: 'BACKCOUNTRY', label: 'RADIOSONDE', icon: '🎈', hotkey: 'B', desc: 'High-altitude weather sounding', action: () => onTriggerAction('radiosonde') },
    { id: 'webcams', cat: 'BACKCOUNTRY', label: 'LIVE WEBCAMS', icon: '📹', hotkey: 'W', desc: 'Panoramic mountain cams feed', action: () => onTriggerAction('webcams') },
    { id: 'expedition', cat: 'BACKCOUNTRY', label: 'EXPEDITION GPS', icon: '🧭', active: showTraverse, desc: 'Multi-day traverse routing HUD', action: onToggleTraverse },
    { id: 'geocache', cat: 'BACKCOUNTRY', label: 'GEOCACHE GPS', icon: '📦', active: showGeocache, desc: 'Buried relic navigation radar', action: onToggleGeocache },
    { id: 'radar', cat: 'BACKCOUNTRY', label: 'RADAR SCAN', icon: '📡', hotkey: 'M', desc: 'Sub-surface crevasse radar', action: () => onTriggerAction('radar') },
    { id: 'calving', cat: 'BACKCOUNTRY', label: 'SÉRAC CALVE', icon: '🧊', desc: 'Trigger glacial wall ice collapse', action: () => onTriggerAction('calving') },

    // COMPETITIONS & FREERIDE
    { id: 'anarchy', cat: 'COMPETITION', label: 'MOUNTAIN ANARCHY', icon: '🥊', hotkey: 'F', desc: 'GTA unstrap & free-for-all brawl', action: () => onTriggerAction('anarchyToggle') },
    { id: 'fwt', cat: 'COMPETITION', label: 'FREERIDE WORLD TOUR', icon: '🏆', active: showFWT, desc: 'Bec des Rosses cliff score run', action: onToggleFWT },
    { id: 'xgames', cat: 'COMPETITION', label: 'X GAMES SUPERPIPE', icon: '🏟️', active: showXGames, desc: '22-foot pipe under halogen lights', action: onToggleXGames },
    { id: 'slalom', cat: 'COMPETITION', label: 'BANKED SLALOM', icon: '🏁', active: showBankedSlalom, desc: 'Legendary Mt. Baker gully race', action: onToggleSlalom },
    { id: 'olympic', cat: 'COMPETITION', label: 'OLYMPIC JUMP', icon: '🥇', hotkey: 'I', desc: 'K-185 ski flying hill & wingsuit', action: () => onTriggerAction('olympic') },
    { id: 'synchro', cat: 'COMPETITION', label: 'SYNCHRO SQUAD', icon: '👥', hotkey: 'Y', desc: 'Formation synchronized carving', action: () => onTriggerAction('synchro') },
    { id: 'career', cat: 'COMPETITION', label: 'PRO CONTRACTS', icon: '🏆', hotkey: 'J', active: showCareer, desc: 'Sponsor deals & podium payouts', action: onToggleCareer },
    { id: 'replay', cat: 'COMPETITION', label: 'REPLAY THEATER', icon: '🎬', hotkey: 'P', active: isReplayActive, desc: '360° drone & fisheye playback', action: onToggleReplay },
    { id: 'film_studio', cat: 'COMPETITION', label: 'FILM STUDIO', icon: '🎬', desc: 'Pro cinematic camera switcher', action: () => onTriggerAction('filmStudio') },
    { id: 'reels_studio', cat: 'COMPETITION', label: 'REELS STUDIO', icon: '📹', active: showReelStudio, desc: 'Vertical video clip editor', action: onToggleReels },
    { id: 'broadcast', cat: 'COMPETITION', label: 'BROADCAST TV', icon: '📺', hotkey: 'V', desc: 'Live event spectator stream', action: () => onTriggerAction('broadcast') },
    { id: 'winterfest', cat: 'COMPETITION', label: 'WINTERFEST', icon: '🎆', active: winterfestActive, desc: 'Synchronized drone fireworks show', action: onToggleWinterfest },

    // FACILITIES, GEAR & LABS
    { id: 'quiver', cat: 'FACILITIES', label: 'BOARD QUIVER', icon: '🏂', hotkey: 'B', desc: 'Cycle snowboards & archetypes', action: onCycleBoard },
    { id: 'shaper_bay', cat: 'FACILITIES', label: 'SHAPER BAY', icon: '🪵', hotkey: 'U', desc: 'Custom core, camber & sidecut', action: () => onTriggerAction('shaperBay') },
    { id: 'sculptor', cat: 'FACILITIES', label: 'SPINE SCULPTOR', icon: '🪵', active: showSculptor, desc: 'Custom kicker & spine shaper', action: onToggleSculptor },
    { id: 'course_builder', cat: 'FACILITIES', label: 'COURSE BUILDER', icon: '🔨', hotkey: 'C', active: showBuilder, desc: 'Drop rails, ramps & halfpipes', action: onToggleBuilder },
    { id: 'wax_lab', cat: 'FACILITIES', label: 'TUNING WAX LAB', icon: '🛠️', active: showWorkshop, desc: 'Base wax & tungsten bevel edge tune', action: onToggleWorkshop },
    { id: 'edge_tune', cat: 'FACILITIES', label: 'EDGE TUNE', icon: '🛠️', hotkey: 'U', desc: 'Quick 88° razor edge diamond file', action: () => onTriggerAction('edgeTune') },
    { id: 'black_market', cat: 'FACILITIES', label: 'BLACK MARKET', icon: '💰', hotkey: 'M/U', active: showBlackMarket, desc: 'Pawn looted gear & gold chains', action: onToggleBlackMarket },
    { id: 'onsen_lodge', cat: 'FACILITIES', label: 'HAKUBA ONSEN', icon: '♨️', active: showLodge, desc: 'Geothermal hot spring & barrel sauna', action: onToggleLodge },
    { id: 'onsen_quick', cat: 'FACILITIES', label: 'ONSEN DOCK', icon: '♨️', hotkey: 'O', desc: 'Thermal soak recovery', action: () => onTriggerAction('onsen') },
    { id: 'ice_cave', cat: 'FACILITIES', label: 'ICE CAVE RAVE', icon: '🧊', hotkey: 'C', desc: 'Subterranean blue ice cathedral', action: () => onTriggerAction('iceCave') },
    { id: 'refuge', cat: 'FACILITIES', label: 'ALPINE REFUGE', icon: '🫕', hotkey: 'H', desc: 'High-altitude yurt & fondue', action: () => onTriggerAction('refuge') },
    { id: 'pro_closet', cat: 'FACILITIES', label: 'PRO CLOSET', icon: '🧥', active: showProCloset, desc: 'Outerwear, gore-tex & goggles', action: onToggleProCloset },
    { id: 'time_warp', cat: 'FACILITIES', label: 'TIME WARP', icon: '⏳', hotkey: 'N', desc: 'Switch eras: 70s, 80s, 90s, SSX', action: onNextEra },
    { id: 'binaural', cat: 'FACILITIES', label: 'BINAURAL BEATS', icon: '🎧', hotkey: 'K', active: binauralActive, desc: 'Alpha wave focus soundtrack', action: onToggleBinaural },
    { id: 'resort_pass', cat: 'FACILITIES', label: 'RESORT PASS', icon: '💳', hotkey: 'P', desc: 'RFID gate access & season credentials', action: () => onTriggerAction('resortPass') },
    { id: 'settings', cat: 'FACILITIES', label: 'SETTINGS & DOGS', icon: '⚙️', desc: 'Audio, graphics & companion dogs', action: onOpenSettings },
  ];

  const filtered = activeCategory === 'ALL' ? actions : actions.filter(a => a.cat === activeCategory);

  return (
    <View style={styles.backdrop}>
      <View style={styles.modal}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>⚡ MOUNTAIN OPERATIONS & ACTIONS</Text>
            <Text style={styles.subtitle}>Select operations, vehicles, backcountry gear, or competitions</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Global Companion Quick Access Banner */}
        <TouchableOpacity 
          style={styles.companionBanner}
          onPress={() => {
            onClose();
            onOpenCompanion();
          }}
        >
          <Text style={styles.companionIcon}>🏔️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.companionTitle}>OPEN ON-MOUNTAIN COMPANION & GPS TRACKER</Text>
            <Text style={styles.companionSub}>Slopes stats, mountain maps, run history, social cards & Icebreaker</Text>
          </View>
          <Text style={styles.companionArrow}>→</Text>
        </TouchableOpacity>

        {/* Category Tabs */}
        <View style={styles.tabsRow}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.tab, activeCategory === cat.id && styles.tabActive]}
              onPress={() => setActiveCategory(cat.id)}
            >
              <Text style={[styles.tabText, activeCategory === cat.id && styles.tabTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Action Grid */}
        <ScrollView style={styles.gridScroll} contentContainerStyle={styles.gridContent} showsVerticalScrollIndicator={false}>
          {filtered.map(item => (
            <TouchableOpacity
              key={item.id}
              style={[styles.actionCard, item.active && styles.actionCardActive]}
              activeOpacity={0.75}
              onPress={() => {
                if (item.action) item.action();
              }}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardIcon}>{item.icon}</Text>
                {item.hotkey && (
                  <View style={styles.hotkeyBadge}>
                    <Text style={styles.hotkeyText}>[{item.hotkey}]</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.cardTitle, item.active && styles.cardTitleActive]}>
                {item.label}
              </Text>
              <Text style={styles.cardDesc} numberOfLines={2}>
                {item.desc}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    backdropFilter: 'blur(16px)',
    zIndex: 999999,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#090d16',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    width: '100%',
    maxWidth: 880,
    maxHeight: '85%',
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingBottom: 14,
  },
  title: {
    color: '#38bdf8',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 3,
  },
  closeBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: '#e2e8f0',
    fontSize: 16,
    fontWeight: '800',
  },
  companionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.25)',
    borderWidth: 1.5,
    borderColor: '#38bdf8',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    gap: 12,
  },
  companionIcon: {
    fontSize: 28,
  },
  companionTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  companionSub: {
    color: '#7dd3fc',
    fontSize: 11,
    marginTop: 2,
  },
  companionArrow: {
    color: '#38bdf8',
    fontSize: 20,
    fontWeight: '900',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  tabActive: {
    backgroundColor: '#0284c7',
    borderColor: '#38bdf8',
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  gridScroll: {
    flexGrow: 1,
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 16,
  },
  actionCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.55)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 12,
    width: '23.8%',
    minWidth: 170,
  },
  actionCardActive: {
    backgroundColor: 'rgba(14, 116, 144, 0.45)',
    borderColor: '#38bdf8',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardIcon: {
    fontSize: 22,
  },
  hotkeyBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  hotkeyText: {
    color: '#cbd5e1',
    fontSize: 9,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  cardTitleActive: {
    color: '#38bdf8',
  },
  cardDesc: {
    color: '#94a3b8',
    fontSize: 10,
    lineHeight: 14,
  },
});
