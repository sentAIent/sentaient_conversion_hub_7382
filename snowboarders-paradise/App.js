import React, { useState, useEffect, Suspense } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { KeyboardControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

// Suppress known upstream Three.js deprecation warnings caused by newer Three.js versions and older R3F
const originalWarn = console.warn;
console.warn = (...args) => {
  if (args[0] && typeof args[0] === 'string') {
    if (args[0].includes('THREE.Clock') || 
        args[0].includes('THREE.WebGLShadowMap') || 
        args[0].includes('deprecated parameters')) {
      return;
    }
  }
  originalWarn(...args);
};

import { Terrain } from './components/Terrain';
import { Player } from './components/Player';
import { NPCs } from './components/NPCs';
import { SkyAtmosphere } from './components/SkyAtmosphere';
import { AlpineZoneProps } from './components/AlpineProps';
import { Rails } from './components/Rails';
import { SlalomGates } from './components/SlalomGates';
import { GhostRider } from './components/GhostRider';
import { Helicopter, HelicopterHUD } from './components/Helicopter';
import { Drone } from './components/Drone';
import { Avalanche } from './components/Avalanche';
import { TopoMinimap } from './components/TopoMinimap';
import { ALPINE_ZONES, setActiveZoneId } from './components/ZoneData';
import { SnowDeformation } from './components/SnowDeformation';
import { SpindriftWeather, GoggleLensHUD } from './components/SpindriftWeather';
import { ReplayCameraDirector, ReplayStudioHUD } from './components/ReplayManager';
import { MultiplayerManager } from './components/MultiplayerManager';
import { BOARD_ARCHETYPES, setActiveBoardId, getActiveBoardId } from './components/BoardQuiver';
import { LootManager } from './components/LootManager';
import { CourseBuilder, CourseBuilderHUD } from './components/CourseBuilder';
import { CareerContractsHUD } from './components/CareerManager';
import { ExtremeWeather } from './components/ExtremeWeather';
import { getGameMode, toggleGameMode } from './components/GameModeManager';
import { soundEngine } from './components/SoundEngine';
import { SnowmobileManager, SnowmobileHUD } from './components/SnowmobileManager';
import { BlackMarketCabin, BlackMarketHUD } from './components/BlackMarket';
import { OverdriveManager, OverdriveHUD } from './components/OverdriveManager';
import { IceCaverns } from './components/IceCaverns';
import { GondolaSystem, GondolaHUD } from './components/GondolaSystem';
import { BaseVillage, BaseVillageHUD } from './components/BaseVillage';
import { YetiEncounter, YetiHUD } from './components/YetiEncounter';
import { GamepadManager } from './components/GamepadManager';
import { TrickBattleManager } from './components/TrickBattleManager';
import { FilmStudioHUD } from './components/FilmStudio';
import { RescueDog, RescueDogHUD } from './components/RescueDog';
import { SkiJumpWingsuit, SkiJumpHUD } from './components/SkiJumpWingsuit';
import { ZermattIcePalace } from './components/ZermattIcePalace';
import { DeckArtStudioHUD } from './components/DeckArtStudio';
import { AlpineWildlife } from './components/AlpineWildlife';
import { SnowcatGroomer, SnowcatHUD } from './components/SnowcatGroomer';
import { BlizzardSurvival, BlizzardBeaconHUD } from './components/BlizzardSurvival';
import { StreetPark } from './components/StreetPark';
import { HelicopterPilot, HelicopterCockpitHUD } from './components/HelicopterPilot';
import { FreerideTrain, FreerideTrainHUD } from './components/FreerideTrain';
import { ModularSynthHUD } from './components/ModularSynthRack';
import { AlpineRefuge, AlpineRefugeHUD } from './components/AlpineRefuge';
import { AvalancheMitigation, AvalancheMitigationHUD } from './components/AvalancheMitigation';
import { PondSkim, PondSkimHUD } from './components/PondSkim';
import { ParkBuilder, ParkBuilderHUD } from './components/ParkBuilder';
import { AlpineGlider, GliderCockpitHUD } from './components/AlpineGlider';
import { GhostDuel, GhostDuelHUD } from './components/GhostDuel';
import { isResortZone, isBackcountryZone } from './components/ZoneData';
import { PortaledgeCamp, PortaledgeHUD } from './components/PortaledgeCamp';
import { SpeedwingParaglider, SpeedwingHUD } from './components/SpeedwingParaglider';
import { NaturalSelectionTour, NaturalSelectionHUD } from './components/NaturalSelectionTour';
import { GlacialCrevasse, CrevasseClimbHUD } from './components/GlacialCrevasse';
import { DecadesTimeWarp, DecadesTimeWarpHUD, DECADE_ERAS } from './components/DecadesTimeWarp';
import { CanineSearchTrials, CanineTrialsHUD } from './components/CanineSearchTrials';
import { TorchlightDescent, TorchlightHUD } from './components/TorchlightDescent';
import { HelicopterSlingLoad, HeliSlingHUD } from './components/HelicopterSlingLoad';
import { WildlifeSafari, WildlifePhotoHUD } from './components/WildlifeSafari';
import { AvalancheBeaconSearch, BeaconSearchHUD } from './components/AvalancheBeaconSearch';
import { PowderTrenching } from './components/PowderTrenching';
import { IcebreakerHub } from './components/IcebreakerHub';
import { AvalancheAirbag, AirbagHUD } from './components/AvalancheAirbag';
import { SplitboardTouring, SplitboardHUD } from './components/SplitboardTouring';
import { VHFRadioScanner } from './components/VHFRadioScanner';
import { SubterraneanIceCathedral, IceCathedralHUD } from './components/SubterraneanIceCathedral';
import { SnowpackScience, SnowCrystalLoupeHUD } from './components/SnowpackScience';
import { IcebreakerLiveHUD } from './components/IcebreakerLive';
import { AerialTramway, TramwayHUD } from './components/AerialTramway';
import { IcebreakerReelStudio } from './components/IcebreakerReelStudio';
import { ChaletWorkshop, WorkshopHUD } from './components/ChaletWorkshop';
import { SettingsModal } from './components/SettingsModal';
import { AlpineMeteorology, MeteorologyHUD } from './components/AlpineMeteorology';
import { BankedSlalom, BankedSlalomHUD } from './components/BankedSlalom';
import { HeliOpMatrix, HeliDropHUD } from './components/HeliOpMatrix';
import { PillowField } from './components/PillowField';
import { FreerideWorldTour, FWTHUD } from './components/FreerideWorldTour';
import { CanineAcademy, CanineAcademyHUD } from './components/CanineAcademy';
import { BackcountryLodge, BackcountryLodgeHUD } from './components/BackcountryLodge';
import { XGamesStadium, XGamesHUD } from './components/XGamesStadium';
import { TechnicalRopeRescue, RopeRescueHUD } from './components/TechnicalRopeRescue';
import { MountainGuideMode, MountainGuideHUD } from './components/MountainGuideMode';
import { HelicopterMedevac, MedevacHUD } from './components/HelicopterMedevac';
import { CinemaDrone, CinemaDroneHUD } from './components/CinemaDrone';
import { GlacierSkiPlane, SkiPlaneHUD } from './components/GlacierSkiPlane';
import { CogwheelRailway, CogwheelRailwayHUD } from './components/CogwheelRailway';
import { GlobalSkiPort, GlobalSkiPortHUD } from './components/GlobalSkiPort';
import { TransitSkipController } from './components/TransitSkipController';
import { SnowboardFlexPhysics } from './components/SnowboardFlexPhysics';
import { SnowPitLab, SnowPitHUD } from './components/SnowPitLab';
import { AlpineSkijoring, SkijoringHUD } from './components/AlpineSkijoring';
import { SpineSculptor, SpineSculptorHUD } from './components/SpineSculptor';
import { WinterfestCelebration, WinterfestHUD } from './components/WinterfestCelebration';
import { AlpineProCloset } from './components/AlpineProCloset';
import { BackcountryTraverse, BackcountryTraverseHUD } from './components/BackcountryTraverse';
import { BackcountryGeocache, GeocacheGPSHUD } from './components/BackcountryGeocache';
import { ContinentalTransit, ContinentalTransitHUD } from './components/ContinentalTransit';
import { Avalauncher, AvalauncherHUD } from './components/Avalauncher';
import { BackcountrySurvival, BackcountrySurvivalHUD } from './components/BackcountrySurvival';
import { CustomShaperBayHUD } from './components/CustomShaperBay';
import { TechnicalIceMountaineering, TechnicalIceHUD } from './components/TechnicalIceMountaineering';
import { AlpineWeatherInversion, WeatherRadarHUD } from './components/AlpineWeatherInversion';
import { RescueSnowmobilePatrol, RescueSnowmobileHUD } from './components/RescueSnowmobilePatrol';
import { ProInvitationalCareer, ProInvitationalHUD } from './components/ProInvitationalCareer';
import { SynchronizedTandemRiding, SynchroTandemHUD } from './components/SynchronizedTandemRiding';
import { ResortEconomyPass, ResortEconomyHUD } from './components/ResortEconomyPass';
import { KiteSnowboarding, KiteSnowboardingHUD } from './components/KiteSnowboarding';
import { SARIncidentDispatcher, SARDispatcherHUD } from './components/SARIncidentDispatcher';
import { AlpineHutHospitality, AlpineHutHUD } from './components/AlpineHutHospitality';
import { BroadcastDirector, BroadcastDirectorHUD } from './components/BroadcastDirector';
import { GlacialCalving } from './components/GlacialCalving';
import { SpeedRidingCanopy, SpeedRidingHUD } from './components/SpeedRidingCanopy';
import { MountainWebcams, MountainWebcamsHUD } from './components/MountainWebcams';
import { TechnicalSplitboard, TechnicalSplitboardHUD } from './components/TechnicalSplitboard';
import { ViaFerrataCliff, ViaFerrataHUD } from './components/ViaFerrataCliff';
import { HeliSkiCoordinator, HeliSkiDropHUD } from './components/HeliSkiCoordinator';
import { CrevasseSnowBridge } from './components/CrevasseSnowBridge';
import { SkiTuningWorkshop, SkiTuningLabHUD } from './components/SkiTuningWorkshop';
import { ProShredTrain, ProShredTrainHUD } from './components/ProShredTrain';
import { TyroleanTraverse, TyroleanHUD } from './components/TyroleanTraverse';
import { AlpineOnsenGrotto, AlpineOnsenHUD } from './components/AlpineOnsenGrotto';
import { GlacialIceCave, GlacialIceCaveHUD } from './components/GlacialIceCave';
import { WeatherRadiosonde, RadiosondeHUD } from './components/WeatherRadiosonde';
import { CineChaseDrone, CineDroneHUD } from './components/CineChaseDrone';
import { AIConsentModal } from './components/AIConsentModal';
import { OnMountainCompanionView } from './components/companion/OnMountainCompanionView';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(err, info) { console.warn("HUD Error caught:", err, info); }
  render() { return this.state.hasError ? null : this.props.children; }
}

export default function App() {
  const [appMode, setAppMode] = useState('GAMEPLAY'); // 'GAMEPLAY' (3D Freeride) or 'ON_MOUNTAIN' (Slopes + Shredder Companion)
  const [zoneId, setZoneId] = useState('alaska');
  const [escortMode, setEscortMode] = useState('OFF'); // 'OFF', 'HELICOPTER', 'DRONE'
  const [skyMode, setSkyMode] = useState('DAY'); // 'DAY', 'ALPENGLOW', 'NIGHT'
  const [avalancheActive, setAvalancheActive] = useState(false);
  const [showZonePicker, setShowZonePicker] = useState(false);
  const [zoneFilterType, setZoneFilterType] = useState('ALL'); // 'ALL', 'RESORT', 'BACKCOUNTRY'
  const [activeBoardId, setBoardIdState] = useState(getActiveBoardId());
  const [isReplayActive, setIsReplayActive] = useState(false);
  const [gameMode, setGameModeState] = useState(getGameMode());
  const [showBuilder, setShowBuilder] = useState(false);
  const [showCareer, setShowCareer] = useState(false);
  const [showBlackMarket, setShowBlackMarket] = useState(false);
  const [binauralActive, setBinauralActive] = useState(false);
  const [speedwingDeployed, setSpeedwingDeployed] = useState(false);
  const [currentEra, setCurrentEra] = useState(DECADE_ERAS[3]);
  const [inBivouac, setInBivouac] = useState(false);
  const [foundRelics, setFoundRelics] = useState([]);
  const [isTorchActive, setIsTorchActive] = useState(false);
  const [isBeaconSearching, setIsBeaconSearching] = useState(false);
  const [heliSlingHooked, setHeliSlingHooked] = useState(false);
  const [heliSlingCargo, setHeliSlingCargo] = useState('SNOWCAT');
  const [savedPhotos, setSavedPhotos] = useState([]);
  const [isAirbagInflated, setIsAirbagInflated] = useState(false);
  const [isSplitboardTouring, setIsSplitboardTouring] = useState(false);
  const [inIceCathedral, setInIceCathedral] = useState(false);
  const [currentSnowpack, setCurrentSnowpack] = useState(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showReelStudio, setShowReelStudio] = useState(false);
  const [showWorkshop, setShowWorkshop] = useState(false);
  const [isTramBoarded, setIsTramBoarded] = useState(false);
  const [tramOnRoof, setTramOnRoof] = useState(false);
  const [showHeliDropModal, setShowHeliDropModal] = useState(false);
  const [showDogAcademy, setShowDogAcademy] = useState(false);
  const [showFWTHUD, setShowFWTHUD] = useState(false);
  const [showBankedSlalomHUD, setShowBankedSlalomHUD] = useState(false);
  const [showLodgeModal, setShowLodgeModal] = useState(false);
  const [showXGamesModal, setShowXGamesModal] = useState(false);
  const [showRopeModal, setShowRopeModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showMedevacModal, setShowMedevacModal] = useState(false);
  const [showDroneModal, setShowDroneModal] = useState(false);
  const [showSkiPlaneModal, setShowSkiPlaneModal] = useState(false);
  const [showCogwheelModal, setShowCogwheelModal] = useState(false);
  const [showSkiPortModal, setShowSkiPortModal] = useState(false);
  const [showSnowPitModal, setShowSnowPitModal] = useState(false);
  const [isSkijoringHarnessed, setIsSkijoringHarnessed] = useState(false);
  const [skijoringTeamSize, setSkijoringTeamSize] = useState(2);
  const [showSpineSculptorModal, setShowSpineSculptorModal] = useState(false);
  const [winterfestActive, setWinterfestActive] = useState(false);
  const [winterfestFormation, setWinterfestFormation] = useState('SNOWFLAKE');
  const [showProClosetModal, setShowProClosetModal] = useState(false);
  const [showTraverseHUD, setShowTraverseHUD] = useState(false);
  const [showGeocacheHUD, setShowGeocacheHUD] = useState(false);

  // Cycle board archetype
  const cycleBoard = () => {
    const list = BOARD_ARCHETYPES.map(b => b.id);
    const currIdx = list.indexOf(activeBoardId);
    const nextId = list[(currIdx + 1) % list.length];
    setActiveBoardId(nextId);
    setBoardIdState(nextId);
    if (typeof window !== 'undefined') {
      window.activeBoardId = nextId;
    }
  };

  const toggleReplay = () => {
    setIsReplayActive(prev => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.isReplaying = next;
      }
      return next;
    });
  };

  const toggleMode = () => {
    const next = toggleGameMode();
    setGameModeState(next);
  };

  const toggleBinaural = () => {
    const active = soundEngine.toggleBinauralBeats('ALPHA');
    setBinauralActive(active);
  };

  // Keyboard shortcuts for quick mode switching
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Avoid firing if inside an input
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      if (e.key === 'h' || e.key === 'H') {
        setEscortMode(prev => {
          const next = prev === 'OFF' ? 'HELICOPTER' : (prev === 'HELICOPTER' ? 'DRONE' : 'OFF');
          if (typeof window !== 'undefined') window.escortMode = next;
          return next;
        });
      } else if (e.key === 'l' || e.key === 'L') {
        setSkyMode(prev => prev === 'DAY' ? 'ALPENGLOW' : (prev === 'ALPENGLOW' ? 'NIGHT' : 'DAY'));
      } else if (e.key === 'v' || e.key === 'V') {
        setAvalancheActive(prev => {
          const next = !prev;
          if (next && window.triggerAvalanche) window.triggerAvalanche();
          return next;
        });
      } else if (e.key === 'z' || e.key === 'Z') {
        setShowZonePicker(prev => !prev);
      } else if (e.key === 'p' || e.key === 'P') {
        toggleReplay();
      } else if (e.key === 'b' || e.key === 'B') {
        cycleBoard();
      } else if (e.key === 'g' || e.key === 'G') {
        toggleMode();
      } else if (e.key === 'c' || e.key === 'C') {
        setShowBuilder(prev => !prev);
      } else if (e.key === 'j' || e.key === 'J') {
        setShowCareer(prev => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        setShowBlackMarket(prev => !prev);
      } else if (e.key === 'u' || e.key === 'U') {
        setIsAirbagInflated(true);
        if (typeof window !== 'undefined') {
          window.playerAirbagInflated = true;
          if (window.addPoints) window.addPoints(2500);
        }
        soundEngine.playAirbagDetonation();
      } else if (e.key === 'o' || e.key === 'O') {
        setIsSplitboardTouring(prev => {
          const next = !prev;
          if (typeof window !== 'undefined') window.isSplitboardTouring = next;
          return next;
        });
      } else if (e.key === 'Escape') {
        setShowBlackMarket(false);
      } else if (e.key === 'k' || e.key === 'K') {
        toggleBinaural();
      } else if (e.key === 'Enter') {
        if (window.triggerBuilderPlace) window.triggerBuilderPlace();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, []);

  const handleSelectZone = (id) => {
    setZoneId(id);
    setActiveZoneId(id);
    setShowZonePicker(false);
    if (isBackcountryZone(id)) {
      setEscortMode('HELICOPTER');
      if (typeof window !== 'undefined') window.escortMode = 'HELICOPTER';
    }
  };

  const toggleEscort = () => {
    setEscortMode(prev => {
      const next = prev === 'OFF' ? 'HELICOPTER' : (prev === 'HELICOPTER' ? 'DRONE' : 'OFF');
      if (typeof window !== 'undefined') window.escortMode = next;
      return next;
    });
  };

  const toggleSky = () => {
    setSkyMode(prev => prev === 'DAY' ? 'ALPENGLOW' : (prev === 'ALPENGLOW' ? 'NIGHT' : 'DAY'));
  };

  const toggleAvalanche = () => {
    setAvalancheActive(prev => {
      const next = !prev;
      if (next && window.triggerAvalanche) window.triggerAvalanche();
      return next;
    });
  };

  if (appMode === 'ON_MOUNTAIN') {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <OnMountainCompanionView onSwitchTo3DFreeride={() => setAppMode('GAMEPLAY')} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Global Top-Bar Mode Switcher */}
      <View style={{
        position: 'absolute',
        top: 14,
        left: '50%',
        transform: [{ translateX: -290 }],
        zIndex: 99999,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        backdropFilter: 'blur(16px)',
        borderRadius: 14,
        padding: 5,
        borderWidth: 1.5,
        borderColor: 'rgba(56, 189, 248, 0.5)',
        boxShadow: '0 4px 24px rgba(0, 0, 0, 0.7)',
      }}>
        <TouchableOpacity 
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: (appMode === 'GAMEPLAY' && isResortZone(zoneId)) ? '#0284c7' : 'transparent',
            marginRight: 4,
          }}
          onPress={() => {
            setAppMode('GAMEPLAY');
            if (!isResortZone(zoneId)) {
              handleSelectZone('chamonix');
            }
          }}
        >
          <Text style={{ color: (appMode === 'GAMEPLAY' && isResortZone(zoneId)) ? '#ffffff' : '#94a3b8', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 }}>
            🎮 3D RESORT GAME
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: (appMode === 'GAMEPLAY' && isBackcountryZone(zoneId)) ? '#d97706' : 'transparent',
            marginRight: 4,
          }}
          onPress={() => {
            setAppMode('GAMEPLAY');
            if (!isBackcountryZone(zoneId)) {
              handleSelectZone('alaska');
            }
          }}
        >
          <Text style={{ color: (appMode === 'GAMEPLAY' && isBackcountryZone(zoneId)) ? '#ffffff' : '#94a3b8', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 }}>
            🚁 BACKCOUNTRY RIDING
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: appMode === 'ON_MOUNTAIN' ? '#0284c7' : 'transparent',
          }}
          onPress={() => setAppMode('ON_MOUNTAIN')}
        >
          <Text style={{ color: appMode === 'ON_MOUNTAIN' ? '#ffffff' : '#94a3b8', fontSize: 12, fontWeight: '900', letterSpacing: 0.5 }}>
            🏔️ ON-MOUNTAIN COMPANION & STATS
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardControls
        map={[
          { name: "forward", keys: ["ArrowUp", "w", "W"] },
          { name: "backward", keys: ["ArrowDown", "s", "S"] },
          { name: "left", keys: ["ArrowLeft", "a", "A"] },
          { name: "right", keys: ["ArrowRight", "d", "D"] },
          { name: "jump", keys: ["Space"] },
          { name: "grab", keys: ["Shift", "j", "J"] },
          { name: "melee", keys: ["m", "M"] },
          { name: "throwProjectile", keys: ["t", "T"] },
          { name: "mount", keys: ["e", "E"] },
          { name: "blackMarket", keys: ["u", "U"] },
          { name: "nitro", keys: ["n", "N"] },
          { name: "uber1", keys: ["1"] },
          { name: "uber2", keys: ["2"] },
          { name: "uber3", keys: ["3"] },
          { name: "escort", keys: ["h", "H"] },
          { name: "skyMode", keys: ["l", "L"] },
          { name: "avalanche", keys: ["v", "V"] },
          { name: "zoneToggle", keys: ["z", "Z"] },
          { name: "gameMode", keys: ["g", "G"] },
          { name: "builder", keys: ["c", "C"] },
          { name: "career", keys: ["j", "J"] },
          { name: "binaural", keys: ["k", "K"] },
        ]}
      >
        <Canvas shadows camera={{ position: [0, 5, 10], fov: 60 }}>
          {/* Replay 360 Drone, Action Fisheye & Cinematic Camera Override */}
          <ReplayCameraDirector isReplaying={isReplayActive} />

          {/* Dynamic Sky & Atmospheric Lighting (Day, Alpenglow, Night) */}
          <SkyAtmosphere mode={skyMode} zoneId={zoneId} />
          
          <Suspense fallback={null}>
            {/* Real-time 3D Snow Trench Deformation & Powder Berms */}
            <SnowDeformation />

            {/* Alpine Cornice Spindrift & Wind Particle Plumes */}
            <SpindriftWeather zoneId={zoneId} />

            {/* Cross-Tab Multiplayer Mountain Sessions & Freeriders */}
            <MultiplayerManager />

            {/* Dynamic Extreme Weather, Glacial Crevasses & Night Stadium Halogen Floodlights */}
            <ExtremeWeather skyMode={skyMode} />

            {/* In-Game Mountain Course Sculptor & Droppable Features */}
            <CourseBuilder active={showBuilder} />

            {/* Dropped Skier Gear Loot Objects with Magnetic Collection */}
            <LootManager />

            <Physics gravity={[0, -20, 0]}>
              {/* Dynamic Alpine Terrain */}
              <Terrain />
              
              {/* Regional Cultural Landmarks & Forests (Alaska, Baker, Vail, Zermatt, Japan, Nepal, etc.) */}
              <AlpineZoneProps zoneId={zoneId} />

              {/* Jib Rails & Fallen Trees */}
              <Rails />

              {/* Slalom Speed Gate Checkpoints & Split Timers */}
              <SlalomGates />

              {/* Holographic Personal Best Ghost Rider */}
              <GhostRider active={true} />

              {/* High-Altitude Escort Helicopter with Downward Searchlight */}
              <Helicopter state={escortMode === 'HELICOPTER' ? 'follow_escort' : 'hover_peak'} />

              {/* Agile Quadcopter Spotlight Escort Drone */}
              <Drone active={escortMode === 'DRONE'} />

              {/* Real-time Slab Avalanche Hazard */}
              <Avalanche active={avalancheActive} />

              {/* Player Snowboarder with Grab & Stomp Mechanics */}
              <Player />

              {/* NPC Snowboarders & Freeriders */}
              <NPCs />

              {/* Grand Theft Snowmobile: Patrol Ski-Doos, Driver Knockout, Hijacking & Rear Rack Board Mount */}
              <SnowmobileManager />

              {/* Backcountry Black Market & Pawnbroker Lodge */}
              <BlackMarketCabin />

              {/* Subterranean Glacial Ice Chasm Tunnel */}
              <IceCaverns />

              {/* SSX Tricky Overdrive Trail and Aura Engine */}
              <OverdriveManager />

              {/* Functional Gondola Cableway System (Rendered ONLY in Ski Resorts; Backcountry stays 100% Heli) */}
              {isResortZone(zoneId) && <GondolaSystem />}

              {/* Base Village Plaza & Olympic 22-Foot Superpipe (Rendered in Ski Resorts) */}
              {isResortZone(zoneId) && <BaseVillage />}

              {/* Legendary Yeti / Bigfoot Cryptid Encounter */}
              <YetiEncounter />

              {/* Multi-Breed Alpine Rescue Dog Companion */}
              <RescueDog />

              {/* Olympic K-185 Giant Ski Flying Hill & Wingsuit Airspace */}
              <SkiJumpWingsuit />

              {/* Zermatt Glacier Ice Palace & Subterranean Glacial Rave */}
              <ZermattIcePalace />

              {/* Dynamic Alpine Wildlife & Ecosystem (Ibex, Eagles, Marmots) */}
              <AlpineWildlife />

              {/* Grand Theft Snowcat: PistenBully 600 Heavy Snowcat Groomer & Corduroy Tracks */}
              <SnowcatGroomer />

              {/* Category 5 Whiteout Blizzard & BCA Transceiver Buried Rescue */}
              <BlizzardSurvival />

              {/* Street Rail Jam, 24-Stair Double Kink & Shipping Containers */}
              <StreetPark />

              {/* Pilotable Eurocopter B3 Helicopter & Mountain Airlift Ops */}
              <HelicopterPilot />

              {/* Synchronized Freeride Train & Powder Spray Drafting */}
              <FreerideTrain />

              {/* High-Alpine Yurt Refuge & Tuning Bench Hub */}
              <AlpineRefuge />

              {/* Avalanche Mitigation Dynamite Satchels & Avalauncher */}
              <AvalancheMitigation />

              {/* Spring Pond Skimming Festival Meltwater Basin */}
              <PondSkim />

              {/* PistenBully ParkBuilder & Real-time Terrain Shaper */}
              <ParkBuilder />

              {/* Alpine Sailplane ASK 21 Glider & Aerotow Soaring */}
              <AlpineGlider />

              {/* Split-Screen Co-Op & Holographic Ghost Duel */}
              <GhostDuel />

              {/* Big-Wall Heli-Bivouac & Cliffside Portaledge Camp */}
              <PortaledgeCamp
                onEnterBivouac={(biv) => setInBivouac(biv)}
                onCouloirPlunge={() => {
                  soundEngine.playWhoosh?.();
                  if (typeof window !== 'undefined' && window.addPoints) window.addPoints(3500);
                }}
              />

              {/* High-Speed Speedriding & Snow-Kiting Paraglider Canopy */}
              <SpeedwingParaglider
                isDeployed={speedwingDeployed}
                speedKmh={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 65) : 65}
                onToggleDeploy={() => {
                  setSpeedwingDeployed((prev) => {
                    const next = !prev;
                    if (typeof window !== 'undefined') window.isSpeedwingActive = next;
                    return next;
                  });
                }}
              />

              {/* Red Bull Natural Selection Backcountry Venue */}
              <NaturalSelectionTour playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null} />

              {/* Glacial Crevasse Chasm & Ice-Axe Rescue Wall */}
              <GlacialCrevasse
                playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null}
                onCrevasseEscape={() => {
                  soundEngine.playCarabinerSnap?.();
                  if (typeof window !== 'undefined' && window.addPoints) window.addPoints(2000);
                }}
              />

              {/* Decades Time Warp Historical Simulation Controller */}
              <DecadesTimeWarp onEraChange={(era) => setCurrentEra(era)} />

              {/* Canine Avalanche Search Trials & Buried Relic Excavation */}
              <CanineSearchTrials
                playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null}
                onRelicExcavated={(relic) => {
                  setFoundRelics((prev) => [...prev, relic]);
                  if (typeof window !== 'undefined' && window.addPoints) window.addPoints(relic.points);
                }}
              />

              {/* Alpine Torchlight & Parachute Flare Gun */}
              <TorchlightDescent
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                playerRotY={typeof window !== 'undefined' ? (window.playerCurrentRotY || 0) : 0}
                speedKmh={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 50) : 50}
              />

              {/* Helicopter Heavy-Lift Sling Load (Airlifting Snowcats & Snowmobiles) */}
              <HelicopterSlingLoad
                heliPos={typeof window !== 'undefined' && window.mountedHeliPos ? new THREE.Vector3(window.mountedHeliPos.x, window.mountedHeliPos.y, window.mountedHeliPos.z) : null}
                heliRotY={typeof window !== 'undefined' ? (window.playerCurrentRotY || 0) : 0}
              />

              {/* High-Alpine Wildlife Safari Fauna */}
              <WildlifeSafari
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                onPhotoCaptured={(photo) => setSavedPhotos((prev) => [...prev, photo])}
              />

              {/* Backcountry Avalanche Transceiver Beacon & Carbon Probe Target */}
              <AvalancheBeaconSearch
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                onRescueComplete={() => {
                  if (typeof window !== 'undefined' && window.addPoints) window.addPoints(3000);
                }}
              />

              {/* Volumetric Powder Trenching & Banked Berms ("First Tracks") */}
              <PowderTrenching
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                speedKmh={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 50) : 50}
                isCarving={typeof window !== 'undefined' ? Boolean(window.playerIsCarving) : false}
              />

              {/* Avalanche Airbag Pack & Sluff Waves */}
              <AvalancheAirbag
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                slopeGradient={48}
                speedKmh={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 50) : 50}
              />

              {/* Splitboard Touring & Mohair Climbing Skins */}
              <SplitboardTouring
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                onSummitTransition={() => {
                  soundEngine.playCarabinerSnap?.();
                  if (typeof window !== 'undefined' && window.addPoints) window.addPoints(5000);
                }}
              />

              {/* Subterranean Glacial Ice Cathedral with Convolver Reverb */}
              <SubterraneanIceCathedral
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                onCavernChange={(inCave) => setInIceCathedral(inCave)}
              />

              {/* Snowpack Metamorphism Aspect & Crystal Science */}
              <SnowpackScience
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
              />

              {/* Aerial Sky Tramway to 4,000m */}
              <AerialTramway
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                zoneId={zoneId}
                onSummitPlunge={() => {
                  soundEngine.playWhoosh?.();
                  if (typeof window !== 'undefined' && window.addPoints) window.addPoints(4000);
                }}
              />

              {/* Base Village Chalet Tuning Workshop & Shape Lab */}
              <ChaletWorkshop
                playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
                onEnterWorkshop={() => setShowWorkshop(true)}
              />

              {/* Dynamic Alpine Meteorology & 48-Hour Storm Cycles ("The Blizzard Front") */}
              <AlpineMeteorology />

              {/* Legendary Mt. Baker Banked Slalom World Cup ("The Natural Gully") */}
              <BankedSlalom playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null} />

              {/* Remote Peak Heli-Op Matrix & One-Skid Ridge Hover Drops */}
              <HeliOpMatrix />

              {/* Hokkaido Snow Pillow Stacks ("The Pillow Field") */}
              <PillowField playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null} />

              {/* Freeride World Tour (FWT) Competition Mode ("Bec des Rosses") */}
              <FreerideWorldTour playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null} />

              {/* K-9 Companion Progression & Tactical Gear ("Alpine Dog Academy") */}
              <CanineAcademy />

              {/* Backcountry Snowcat Lodge & Geothermal Onsen ("Hakuba Heli-Lodge & Barrel Sauna") */}
              <BackcountryLodge />

              {/* X Games Aspen SuperPipe & Big Air Stadium ("Under the Lights") */}
              <XGamesStadium />

              {/* Deep Glacial Crevasse High-Line & 3:1 Z-Pulley Rigging ("Alpine Technical Rope Rescue") */}
              <TechnicalRopeRescue />

              {/* AMGA Compensated Mountain Guide Mode ("AIARE Level 2 Client Safety & Direct Payouts") */}
              <MountainGuideMode />

              {/* Helicopter High-Angle Hoist & Medevac Winch Extraction ("Alpine Air Ambulance") */}
              <HelicopterMedevac />

              {/* Autonomous AI Cinema Chase Drone ("Skydio 4K Action Director") */}
              <CinemaDrone />

              {/* Glacier Ski-Plane & Snow Runway ("Twin Otter Glacier Ops") */}
              <GlacierSkiPlane />

              {/* Alpine Cogwheel Mountain Railway ("Gornergrat Glacier Express") */}
              <CogwheelRailway />

              {/* Global Expedition Ski-Port & Passport Lounge */}
              <GlobalSkiPort />

              {/* Dynamic Real-Time Snowboard Flex Physics & Rooster Tail Spray */}
              <SnowboardFlexPhysics />

              {/* Backcountry Snow Pit & Stratigraphy Excavation Lab */}
              <SnowPitLab isOpen={showSnowPitModal} onClose={() => setShowSnowPitModal(false)} />

              {/* Alpine K-9 Skijoring & Team Sled Tow */}
              <AlpineSkijoring isHarnessed={isSkijoringHarnessed} teamSize={skijoringTeamSize} />

              {/* Red Bull Ultra-Natural Custom Spine Sculptor Venue */}
              <SpineSculptor isEditing={showSpineSculptorModal} />

              {/* Night Alpenglow Drone Light Show & Neon Fireworks Celebration */}
              <WinterfestCelebration active={winterfestActive} formation={winterfestFormation} />

              {/* Multi-Day Backcountry Hut-to-Hut Traverse & Expedition Campaign */}
              <BackcountryTraverse playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null} />

              {/* Asynchronous Ghost Line Stashes & Backcountry Geocaching */}
              <BackcountryGeocache playerPos={typeof window !== 'undefined' ? window.playerWorldPos : null} />

              {/* Unified Continental Transit & Mountain Highway Network */}
              <ContinentalTransit />

              {/* Dynamic Avalanche Control & Artillery Mortar System */}
              <Avalauncher />

              {/* Interactive Backcountry Survival & Campcraft Snow Cave */}
              <BackcountrySurvival />

              {/* Dynamic Glacial Ice Chasm & Rappel Descent */}
              <TechnicalIceMountaineering />

              {/* Alpine Weather Radar, Microclimates & Real-Time Inversion Fog */}
              <AlpineWeatherInversion />

              {/* High-Velocity Mountain Rescue Snowmobile Patrol & Sled Winch */}
              <RescueSnowmobilePatrol />

              {/* Multi-Rider Synchronized Slopestyle & Tandem Air Formation */}
              <SynchronizedTandemRiding />

              {/* High-Altitude Glacial Lake Hydro-Foiling & Kite-Snowboarding */}
              <KiteSnowboarding />

              {/* Interactive Mountain Hut Hospitality & Alpine Culinary Refuge */}
              <AlpineHutHospitality />

              {/* Dynamic Glacial Calving & Sérac Collapse */}
              <GlacialCalving />

              {/* High-Altitude Speed-Riding & Canopy Wing Ground-Skimming */}
              <SpeedRidingCanopy />

              {/* Alpine Sunset Alpenglow Torchlight Descent */}
              <TorchlightDescent />

              {/* Via Ferrata Iron Rung Ascent & Tibetan Suspension Bridge */}
              <ViaFerrataCliff />

              {/* Dynamic Crevasse Snow Bridge Collapse */}
              <CrevasseSnowBridge />

              {/* Multi-Rider Pro Shred Train Formation */}
              <ProShredTrain />

              {/* High-Velocity Tyrolean Zipline Canopy Shuttle */}
              <TyroleanTraverse />

              {/* Geothermal Hot Springs & Alpine Onsen Grotto */}
              <AlpineOnsenGrotto />

              {/* Sub-Glacial Blue Ice Cave & Stalactite Chute */}
              <GlacialIceCave />

              {/* High-Altitude Weather Radiosonde Balloon Launch */}
              <WeatherRadiosonde />

              {/* Autonomous FPV Cine Chase Drone */}
              <CineChaseDrone />
            </Physics>
          </Suspense>
          
          <EffectComposer>
            <Bloom intensity={skyMode === 'NIGHT' ? 0.8 : 0.4} luminanceThreshold={0.9} />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>
        </Canvas>
      </KeyboardControls>

      {/* Dynamic Screen-Space Goggle Moisture & Frost Vignette */}
      <GoggleLensHUD zoneId={zoneId} />

      {/* Replay Theater Scrubber & Photo Studio HUD */}
      <ReplayStudioHUD 
        visible={isReplayActive} 
        zoneId={zoneId} 
        onClose={() => {
          setIsReplayActive(false);
          if (typeof window !== 'undefined') window.isReplaying = false;
        }} 
      />

      {/* GPS Topo Minimap, Elevation Profile, Telemetry & Split Timers */}
      <TopoMinimap
        zoneId={zoneId}
        escortMode={escortMode}
        skyMode={skyMode}
        activeBoardId={activeBoardId}
        gameMode={gameMode}
        binauralActive={binauralActive}
        onToggleEscort={toggleEscort}
        onToggleSky={toggleSky}
        onToggleAvalanche={toggleAvalanche}
        onSelectZone={handleSelectZone}
        onToggleReplay={toggleReplay}
        onCycleBoard={cycleBoard}
        onToggleGameMode={toggleMode}
        onToggleBuilder={() => setShowBuilder(p => !p)}
        onToggleCareer={() => setShowCareer(p => !p)}
        onToggleBinaural={toggleBinaural}
      />

      {/* 2D In-Game Course Builder HUD */}
      <CourseBuilderHUD 
        visible={showBuilder} 
        onPlace={(type) => { if (window.triggerBuilderPlace) window.triggerBuilderPlace(type); }}
        onClear={() => { if (window.triggerBuilderClear) window.triggerBuilderClear(); }}
        onClose={() => setShowBuilder(false)}
      />

      {/* 2D Freeride Career & Sponsorship Contracts HUD */}
      <CareerContractsHUD 
        visible={showCareer} 
        onClose={() => setShowCareer(false)}
      />

      {/* 2D Patrol Snowmobile Dashboard & Wanted Stars Badge */}
      <SnowmobileHUD />

      {/* 2D SSX Flaming Overdrive / Adrenaline Gauge */}
      <OverdriveHUD />

      {/* 2D Backcountry Black Market Pawn & Contraband Modal */}
      <BlackMarketHUD 
        isOpen={showBlackMarket} 
        onClose={() => setShowBlackMarket(false)} 
      />

      {/* 2D Gondola Boarding & Scenic Ride HUD (Active only in Resorts) */}
      {isResortZone(zoneId) && <GondolaHUD />}

      {/* 2D Backcountry Heli Extraction HUD (Active only in Backcountry) */}
      <ErrorBoundary>
        <HelicopterHUD 
          isBackcountry={isBackcountryZone(zoneId)} 
          onDropPeak={() => {
            if (typeof window !== 'undefined' && window.playerWorldPos) {
              window.playerWorldPos.x = 0;
              window.playerWorldPos.y = 1000;
              window.playerWorldPos.z = 900;
              soundEngine.playPop();
            }
          }} 
        />
      </ErrorBoundary>

      {/* 2D Base Village Plaza & DJ Booth HUD */}
      {isResortZone(zoneId) && <BaseVillageHUD />}

      {/* 2D Legendary Yeti Shoulder Mount & Warning HUD */}
      <YetiHUD />

      {/* Native Gamepad Status & Virtual Touch Joystick / Action Controls */}
      <GamepadManager />

      {/* Pro Trick Battle (S-N-O-W / HORSE Challenge) */}
      <TrickBattleManager />

      {/* 2D Cinema 8K Pro Drone Follow-Cam & Film Studio HUD */}
      <FilmStudioHUD />

      {/* 2D Alpine Rescue Dog Breed Selector & Interaction HUD */}
      <RescueDogHUD />

      {/* 2D Olympic K-185 Ski Jump Scorecard & Wingsuit HUD */}
      <SkiJumpHUD />

      {/* 2D Custom Board Deck Art & Sticker Slap Studio HUD */}
      <DeckArtStudioHUD />

      {/* 2D PistenBully 600 Heavy Snowcat Cockpit & Corduroy Grooming HUD */}
      <SnowcatHUD />

      {/* 2D Category 5 Blizzard Goggle Squeegee & BCA Avalanche Transceiver HUD */}
      <BlizzardBeaconHUD />

      {/* 2D Pilotable Eurocopter B3 Helicopter Avionics & Airlift Mission HUD */}
      <HelicopterCockpitHUD />

      {/* 2D Freeride Train Drafting & Tandem High-Five HUD */}
      <FreerideTrainHUD />

      {/* 2D Real-Time Eurorack Modular Synthesizer HUD */}
      <ModularSynthHUD />

      {/* 2D High-Alpine Yurt Refuge & Tuning Bench HUD */}
      <AlpineRefugeHUD />

      {/* 2D Avalanche Mitigation Ammo & Avalauncher HUD */}
      <AvalancheMitigationHUD />

      {/* 2D Spring Pond Skimming Speed & Scoring HUD */}
      <PondSkimHUD />

      {/* 2D PistenBully ParkBuilder Terrain Shaper HUD */}
      <ParkBuilderHUD />

      {/* 2D Alpine Sailplane Glider Avionics HUD */}
      <GliderCockpitHUD />

      {/* 2D Ghost Duel Split Delta & Photo-Finish HUD */}
      <GhostDuelHUD />

      {/* 2D Cliffside Portaledge Bivouac HUD */}
      <PortaledgeHUD
        isNear={typeof window !== 'undefined' ? Boolean(window.nearPortaledge) : false}
        inBivouac={inBivouac}
        stoveActive={true}
        onPlunge={() => {
          soundEngine.playWhoosh?.();
          if (typeof window !== 'undefined' && window.addPoints) window.addPoints(3500);
        }}
      />

      {/* 2D Speedwing Paraglider Telemetry HUD */}
      <SpeedwingHUD
        isDeployed={speedwingDeployed}
        speedKmh={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 65) : 65}
        onToggle={() => {
          setSpeedwingDeployed((prev) => {
            const next = !prev;
            if (typeof window !== 'undefined') window.isSpeedwingActive = next;
            return next;
          });
        }}
      />

      {/* 2D Natural Selection Tour Broadcast Lower Thirds & Multi-Platform Social Export Studio */}
      <NaturalSelectionHUD
        isInVenue={typeof window !== 'undefined' ? Boolean(window.isInNSTVenue) : false}
        score={typeof window !== 'undefined' && window.playerScore ? (window.playerScore / 1000).toFixed(1) : 94.5}
        speedKmh={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 74) : 74}
        trickName={typeof window !== 'undefined' && window.playerCurrentTrick ? window.playerCurrentTrick : "Backside Rodeo 720"}
      />

      {/* 2D Glacial Crevasse Climbing HUD */}
      <CrevasseClimbHUD
        inChasm={typeof window !== 'undefined' ? Boolean(window.inGlacialCrevasse) : false}
        depth={typeof window !== 'undefined' && window.crevasseState ? window.crevasseState.depth : 16}
        stamina={typeof window !== 'undefined' && window.crevasseState ? window.crevasseState.stamina : 100}
      />

      {/* 2D Decades Time Warp Era Selector HUD */}
      <DecadesTimeWarpHUD
        currentEra={currentEra}
        onSelectEra={(idx) => {
          const era = DECADE_ERAS[idx];
          setCurrentEra(era);
          if (typeof window !== 'undefined') {
            window.currentSnowboardEra = era;
            const canvas = document.querySelector('canvas');
            if (canvas) canvas.style.filter = era.filter;
          }
        }}
      />

      {/* 2D Canine Search Trials HUD */}
      <CanineTrialsHUD
        dogBreed={typeof window !== 'undefined' && window.activeDogBreed ? window.activeDogBreed.replace(/_/g, ' ').toUpperCase() : 'SAINT BERNARD'}
        command={typeof window !== 'undefined' && window.canineCommand ? window.canineCommand.toUpperCase() : 'HEEL'}
        foundRelics={foundRelics}
      />

      {/* 2D Torchlight Descent & Parachute Flare HUD */}
      <TorchlightHUD
        isTorchActive={isTorchActive}
        onToggleTorch={() => {
          setIsTorchActive((prev) => {
            const next = !prev;
            if (next) soundEngine.playTorchRoar(2.0);
            if (typeof window !== 'undefined') window.isTorchActive = next;
            return next;
          });
        }}
        onLaunchFlare={() => {
          soundEngine.playFlareGunLaunch();
        }}
      />

      {/* 2D Helicopter Heavy-Lift Sling-Load HUD */}
      <HeliSlingHUD
        isHooked={heliSlingHooked}
        cargoType={heliSlingCargo}
        onToggleHook={() => {
          setHeliSlingHooked((prev) => {
            const next = !prev;
            soundEngine.playCarabinerSnap?.();
            soundEngine.playSlingCableStrain?.();
            if (typeof window !== 'undefined') {
              window.heliHasSlingCargo = next;
              window.heliSlingType = next ? heliSlingCargo : 'NONE';
            }
            return next;
          });
        }}
        onCycleCargo={() => {
          setHeliSlingCargo((prev) => (prev === 'SNOWCAT' ? 'SNOWMOBILE' : 'SNOWCAT'));
        }}
      />

      {/* 2D High-Alpine Wildlife Safari Telephoto Viewfinder HUD */}
      <WildlifePhotoHUD
        playerPos={typeof window !== 'undefined' && window.playerWorldPos ? new THREE.Vector3(window.playerWorldPos.x, window.playerWorldPos.y, window.playerWorldPos.z) : null}
        onPhotoSave={(photo) => setSavedPhotos((prev) => [...prev, photo])}
      />

      {/* 2D Backcountry Avalanche Beacon & Carbon Probe Search HUD */}
      <BeaconSearchHUD
        isSearching={isBeaconSearching}
        onToggleSearch={() => setIsBeaconSearching((prev) => !prev)}
      />

      {/* 2D In-Game Icebreaker Social Hub Smartphone Interface */}
      <IcebreakerHub />

      {/* 2D BCA Float 32 Avalanche Airbag Pack HUD */}
      <AirbagHUD
        isInflated={isAirbagInflated}
        sluffThreat={typeof window !== 'undefined' && window.sluffCascadeMass ? window.sluffCascadeMass : 25}
        onDeploy={() => {
          setIsAirbagInflated(true);
          if (typeof window !== 'undefined') {
            window.playerAirbagInflated = true;
            if (window.addPoints) window.addPoints(2500);
          }
          soundEngine.playAirbagDetonation?.();
        }}
      />

      {/* 2D Splitboard Touring & Skinning Telemetry HUD */}
      <SplitboardHUD
        isTouring={isSplitboardTouring}
        heelRiser={typeof window !== 'undefined' && window.splitboardTelemetry ? window.splitboardTelemetry.heelRiser : 7}
        heartRate={typeof window !== 'undefined' && window.splitboardTelemetry ? window.splitboardTelemetry.heartRate : 138}
        elevationClimbed={typeof window !== 'undefined' && window.splitboardTelemetry ? window.splitboardTelemetry.elevationClimbed : 42}
        onToggleTouring={() => {
          setIsSplitboardTouring((prev) => {
            const next = !prev;
            if (typeof window !== 'undefined') window.isSplitboardTouring = next;
            return next;
          });
        }}
      />

      {/* 2D Alpine Mountain Ops VHF Radio Dispatch Scanner */}
      <VHFRadioScanner
        onCallHeli={() => {
          setEscortMode('HELICOPTER');
          if (typeof window !== 'undefined') window.escortMode = 'HELICOPTER';
        }}
        onCallGroomer={() => {
          soundEngine.playPop?.();
        }}
        onCallAvalauncher={() => {
          setAvalancheActive(true);
        }}
      />

      {/* 2D Subterranean Glacial Ice Cathedral Acoustics HUD */}
      <IceCathedralHUD inCavern={inIceCathedral} />

      {/* 2D Snowpack Metamorphism 10x Optical Crystal Loupe Field HUD */}
      <SnowCrystalLoupeHUD currentSnowpack={currentSnowpack} />

      {/* 2D Icebreaker Live Community Broadcast Telemetry & Audience Chat */}
      <IcebreakerLiveHUD
        currentSpeed={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 55) : 55}
        currentCombo={typeof window !== 'undefined' ? (window.playerComboMultiplier || 1) : 1}
      />

      {/* 2D Aerial Sky Tramway HUD */}
      <TramwayHUD
        altitude={typeof window !== 'undefined' && window.playerWorldPos ? window.playerWorldPos.y + 2400 : 2840}
        progress={typeof window !== 'undefined' && window.tramProgress !== undefined ? Math.round(window.tramProgress * 100) : 50}
        isBoarded={isTramBoarded}
        onRoof={tramOnRoof}
        onToggleBoard={() => {
          setIsTramBoarded((prev) => {
            const next = !prev;
            if (next) soundEngine.playTramDepartureHorn();
            if (typeof window !== 'undefined') window.isRidingTram = next;
            return next;
          });
        }}
        onToggleRoof={() => setTramOnRoof((p) => !p)}
        onPlunge={() => {
          setIsTramBoarded(false);
          soundEngine.playWhoosh?.();
          if (typeof window !== 'undefined' && window.addPoints) window.addPoints(4000);
        }}
      />

      {/* 2D Multi-Platform Video Clip Studio (Icebreaker Pro Reel Editor) */}
      <IcebreakerReelStudio
        isOpen={showReelStudio}
        onClose={() => setShowReelStudio(false)}
        playerSpeed={typeof window !== 'undefined' ? (window.playerCurrentSpeed || 70) : 70}
        comboScore={typeof window !== 'undefined' ? (window.playerScore || 18500) : 18500}
      />

      {/* 2D Base Chalet Hot-Wax Bench & Board Shape Lab HUD */}
      <WorkshopHUD
        isOpen={showWorkshop}
        onClose={() => setShowWorkshop(false)}
      />

      {/* 2D Settings & Alpine K-9 Breed Selector Modal */}
      {showSettingsModal && (
        <SettingsModal
          onClose={() => setShowSettingsModal(false)}
          settings={{ autoRecordTricks: true, autoRecordWipeouts: true, quality: '1080p' }}
        />
      )}

      {/* Apple Guideline 5.1.2(i) Prior AI Disclosure & Consent */}
      <AIConsentModal />

      {/* 2D Alpine Meteorology & Live Storm Front HUD */}
      <MeteorologyHUD />

      {/* 2D Mt. Baker Banked Slalom HUD */}
      <BankedSlalomHUD />

      {/* 2D Heli-Op Matrix Peak Drop Selector HUD */}
      <HeliDropHUD
        isOpen={showHeliDropModal}
        onClose={() => setShowHeliDropModal(false)}
        onDropSuccess={(peak) => {
          setShowHeliDropModal(false);
          if (typeof window !== 'undefined' && window.addPoints) window.addPoints(5000);
        }}
      />

      {/* 2D Freeride World Tour (FWT) Championship HUD */}
      <FWTHUD
        isOpen={showFWTHUD}
        onClose={() => setShowFWTHUD(false)}
      />

      {/* 2D Alpine Dog Academy & Tactical Gear HUD */}
      <CanineAcademyHUD
        isOpen={showDogAcademy}
        onClose={() => setShowDogAcademy(false)}
      />

      {/* 2D Hakuba Heli-Lodge & Geothermal Onsen HUD */}
      <BackcountryLodgeHUD
        isOpen={showLodgeModal}
        onClose={() => setShowLodgeModal(false)}
      />

      {/* 2D X Games Aspen SuperPipe & Stadium HUD */}
      <XGamesHUD
        isOpen={showXGamesModal}
        onClose={() => setShowXGamesModal(false)}
      />

      {/* 2D Alpine Technical Rope Rescue & Z-Pulley HUD */}
      <RopeRescueHUD
        isOpen={showRopeModal}
        onClose={() => setShowRopeModal(false)}
      />

      {/* 2D AMGA Mountain Guide Operations & Payouts HUD */}
      <MountainGuideHUD
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
      />

      {/* 2D Alpine Air Ambulance & Medevac Hoist HUD */}
      <MedevacHUD
        isOpen={showMedevacModal}
        onClose={() => setShowMedevacModal(false)}
      />

      {/* 2D Autonomous AI Cinema Chase Drone Controller HUD */}
      <CinemaDroneHUD
        isOpen={showDroneModal}
        onClose={() => setShowDroneModal(false)}
      />

      {/* Universal Travel Fast-Forward & Skip Controller ("Flash-to-Arrival") */}
      <TransitSkipController />

      {/* 2D Glacier Ski-Plane Departure & Flight HUD */}
      <SkiPlaneHUD
        isOpen={showSkiPlaneModal}
        onClose={() => setShowSkiPlaneModal(false)}
      />

      {/* 2D Alpine Cogwheel Mountain Railway HUD */}
      <CogwheelRailwayHUD
        isOpen={showCogwheelModal}
        onClose={() => setShowCogwheelModal(false)}
      />

      {/* 2D Global Expedition Ski-Port & Passport Lounge HUD */}
      <GlobalSkiPortHUD
        isOpen={showSkiPortModal}
        onClose={() => setShowSkiPortModal(false)}
        onSelectDestination={(destId) => {
          handleSelectZone(destId);
          setShowSkiPortModal(false);
        }}
      />

      {/* 2D Snow Pit & Stratigraphy Lab HUD */}
      <SnowPitHUD
        isOpen={showSnowPitModal}
        onClose={() => setShowSnowPitModal(false)}
      />

      {/* 2D Alpine K-9 Skijoring Voice Commands HUD */}
      <SkijoringHUD
        isHarnessed={isSkijoringHarnessed}
        onToggleHarness={() => setIsSkijoringHarnessed((p) => !p)}
        teamSize={skijoringTeamSize}
        onCycleTeam={() => setSkijoringTeamSize((s) => (s === 1 ? 2 : (s === 2 ? 4 : 1)))}
      />

      {/* 2D Red Bull Ultra-Natural Spine Sculptor HUD */}
      <SpineSculptorHUD
        isOpen={showSpineSculptorModal}
        onClose={() => setShowSpineSculptorModal(false)}
      />

      {/* 2D Winterfest Drone Light Show & Fireworks HUD */}
      <WinterfestHUD
        active={winterfestActive}
        onToggle={() => {
          setWinterfestActive((prev) => {
            const next = !prev;
            if (next) soundEngine.playDroneSwarmChime?.();
            return next;
          });
        }}
        formation={winterfestFormation}
        onSetFormation={(f) => {
          setWinterfestFormation(f);
          soundEngine.playPop?.();
        }}
      />

      {/* 2D Alpine Pro Closet Technical Gear Locker Modal */}
      <AlpineProCloset
        isOpen={showProClosetModal}
        onClose={() => setShowProClosetModal(false)}
      />

      {/* 2D Multi-Day Backcountry Hut-to-Hut Traverse HUD */}
      <BackcountryTraverseHUD isOpen={showTraverseHUD} onToggle={() => setShowTraverseHUD((p) => !p)} />

      {/* 2D Wrist GPS Altimeter & Geocache Tracker HUD */}
      <GeocacheGPSHUD isOpen={showGeocacheHUD} onToggle={() => setShowGeocacheHUD((p) => !p)} />

      {/* 2D Unified Continental Transit & Skip HUD */}
      <ContinentalTransitHUD />

      {/* 2D Ski Patrol Avalauncher Artillery Mortar HUD */}
      <AvalauncherHUD />

      {/* 2D Backcountry Survival & Snow Cave HUD */}
      <BackcountrySurvivalHUD />

      {/* 2D Custom Snowboard Shaper Workshop HUD */}
      <CustomShaperBayHUD />

      {/* 2D Technical Ice Mountaineering & Rappel HUD */}
      <TechnicalIceHUD />

      {/* 2D Alpine Meteorology & Weather Radar HUD */}
      <WeatherRadarHUD />

      {/* 2D Mountain Rescue Utility Snowmobile HUD */}
      <RescueSnowmobileHUD />

      {/* 2D Olympic Pro Invitational Career HUD */}
      <ProInvitationalHUD />

      {/* 2D Synchronized Tandem Freestyle HUD */}
      <SynchroTandemHUD />

      {/* 2D Continental Resort Pass & Outfitter HUD */}
      <ResortEconomyHUD />

      {/* 2D 12m Foil Kite Snowboarding HUD */}
      <KiteSnowboardingHUD />

      {/* 2D Alpine SAR Emergency Dispatch HUD */}
      <SARDispatcherHUD />

      {/* 2D Alpine Refuge Hospitality & Fondue Hearth HUD */}
      <AlpineHutHUD />

      {/* 2D Live Television Broadcast Director HUD */}
      <BroadcastDirectorHUD />

      {/* 2D Speed-Riding Telemetry HUD */}
      <SpeedRidingHUD />

      {/* 2D Mountain Webcams & Morning Snowphone HUD */}
      <MountainWebcamsHUD />

      {/* 2D Technical Splitboard Touring HUD */}
      <TechnicalSplitboardHUD />

      {/* 2D Magnesium Torchlight Descent HUD */}
      <TorchlightHUD />

      {/* 2D Via Ferrata Carabiner & Suspension Bridge HUD */}
      <ViaFerrataHUD />

      {/* 2D Heli-Ski Drop Coordinator & Pilot Comms HUD */}
      <HeliSkiDropHUD />

      {/* 2D Ski Tuning Lab & Edge Beveling HUD */}
      <SkiTuningLabHUD />

      {/* 2D Multi-Rider Pro Shred Train HUD */}
      <ProShredTrainHUD />

      {/* 2D Tyrolean Zipline Canopy Traverse HUD */}
      <TyroleanHUD />

      {/* 2D Alpine Onsen Grotto & Thermal Soak HUD */}
      <AlpineOnsenHUD />

      {/* 2D Sub-Glacial Blue Ice Cavern HUD */}
      <GlacialIceCaveHUD />

      {/* 2D High-Altitude Weather Radiosonde Sounding HUD */}
      <RadiosondeHUD />

      {/* 2D FPV Cine Chase Drone Director HUD */}
      <CineDroneHUD />

      {/* Quick Action Dock on Right Edge */}
      <View style={styles.actionDock}>
        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8', backgroundColor: 'rgba(2, 132, 199, 0.45)' }]} 
          onPress={() => setAppMode('ON_MOUNTAIN')}
        >
          <Text style={styles.dockIcon}>🏔️</Text>
          <Text style={[styles.dockLabel, { color: '#38bdf8' }]}>ON-MOUNTAIN COMPANION</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.dockButton} onPress={() => setShowZonePicker(p => !p)}>
          <Text style={styles.dockIcon}>🌍</Text>
          <Text style={styles.dockLabel}>ZONES [Z]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showBlackMarket && styles.dockButtonActive]} 
          onPress={() => setShowBlackMarket(p => !p)}
        >
          <Text style={styles.dockIcon}>💰</Text>
          <Text style={styles.dockLabel}>BLACK MARKET [M]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, gameMode === 'FREESTYLE' && { borderColor: '#38bdf8', backgroundColor: 'rgba(2, 132, 199, 0.4)' }]} 
          onPress={toggleMode}
        >
          <Text style={styles.dockIcon}>{gameMode === 'RACE' ? '🏁' : '🏂'}</Text>
          <Text style={styles.dockLabel}>{gameMode} [G]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showBuilder && styles.dockButtonActive]} 
          onPress={() => setShowBuilder(p => !p)}
        >
          <Text style={styles.dockIcon}>🔨</Text>
          <Text style={styles.dockLabel}>BUILDER [C]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showCareer && styles.dockButtonActive]} 
          onPress={() => setShowCareer(p => !p)}
        >
          <Text style={styles.dockIcon}>🏆</Text>
          <Text style={styles.dockLabel}>CONTRACTS [J]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, binauralActive && { borderColor: '#22c55e', backgroundColor: 'rgba(34, 197, 94, 0.4)' }]} 
          onPress={toggleBinaural}
        >
          <Text style={styles.dockIcon}>🎧</Text>
          <Text style={styles.dockLabel}>{binauralActive ? 'BINAURAL ON' : 'BINAURAL OFF'} [K]</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.dockButton} onPress={cycleBoard}>
          <Text style={styles.dockIcon}>🏂</Text>
          <Text style={styles.dockLabel}>QUIVER [B]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, isReplayActive && styles.dockButtonActive]} 
          onPress={toggleReplay}
        >
          <Text style={styles.dockIcon}>🎬</Text>
          <Text style={styles.dockLabel}>REPLAY [P]</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.dockButton} onPress={toggleEscort}>
          <Text style={styles.dockIcon}>{escortMode === 'HELICOPTER' ? '🚁' : (escortMode === 'DRONE' ? '🛸' : '🔦')}</Text>
          <Text style={styles.dockLabel}>{escortMode} [H]</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.dockButton} onPress={toggleSky}>
          <Text style={styles.dockIcon}>{skyMode === 'ALPENGLOW' ? '🌄' : (skyMode === 'NIGHT' ? '🌌' : '☀️')}</Text>
          <Text style={styles.dockLabel}>{skyMode} [L]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, avalancheActive && styles.dockButtonActive]} 
          onPress={toggleAvalanche}
        >
          <Text style={styles.dockIcon}>❄️</Text>
          <Text style={styles.dockLabel}>AVALANCHE [V]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, speedwingDeployed && { borderColor: '#06b6d4', backgroundColor: 'rgba(6, 182, 212, 0.4)' }]} 
          onPress={() => {
            setSpeedwingDeployed((prev) => {
              const next = !prev;
              if (typeof window !== 'undefined') window.isSpeedwingActive = next;
              return next;
            });
            soundEngine.playWhoosh?.();
          }}
        >
          <Text style={styles.dockIcon}>🪂</Text>
          <Text style={styles.dockLabel}>SPEEDWING [K]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.dockButton} 
          onPress={() => {
            const nextIdx = (DECADE_ERAS.findIndex(e => e.id === currentEra.id) + 1) % DECADE_ERAS.length;
            const era = DECADE_ERAS[nextIdx];
            setCurrentEra(era);
            soundEngine.playDecadeTheme?.(era.id);
            if (typeof window !== 'undefined') {
              window.currentSnowboardEra = era;
              const canvas = document.querySelector('canvas');
              if (canvas) canvas.style.filter = era.filter;
            }
          }}
        >
          <Text style={styles.dockIcon}>⏳</Text>
          <Text style={styles.dockLabel}>TIME WARP [N]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, isTorchActive && { borderColor: '#fb923c', backgroundColor: 'rgba(251, 146, 60, 0.4)' }]} 
          onPress={() => {
            setIsTorchActive((prev) => {
              const next = !prev;
              if (next) soundEngine.playTorchRoar(2.0);
              if (typeof window !== 'undefined') window.isTorchActive = next;
              return next;
            });
          }}
        >
          <Text style={styles.dockIcon}>🔥</Text>
          <Text style={styles.dockLabel}>TORCH [T]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, isBeaconSearching && { borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.4)' }]} 
          onPress={() => setIsBeaconSearching((prev) => !prev)}
        >
          <Text style={styles.dockIcon}>🚨</Text>
          <Text style={styles.dockLabel}>BEACON [X]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8', backgroundColor: 'rgba(2, 132, 199, 0.25)' }]} 
          onPress={() => {
            // Trigger Tab keypress to toggle Icebreaker smartphone
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
          }}
        >
          <Text style={styles.dockIcon}>🧊</Text>
          <Text style={styles.dockLabel}>ICEBREAKER [TAB]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, isAirbagInflated && { borderColor: '#f97316', backgroundColor: 'rgba(249, 115, 22, 0.4)' }]} 
          onPress={() => {
            if (!isAirbagInflated) {
              setIsAirbagInflated(true);
              if (typeof window !== 'undefined') {
                window.playerAirbagInflated = true;
                if (window.addPoints) window.addPoints(2500);
              }
              soundEngine.playAirbagDetonation?.();
            }
          }}
        >
          <Text style={styles.dockIcon}>🎈</Text>
          <Text style={styles.dockLabel}>{isAirbagInflated ? 'AIRBAG INFLATED' : 'AIRBAG [U]'}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, isSplitboardTouring && { borderColor: '#a855f7', backgroundColor: 'rgba(168, 85, 247, 0.4)' }]} 
          onPress={() => {
            setIsSplitboardTouring((prev) => {
              const next = !prev;
              if (typeof window !== 'undefined') window.isSplitboardTouring = next;
              return next;
            });
          }}
        >
          <Text style={styles.dockIcon}>🎿</Text>
          <Text style={styles.dockLabel}>{isSplitboardTouring ? 'SKINNING ON' : 'SKINNING [O]'}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.dockButton} 
          onPress={() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' }));
          }}
        >
          <Text style={styles.dockIcon}>📻</Text>
          <Text style={styles.dockLabel}>VHF RADIO [R]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.dockButton} 
          onPress={() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { key: 'l' }));
          }}
        >
          <Text style={styles.dockIcon}>🔬</Text>
          <Text style={styles.dockLabel}>LOUPE [L]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, isTramBoarded && { borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.4)' }]} 
          onPress={() => {
            setIsTramBoarded((prev) => {
              const next = !prev;
              if (next) soundEngine.playTramDepartureHorn();
              if (typeof window !== 'undefined') window.isRidingTram = next;
              return next;
            });
          }}
        >
          <Text style={styles.dockIcon}>🚡</Text>
          <Text style={styles.dockLabel}>{isTramBoarded ? 'TRAM BOARDED' : 'TRAM [T]'}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showReelStudio && styles.dockButtonActive]} 
          onPress={() => setShowReelStudio(p => !p)}
        >
          <Text style={styles.dockIcon}>📹</Text>
          <Text style={styles.dockLabel}>REELS STUDIO</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showWorkshop && styles.dockButtonActive]} 
          onPress={() => setShowWorkshop(p => !p)}
        >
          <Text style={styles.dockIcon}>🛠️</Text>
          <Text style={styles.dockLabel}>WAX LAB</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showSettingsModal && styles.dockButtonActive]} 
          onPress={() => setShowSettingsModal(true)}
        >
          <Text style={styles.dockIcon}>⚙️</Text>
          <Text style={styles.dockLabel}>SETTINGS [DOGS]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showBankedSlalomHUD && styles.dockButtonActive]} 
          onPress={() => setShowBankedSlalomHUD(p => !p)}
        >
          <Text style={styles.dockIcon}>🏁</Text>
          <Text style={styles.dockLabel}>SLALOM</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showHeliDropModal && styles.dockButtonActive]} 
          onPress={() => setShowHeliDropModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🚁</Text>
          <Text style={styles.dockLabel}>HELI-DROP</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showFWTHUD && styles.dockButtonActive]} 
          onPress={() => setShowFWTHUD(p => !p)}
        >
          <Text style={styles.dockIcon}>🏆</Text>
          <Text style={styles.dockLabel}>FWT [BEC]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showDogAcademy && styles.dockButtonActive]} 
          onPress={() => setShowDogAcademy(p => !p)}
        >
          <Text style={styles.dockIcon}>🐕‍🦺</Text>
          <Text style={styles.dockLabel}>K-9 ACADEMY</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showLodgeModal && styles.dockButtonActive]} 
          onPress={() => setShowLodgeModal(p => !p)}
        >
          <Text style={styles.dockIcon}>♨️</Text>
          <Text style={styles.dockLabel}>ONSEN LODGE</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showXGamesModal && styles.dockButtonActive]} 
          onPress={() => setShowXGamesModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🏟️</Text>
          <Text style={styles.dockLabel}>X GAMES [PIPE]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showRopeModal && styles.dockButtonActive]} 
          onPress={() => setShowRopeModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🧗</Text>
          <Text style={styles.dockLabel}>ROPE RESCUE</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showGuideModal && styles.dockButtonActive]} 
          onPress={() => setShowGuideModal(p => !p)}
        >
          <Text style={styles.dockIcon}>💵</Text>
          <Text style={styles.dockLabel}>AMGA GUIDE</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showMedevacModal && styles.dockButtonActive]} 
          onPress={() => setShowMedevacModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🚑</Text>
          <Text style={styles.dockLabel}>MEDEVAC</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showDroneModal && styles.dockButtonActive]} 
          onPress={() => setShowDroneModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🚁</Text>
          <Text style={styles.dockLabel}>CINEMA DRONE</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showSkiPlaneModal && styles.dockButtonActive]} 
          onPress={() => setShowSkiPlaneModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🛩️</Text>
          <Text style={styles.dockLabel}>SKI-PLANE</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showCogwheelModal && styles.dockButtonActive]} 
          onPress={() => setShowCogwheelModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🚂</Text>
          <Text style={styles.dockLabel}>COG TRAIN</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showSkiPortModal && styles.dockButtonActive]} 
          onPress={() => setShowSkiPortModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🌐</Text>
          <Text style={styles.dockLabel}>SKI-PORT</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showSnowPitModal && styles.dockButtonActive]} 
          onPress={() => setShowSnowPitModal(p => !p)}
        >
          <Text style={styles.dockIcon}>❄️</Text>
          <Text style={styles.dockLabel}>SNOW PIT</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, isSkijoringHarnessed && { borderColor: '#06b6d4', backgroundColor: 'rgba(6, 182, 212, 0.4)' }]} 
          onPress={() => {
            setIsSkijoringHarnessed((prev) => {
              const next = !prev;
              if (next) soundEngine.playHarnessClink?.();
              if (typeof window !== 'undefined') window.isSkijoringActive = next;
              return next;
            });
          }}
        >
          <Text style={styles.dockIcon}>🐕</Text>
          <Text style={styles.dockLabel}>{isSkijoringHarnessed ? 'SKIJORING ON' : 'SKIJORING'}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showSpineSculptorModal && styles.dockButtonActive]} 
          onPress={() => setShowSpineSculptorModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🪵</Text>
          <Text style={styles.dockLabel}>SCULPTOR</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, winterfestActive && { borderColor: '#ec4899', backgroundColor: 'rgba(236, 72, 153, 0.4)' }]} 
          onPress={() => {
            setWinterfestActive((prev) => {
              const next = !prev;
              if (next) soundEngine.playDroneSwarmChime?.();
              return next;
            });
          }}
        >
          <Text style={styles.dockIcon}>🎆</Text>
          <Text style={styles.dockLabel}>{winterfestActive ? 'WINTERFEST ON' : 'WINTERFEST'}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showProClosetModal && styles.dockButtonActive]} 
          onPress={() => setShowProClosetModal(p => !p)}
        >
          <Text style={styles.dockIcon}>🧥</Text>
          <Text style={styles.dockLabel}>PRO CLOSET</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#eab308' }]} 
          onPress={() => {
            if (typeof window !== 'undefined' && window.takeOverHelicopterAnytime) {
              window.takeOverHelicopterAnytime();
            }
          }}
        >
          <Text style={styles.dockIcon}>🚁</Text>
          <Text style={styles.dockLabel}>PILOT HELI [H]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#06b6d4' }]} 
          onPress={() => {
            if (typeof window !== 'undefined' && window.toggleFilmStudio) {
              window.toggleFilmStudio();
            }
          }}
        >
          <Text style={styles.dockIcon}>🎬</Text>
          <Text style={styles.dockLabel}>FILM STUDIO</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showTraverseHUD && styles.dockButtonActive]} 
          onPress={() => setShowTraverseHUD(p => !p)}
        >
          <Text style={styles.dockIcon}>🧭</Text>
          <Text style={styles.dockLabel}>EXPEDITION</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, showGeocacheHUD && styles.dockButtonActive]} 
          onPress={() => setShowGeocacheHUD(p => !p)}
        >
          <Text style={styles.dockIcon}>📦</Text>
          <Text style={styles.dockLabel}>GEOCACHE GPS</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8' }]} 
          onPress={() => {
            if (typeof window !== 'undefined' && window.startTransit) {
              window.startTransit('train', 4);
            }
          }}
        >
          <Text style={styles.dockIcon}>🚂</Text>
          <Text style={styles.dockLabel}>COG TRANSIT</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#ea580c' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.isAvalauncherActive = !window.isAvalauncherActive;
            }
          }}
        >
          <Text style={styles.dockIcon}>🎯</Text>
          <Text style={styles.dockLabel}>AVALAUNCHER</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#22c55e' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>⛺</Text>
          <Text style={styles.dockLabel}>BIVOUAC [B]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#f59e0b' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'u' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🪵</Text>
          <Text style={styles.dockLabel}>SHAPER BAY [U]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🧗</Text>
          <Text style={styles.dockLabel}>RAPPEL [R]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#06b6d4' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>📡</Text>
          <Text style={styles.dockLabel}>RADAR [M]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#ef4444' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'j' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🛷</Text>
          <Text style={styles.dockLabel}>RESCUE SLED [J]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#eab308' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'i' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🥇</Text>
          <Text style={styles.dockLabel}>OLYMPIC [I]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#22c55e' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'y' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>👥</Text>
          <Text style={styles.dockLabel}>SYNCHRO [Y]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>💳</Text>
          <Text style={styles.dockLabel}>RESORT PASS [P]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#ea580c' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🪁</Text>
          <Text style={styles.dockLabel}>FOIL KITE [K]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#ef4444' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🚨</Text>
          <Text style={styles.dockLabel}>SAR 911 [R]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#f59e0b' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🫕</Text>
          <Text style={styles.dockLabel}>REFUGE [H]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#ec4899' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'v' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>📺</Text>
          <Text style={styles.dockLabel}>BROADCAST [V]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8' }]} 
          onPress={() => {
            if (typeof window !== 'undefined' && window.triggerGlacialCalving) {
              window.triggerGlacialCalving();
            }
          }}
        >
          <Text style={styles.dockIcon}>🧊</Text>
          <Text style={styles.dockLabel}>SÉRAC CALVE</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#ef4444' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🦅</Text>
          <Text style={styles.dockLabel}>SPEED-WING [F]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#0284c7' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>📹</Text>
          <Text style={styles.dockLabel}>WEBCAMS [W]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#a855f7' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 't' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🎿</Text>
          <Text style={styles.dockLabel}>SPLITBOARD [T]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#f97316' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'l' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🔥</Text>
          <Text style={styles.dockLabel}>TORCH [L]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'e' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🧗</Text>
          <Text style={styles.dockLabel}>VIA FERRATA [E]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#eab308' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🚁</Text>
          <Text style={styles.dockLabel}>HELI LZ [H]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#10b981' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'u' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🛠️</Text>
          <Text style={styles.dockLabel}>EDGE TUNE [U]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#ec4899' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🚂</Text>
          <Text style={styles.dockLabel}>SHRED TRAIN [P]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#38bdf8' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'y' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🚡</Text>
          <Text style={styles.dockLabel}>ZIPLINE [Y]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#14b8a6' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'o' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>♨️</Text>
          <Text style={styles.dockLabel}>ONSEN [O]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#0284c7' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🧊</Text>
          <Text style={styles.dockLabel}>ICE CAVE [C]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#f59e0b' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🎈</Text>
          <Text style={styles.dockLabel}>RADIOSONDE [B]</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.dockButton, { borderColor: '#a855f7' }]} 
          onPress={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }));
            }
          }}
        >
          <Text style={styles.dockIcon}>🛸</Text>
          <Text style={styles.dockLabel}>CHASE DRONE [D]</Text>
        </TouchableOpacity>
      </View>

      {/* Worldwide Alpine Destinations Modal Picker (7-Continent Matrix) */}
      {showZonePicker && (
        <View style={styles.modalBackdrop}>
          <View style={styles.pickerModal}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>SELECT GLOBAL FREERIDE DESTINATION</Text>
              <TouchableOpacity onPress={() => setShowZonePicker(false)}>
                <Text style={styles.pickerClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Resort vs Backcountry Category Filter Tabs */}
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 }}>
              {[
                { id: 'ALL', label: 'ALL DESTINATIONS' },
                { id: 'RESORT', label: '🚡 SKI RESORTS (GONDOLA)' },
                { id: 'BACKCOUNTRY', label: '🚁 BACKCOUNTRY (HELI-OP)' }
              ].map(tab => (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => setZoneFilterType(tab.id)}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    paddingHorizontal: 8,
                    borderRadius: 8,
                    backgroundColor: zoneFilterType === tab.id ? '#0284c7' : 'rgba(255,255,255,0.05)',
                    borderWidth: 1,
                    borderColor: zoneFilterType === tab.id ? '#38bdf8' : 'rgba(255,255,255,0.1)',
                    alignItems: 'center'
                  }}
                >
                  <Text style={{
                    color: zoneFilterType === tab.id ? '#fff' : '#94a3b8',
                    fontWeight: '800',
                    fontSize: 11,
                    letterSpacing: 0.5
                  }}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ScrollView style={styles.zoneScroll} showsVerticalScrollIndicator={false}>
              {ALPINE_ZONES.filter(z => zoneFilterType === 'ALL' || z.zoneType === zoneFilterType).map(z => (
                <TouchableOpacity
                  key={z.id}
                  style={[styles.zoneCard, zoneId === z.id && styles.zoneCardActive]}
                  onPress={() => handleSelectZone(z.id)}
                >
                  <View style={styles.zoneCardHeader}>
                    <Text style={[styles.zoneCardContinent, { color: z.zoneType === 'RESORT' ? '#38bdf8' : '#f59e0b' }]}>
                      {z.zoneType === 'RESORT' ? '🚡 RESORT' : '🚁 100% HELI-OP'} • {z.continent}
                    </Text>
                    <Text style={styles.zoneCardElev}>{z.elevation}</Text>
                  </View>
                  <Text style={styles.zoneCardName}>{z.name}</Text>
                  <Text style={styles.zoneCardTagline}>{z.country} • {z.tagline}</Text>
                  <Text style={styles.zoneCardSnow}>{z.snowType} • {z.steepnessRating}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  actionDock: {
    position: 'absolute',
    right: 16,
    top: 90,
    gap: 10,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  dockButton: {
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignItems: 'center',
    minWidth: 90,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  dockButtonActive: {
    backgroundColor: 'rgba(220, 38, 38, 0.92)',
    borderColor: '#fca5a5',
  },
  dockIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  dockLabel: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModal: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    width: '100%',
    maxWidth: 580,
    maxHeight: '80%',
    padding: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  pickerTitle: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.0,
  },
  pickerClose: {
    color: '#94a3b8',
    fontSize: 20,
    fontWeight: '700',
    paddingHorizontal: 8,
  },
  zoneScroll: {
    flexGrow: 0,
  },
  zoneCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  zoneCardActive: {
    backgroundColor: 'rgba(14, 116, 144, 0.4)',
    borderColor: '#38bdf8',
  },
  zoneCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  zoneCardContinent: {
    color: '#38bdf8',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.0,
  },
  zoneCardElev: {
    color: '#eab308',
    fontSize: 11,
    fontWeight: '700',
  },
  zoneCardName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  zoneCardTagline: {
    color: '#cbd5e1',
    fontSize: 12,
    marginTop: 2,
  },
  zoneCardSnow: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 4,
  },
});

