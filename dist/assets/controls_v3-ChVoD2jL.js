console.log("CONTROLS V3 LOADED - ID: NUCLEAR_CHECK_777");
import { state, els, THEMES, SOUNDSCAPES, PRESET_COMBOS } from '../state.js';
import { initAudio, startAudio, stopAudio, updateFrequencies, updateBeatsVolume, updateMasterVolume, updateMasterBalance, updateAtmosMaster, updateSoundscape, registerUICallback, fadeIn, fadeOut, cancelFadeOut, cancelStopAudio, resetAllSoundscapes, isVolumeHigh, playCompletionChime, setAudioMode, getAudioMode, startSweep, stopSweep, startSweepPreset, isSweepActive, isAudioPlaying, SWEEP_PRESETS, updateHarmonicsLevel, toggleSpatialOrbit, updateHapticSync } from '../audio/engine.js';
import { initVisualizer, toggleVisual, setVisualSpeed, setVisualColor, setVisualBrightness, setVisualLogoOpacity, pauseVisuals, resumeVisuals, getVisualizer, isVisualsPaused, preloadVisualizer } from '../visuals/visualizer_lazy.js';
import { startRecording, stopRecording, startExport, cancelExport, updateExportPreview } from '../export/recorder.js';
import { openAuthModal, renderLibraryList } from './auth-controller.js';
import { saveMixToCloud } from '../services/firebase.js';
import { auth, db, registerAuthCallback } from '../services/firebase.js';
import { startSession, stopSession, pauseSession, resumeSession, isSessionPaused, formatTime, getProgress, isSessionActive, DURATION_PRESETS } from '../audio/session-timer.js';
import { startSessionTracking, endSessionTracking, getStats, getWeeklyData, getImpactStats } from '../services/analytics.js';
import { setStoryVolume, setStoryMasterScale, playStory, stopStory as stopCurrentStory, storyState } from '../content/stories.js';
import { setCustomAudioVolume, setCustomAudioMasterScale } from '../content/audio-library.js';
import { initClassical, isClassicalPlaying, stopClassical, onClassicalStateChange, setClassicalMasterScale } from '../content/classical.js';
import { showReflectionPrompt } from './reflection-journal.js';
import { DailyLimitService } from '../services/daily-limit.js';
import { initDJAudio, setDJVolume, setDJPitch, setDJTone, setDJSpeed, triggerOneShot, startLoop, stopLoop, isLoopActive, stopAllLoops, getActiveLoopCount, DJ_SOUNDS } from '../audio/dj-synth.js';
import { goToCheckout, hasPurchasedApp } from '../services/stripe-simple.js';
import { initGallery } from './gallery-modal.js';
import { getReferralCount, shareReferral } from '../services/referral.js';
import { calculateFrequencyFromGoal, parseComplexGoal, findBestStoryForGoal } from '../services/ai-intent-service.js';
import { startPresenceHeartbeat, stopPresenceHeartbeat, subscribeToPresenceCounts, syncPresence } from '../services/presence-service.js';
import { ambientSynth } from '../audio/ambient-synth.js';
import { biometrics } from '../services/biometrics.js';
import { saveFavoriteColor, getLocalFavoriteColors, getSupabase } from '../services/supabase.js';

// ... (existing code)
import { updateTopBarWidth, updateBottomBarWidth } from './resize-panels.js';
import { loadUserPreferences, saveUserPreferences } from '../services/persistence.js?v=NUCLEAR_FIX_V2';

// Global reference for restored prefs to be used during initialization
let restoredPrefs = null;

// Use MultiReplace for multiple chunks? No, I'll use multi_replace tool.
// This block is just for thought process.

// Cursor logic imports removed for inlined UI generation
export function toggleMixerSection(sectionName) {
    const section = document.querySelector(`[data-section="${sectionName}"]`);
    if (section) {
        section.classList.toggle('collapsed');
        const collapsed = section.classList.contains('collapsed');
        const states = JSON.parse(localStorage.getItem('mixerSectionStates') || '{}');
        states[sectionName] = collapsed;
        localStorage.setItem('mixerSectionStates', JSON.stringify(states));
    }
}
window.toggleMixerSection = toggleMixerSection;

export function toggleLeftMenuSection(sectionName) {
    const section = document.querySelector(`#leftPanel [data-section="${sectionName}"]`);
    if (section) {
        section.classList.toggle('collapsed');
        const collapsed = section.classList.contains('collapsed');
        const states = JSON.parse(localStorage.getItem('leftMenuSectionStates') || '{}');
        states[sectionName] = collapsed;
        localStorage.setItem('leftMenuSectionStates', JSON.stringify(states));
    }
}
window.toggleLeftMenuSection = toggleLeftMenuSection;

// NEW: Interface for mindwave.html proxies
window.controls = {
    // Contextual Sync: Open Right Sidebar Visuals Tab and specific panel
    syncSidebar: function(panelId) {
        // Open Right Sidebar
        const rightPanel = document.getElementById('rightPanel');
        if (rightPanel) {
            rightPanel.classList.remove('translate-x-full');
            window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
        }

        // Switch to correct Tab depending on the panel requested
        if (panelId === 'cymaticsPanel') {
            const activeTabBtn = document.querySelector('.tab-pill[onclick*="active"]');
            if (activeTabBtn) activeTabBtn.click();
            else this.switchRightTab('active');
        } else {
            const visualsTabBtn = document.getElementById('tour-visuals-tab') || document.querySelector('.tab-pill[onclick*="visuals"]');
            if (visualsTabBtn) visualsTabBtn.click();
            else this.switchRightTab('visuals');
        }

        // Update panel visibility in Visualizer3D if already active
        const viz = getVisualizer();
        if (viz && viz.updateUIPanels) {
            viz.updateUIPanels();
        }
    },
    toggleGalaxySettings: function(btn) {
        this.syncSidebar('galaxyPanel');
    },
    toggleCyberSettings: function(btn) {
        this.syncSidebar('cyberSettingsPanel');
    },
    toggleMatrixSettings: function(btn) {
        window.controls.syncSidebar('matrixSettingsPanel');
    },
    toggleSnowflakeSettings: function(btn) {
        const panel = document.getElementById('snowflakeSettingsPanel');
        if (panel) panel.classList.toggle('hidden');
    },
    toggleTsunamiSettings: function(btn) {
        const panel = document.getElementById('tsunamiSettingsPanel');
        if (panel) panel.classList.toggle('hidden');
    },
    toggleCymaticsSettings: function(btn) {
        this.switchRightTab('active');
    },
    setMatrixMode: function(mode) {
        const viz = getVisualizer();
        if (viz) {
            viz.matrixConfig.logicMode = mode;
            if (typeof showToast === 'function') showToast(`Matrix Mode: ${mode.toUpperCase()}`, 'info');
            saveUserPreferences({ matrixLogicMode: mode });
        }
    },
    toggleGalaxySun: function() {
        const viz = getVisualizer();
        if (viz && viz.toggleGalaxySunStyle) {
            const next = viz.toggleGalaxySunStyle();
            if (typeof showToast === 'function') showToast(`Sun Style: ${next.toUpperCase()}`, 'info');
            saveUserPreferences({ galaxySunStyle: next });
        }
    },
    resetGalaxySettings: function() {
        const viz = getVisualizer();
        const rx = document.getElementById('galaxySunRX');
        const ry = document.getElementById('galaxySunRY');
        const rz = document.getElementById('galaxySunRZ');
        
        // Reset Logic: Return to natural bio-resonance defaults
        if (rx) rx.value = 0;
        if (ry) ry.value = 0.5;
        if (rz) rz.value = 0;
        
        if (viz) {
            viz.sunRotationSpeedX = 0;
            viz.sunRotationSpeedY = 0.5;
            viz.sunRotationSpeedZ = 0;
            if (typeof showToast === 'function') showToast('Galaxy Sun Reset', 'info');
        }
    },
    switchRightTab: function(targetId, btn) {
        const panel = document.getElementById('rightPanel');
        if (!panel) return;
        
        // Find all buttons inside rightPanel's tabs container (both .tab-pill and .global-tab-btn)
        const tabs = panel.querySelectorAll('.tab-pill, .global-tab-btn');
        tabs.forEach(t => t.classList.remove('active'));
        
        if (btn) {
            btn.classList.add('active');
        } else {
            // Find a button that matches targetId (case-insensitive and removing common prefixes/suffixes)
            const cleanTarget = targetId.toLowerCase().replace('tab-', '').replace('right-', '');
            const found = Array.from(tabs).find(t => {
                const text = t.innerText.toLowerCase();
                const onclickAttr = (t.getAttribute('onclick') || '').toLowerCase();
                return text.includes(cleanTarget) || onclickAttr.includes(targetId.toLowerCase());
            });
            if (found) found.classList.add('active');
        }
        
        // Clean targetId for comparison: strip any 'tab-' or 'right-' prefix
        const cleanId = targetId.replace('right-', '').replace('tab-', '');
        
        // Update Panels
        const panels = panel.querySelectorAll('.tab-panel');
        panels.forEach(p => {
            const cleanPanelId = p.id.replace('right-', '').replace('tab-', '');
            // Support atmosphere vs atmos alias mapping
            const isMatch = p.id === targetId || 
                            cleanPanelId === cleanId || 
                            (cleanId === 'atmos' && cleanPanelId === 'atmosphere') ||
                            (cleanId === 'atmosphere' && cleanPanelId === 'atmos');
            
            if (isMatch) {
                p.classList.remove('hidden');
                p.classList.add('active');
            } else {
                p.classList.add('hidden');
                p.classList.remove('active');
            }
        });
        
        // Special context hook
        if (cleanId === 'visuals' || cleanId === 'tab-visuals') {
            if (typeof syncActiveModePanels === 'function') syncActiveModePanels();
            if (typeof window.updateActiveTabContext === 'function') {
                window.updateActiveTabContext();
            }
        }
        
        // Persistence
        try {
            localStorage.setItem('mindwave_tab_right', targetId);
        } catch (e) {}

        // Re-bind or trigger resize for dynamic components if needed
        window.dispatchEvent(new CustomEvent('mw-tab-switched', { detail: { side: 'right', tabId: targetId } }));
        if (typeof initEditableValueDisplays === 'function') initEditableValueDisplays();
        console.log(`[Sensory Hub] Switched to ${targetId.toUpperCase()} tab`);
    },
    switchLeftTab: function(targetId, btn) {
        const panel = document.getElementById('leftPanel');
        if (!panel) return;
        
        // Find all buttons inside leftPanel's tabs container (both .tab-pill and .global-tab-btn)
        const tabs = panel.querySelectorAll('.tab-pill, .global-tab-btn');
        tabs.forEach(t => t.classList.remove('active'));
        
        if (btn) {
            btn.classList.add('active');
        } else {
            // Find a button that matches targetId (case-insensitive and removing common prefixes/suffixes)
            const cleanTarget = targetId.toLowerCase().replace('tab-', '').replace('left-', '');
            const found = Array.from(tabs).find(t => {
                const text = t.innerText.toLowerCase();
                const onclickAttr = (t.getAttribute('onclick') || '').toLowerCase();
                return text.includes(cleanTarget) || onclickAttr.includes(targetId.toLowerCase());
            });
            if (found) found.classList.add('active');
        }
        
        // Clean targetId for comparison: strip any 'tab-' or 'left-tab-' prefix
        const cleanId = targetId.replace('left-tab-', '').replace('tab-', '');
        
        // Update Panels
        const panels = panel.querySelectorAll('.tab-panel');
        panels.forEach(p => {
            const cleanPanelId = p.id.replace('left-tab-', '').replace('tab-', '');
            if (p.id === targetId || cleanPanelId === cleanId) {
                p.classList.remove('hidden');
                p.classList.add('active');
            } else {
                p.classList.add('hidden');
                p.classList.remove('active');
            }
        });
        
        // Persistence
        try {
            localStorage.setItem('mindwave_tab_left', targetId);
        } catch (e) {}

        if (cleanId === 'favorites') {
            try { if (typeof renderFavorites === 'function') renderFavorites(); } catch (e) {}
        }

        // Re-bind or trigger resize for dynamic components if needed
        window.dispatchEvent(new CustomEvent('mw-tab-switched', { detail: { side: 'left', tabId: targetId } }));
        if (typeof initEditableValueDisplays === 'function') initEditableValueDisplays();
        console.log(`[Left Panel] Switched to ${targetId.toUpperCase()}`);
    },
    setVisualBrightness: (val) => {
        const num = parseFloat(val);
        if (Number.isFinite(num)) setVisualBrightness(num);
    },
    setIntensity: (val) => {
        const num = parseFloat(val);
        if (Number.isFinite(num)) setVisualBrightness(num);
    }
};

// Unified Global Registration for mindwave-beta.html integration
window.switchLeftTab = window.controls.switchLeftTab;
window.switchRightTab = window.controls.switchRightTab;
window.toggleGalaxySettings = window.controls.toggleGalaxySettings;
window.toggleCyberSettings = window.controls.toggleCyberSettings;
window.toggleMatrixSettings = window.controls.toggleMatrixSettings;
window.toggleGalaxySun = window.controls.toggleGalaxySun;
window.resetGalaxySettings = window.controls.resetGalaxySettings;
window.toggleSnowflakeSettings = window.controls.toggleSnowflakeSettings;
window.toggleTsunamiSettings = window.controls.toggleTsunamiSettings;
window.toggleCymaticsSettings = window.controls.toggleCymaticsSettings;
window.setMatrixMode = window.controls.setMatrixMode;
window.setVisualBrightness = setVisualBrightness;
window.setVisualIntensity = setVisualBrightness;

// Activate any pending tabs queued before controls loaded
setTimeout(() => {
    if (window._pendingLeftTab) {
        const btn = document.querySelector(`#leftPanel .tab-pill[onclick*="${window._pendingLeftTab}"]`);
        window.controls.switchLeftTab(window._pendingLeftTab, btn);
        delete window._pendingLeftTab;
    }
    if (window._pendingRightTab) {
        const btn = document.querySelector(`#rightPanel .tab-pill[onclick*="${window._pendingRightTab}"]`);
        window.controls.switchRightTab(window._pendingRightTab, btn);
        delete window._pendingRightTab;
    }
}, 50);


export function syncActiveModePanels(activeModesInput) {
    const viz = (typeof getVisualizer === 'function') ? getVisualizer() : (window.getVisualizer ? window.getVisualizer() : null);
    let activeModes;
    if (activeModesInput) {
        activeModes = activeModesInput instanceof Set ? activeModesInput : new Set(activeModesInput);
    } else if (viz && viz.activeModes) {
        activeModes = viz.activeModes;
    } else {
        activeModes = new Set(['snowflake', 'matrix', 'waves', 'tsunami']);
    }

    // Core visual buttons mapping
    const buttons = [
        { id: 'sphereBtn', mode: 'sphere' },
        { id: 'cubeBtn', mode: 'box' },
        { id: 'dragonBtn', mode: 'dragon' },
        { id: 'galaxyBtn', mode: 'galaxy' },
        { id: 'flowBtn', mode: 'particles' },
        { id: 'lightspeedBtn', mode: 'lightspeed' },
        { id: 'lavaBtn', mode: 'lava' },
        { id: 'fireplaceBtn', mode: 'fireplace' },
        { id: 'rainBtn', mode: 'rainforest' },
        { id: 'zenBtn', mode: 'zengarden' },
        { id: 'oceanBtn', mode: 'waves' },
        { id: 'mandalaBtn', mode: 'mandala' },
        { id: 'cyberBtn', mode: 'cyber' },
        { id: 'matrixBtn', mode: 'matrix' },
        { id: 'snowflakeBtn', mode: 'snowflake' },
        { id: 'tsunamiBtn', mode: 'tsunami' },
        { id: 'cymaticsBtn', mode: 'cymatics' }
    ];

    buttons.forEach(({ id, mode: btnMode }) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        const target = (viz && viz.mapMode) ? viz.mapMode(btnMode) : btnMode;
        const isActive = activeModes.has(target) || activeModes.has(btnMode);
        if (isActive) {
            btn.classList.add('active', 'toggle-active');
            btn.classList.remove('toggle-inactive');
        } else {
            btn.classList.remove('active', 'toggle-active');
            btn.classList.add('toggle-inactive');
        }
    });

    // Subpanels & Contextual Wrapper
    const matrixPanel = document.getElementById('matrixSettingsPanel');
    const cyberPanel = document.getElementById('cyberSettingsPanel');
    const galaxyPanel = document.getElementById('galaxySettingsPanel');
    const snowflakePanel = document.getElementById('snowflakeSettingsPanel');
    const tsunamiPanel = document.getElementById('tsunamiSettingsPanel');
    const contextualWrapper = document.getElementById('contextualVisualSettings');

    let anySubPanelVisible = false;

    if (matrixPanel) {
        if (typeof state !== 'undefined' && typeof state.matrixPanelOpen === 'undefined') state.matrixPanelOpen = true;
        const shouldShow = activeModes.has('matrix') && (typeof state === 'undefined' || state.matrixPanelOpen);
        if (shouldShow) {
            matrixPanel.classList.remove('hidden');
            anySubPanelVisible = true;
        } else {
            matrixPanel.classList.add('hidden');
        }
    }

    if (cyberPanel) {
        if (typeof state !== 'undefined' && typeof state.cyberPanelOpen === 'undefined') state.cyberPanelOpen = true;
        const shouldShow = activeModes.has('cyber') && (typeof state === 'undefined' || state.cyberPanelOpen);
        if (shouldShow) {
            cyberPanel.classList.remove('hidden');
            anySubPanelVisible = true;
        } else {
            cyberPanel.classList.add('hidden');
        }
    }

    if (galaxyPanel) {
        if (typeof state !== 'undefined' && typeof state.galaxyPanelOpen === 'undefined') state.galaxyPanelOpen = true;
        const shouldShow = activeModes.has('galaxy') && (typeof state === 'undefined' || state.galaxyPanelOpen);
        if (shouldShow) {
            galaxyPanel.classList.remove('hidden');
            anySubPanelVisible = true;
        } else {
            galaxyPanel.classList.add('hidden');
        }
    }

    if (snowflakePanel) {
        if (activeModes.has('snowflake')) {
            snowflakePanel.classList.remove('hidden');
            anySubPanelVisible = true;
        } else {
            snowflakePanel.classList.add('hidden');
        }
    }

    if (tsunamiPanel) {
        if (activeModes.has('tsunami')) {
            tsunamiPanel.classList.remove('hidden');
            anySubPanelVisible = true;
        } else {
            tsunamiPanel.classList.add('hidden');
        }
    }

    const flowPanel = document.getElementById('flowSettingsSidebar');
    if (flowPanel) {
        if (activeModes.has('particles')) { flowPanel.classList.remove('hidden'); anySubPanelVisible = true; }
        else { flowPanel.classList.add('hidden'); }
    }

    const lavaPanel = document.getElementById('lavaSettingsSidebar');
    if (lavaPanel) {
        if (activeModes.has('lava')) { lavaPanel.classList.remove('hidden'); anySubPanelVisible = true; }
        else { lavaPanel.classList.add('hidden'); }
    }

    const rainPanel = document.getElementById('rainSettingsSidebar');
    if (rainPanel) {
        if (activeModes.has('rainforest')) { rainPanel.classList.remove('hidden'); anySubPanelVisible = true; }
        else { rainPanel.classList.add('hidden'); }
    }

    const zenPanel = document.getElementById('zenSettingsSidebar');
    if (zenPanel) {
        if (activeModes.has('zengarden')) { zenPanel.classList.remove('hidden'); anySubPanelVisible = true; }
        else { zenPanel.classList.add('hidden'); }
    }

    const oceanPanel = document.getElementById('oceanSettingsSidebar');
    if (oceanPanel) {
        if (activeModes.has('ocean') || activeModes.has('waves')) { oceanPanel.classList.remove('hidden'); anySubPanelVisible = true; }
        else { oceanPanel.classList.add('hidden'); }
    }

    if (contextualWrapper) {
        if (anySubPanelVisible) {
            contextualWrapper.classList.remove('hidden');
        } else {
            contextualWrapper.classList.add('hidden');
        }
    }
}
window.syncActiveModePanels = syncActiveModePanels;

// NEW: Global UI Sync Listener for Visual Modes
window.addEventListener('mindwave:visual-mode-sync', (e) => {
    if (!e.detail || !e.detail.activeModes) return;
    syncActiveModePanels(e.detail.activeModes);
});



export function updateDockScaling() {
    const width = window.innerWidth;
    const footer = document.getElementById('bottomControlBar');

    if (!footer) return;

    // Output CSS variables based on screen width instead of using transform: scale()
    // This allows children to elegantly rearrange instead of becoming unreadable ants
    let dockGap = '16px';
    let btnSize = '56px';
    let iconSize = '24px';
    let auxBtnSize = '36px';
    let auxIconSize = '14px';

    if (width < 600) {
        dockGap = '8px';
        btnSize = '42px';
        iconSize = '20px';
        auxBtnSize = '32px';
        auxIconSize = '12px';
    } else if (width < 900) {
        dockGap = '12px';
        btnSize = '48px';
        iconSize = '22px';
        auxBtnSize = '34px';
        auxIconSize = '13px';
    }

    footer.style.setProperty('--dock-gap', dockGap);
    footer.style.setProperty('--dock-btn-size', btnSize);
    footer.style.setProperty('--dock-icon-size', iconSize);
    footer.style.setProperty('--aux-btn-size', auxBtnSize);
    footer.style.setProperty('--aux-icon-size', auxIconSize);
    
    // Clear legacy transform logic
    footer.style.transform = 'none';

    console.log(`[Resizing] Dock CSS vars updated for width ${width}`);
}
window.updateDockScaling = updateDockScaling;

export function setupUI() {
    console.log('[Controls] setupUI CALLED');
    // Populate els (DOM Element References)
    els.playBtn = document.getElementById('playBtn');
    els.playIcon = document.getElementById('playIcon');
    els.pauseIcon = document.getElementById('pauseIcon');
    els.baseSlider = document.getElementById('baseSlider');
    els.beatSlider = document.getElementById('beatSlider');
    els.volSlider = document.getElementById('volSlider');
    els.masterVolSlider = document.getElementById('masterVolSlider');
    els.atmosMasterSlider = document.getElementById('atmosMasterSlider');
    els.baseValue = document.getElementById('baseValue');
    els.beatValue = document.getElementById('beatValue');
    els.volValue = document.getElementById('volValue');
    els.masterVolValue = document.getElementById('masterVolValue');
    els.atmosMasterValue = document.getElementById('atmosMasterValue');
    els.balanceSlider = document.getElementById('balanceSlider');
    els.balanceValue = document.getElementById('balanceValue');
    els.mouseInfluenceSlider = document.getElementById('mouseInfluenceSlider');
    els.mouseInfluenceValue = document.getElementById('mouseInfluenceValue');
    els.presetButtons = document.querySelectorAll('.preset-btn');
    els.soundscapeContainer = document.getElementById('soundscapeContainer');
    els.canvas = document.getElementById('visualizer');
    els.canvas = document.getElementById('visualizer');
    els.themeBtn = document.getElementById('themeBtn');
    els.galleryBtn = document.getElementById('galleryBtn');
    els.visualSpeedSlider = document.getElementById('visualSpeedSlider');
    els.globalDimmerSlider = document.getElementById('globalDimmerSlider');
    els.dimmerValue = document.getElementById('dimmerValue');
    els.dimmerOverlay = document.getElementById('dimmerOverlay');
    els.speedValue = document.getElementById('speedValue');
    els.speedSliderContainer = document.getElementById('speedSliderContainer'); // Container for opacity
    els.visualSyncBtn = document.getElementById('visualSyncBtn');
    els.visualColorPicker = document.getElementById('visualColorPicker');
    els.randomColorBtn = document.getElementById('randomColorBtn');
    els.prevColorBtn = document.getElementById('prevColorBtn');
    els.saveColorBtn = document.getElementById('saveColorBtn');
    els.vibrationToggleBtn = document.getElementById('vibrationToggleBtn');
    els.colorPreview = document.getElementById('colorPreview');
    els.profileBtn = document.getElementById('profileBtn');
    els.recordBtn = document.getElementById('recordBtn');
    els.videoModal = document.getElementById('videoModal');
    els.playbackVideo = document.getElementById('playbackVideo');
    els.videoToggleBtn = document.getElementById('videoToggleBtn');
    els.snapshotBtn = document.getElementById('snapshotBtn');
    els.visualRecordBtn = document.getElementById('visualRecordBtn');
    els.saveMixBtn = document.getElementById('saveMixBtn');
    els.spatialOrbitToggleBtn = document.getElementById('spatialOrbitToggleBtn');
    els.spatialGyroToggleBtn = document.getElementById('spatialGyroToggleBtn');
    els.historyBtn = document.getElementById('historyBtn');
    els.journeyBtn = document.getElementById('journeyBtn');
    els.libraryPanel = document.getElementById('libraryPanel');
    els.libraryList = document.getElementById('libraryList');
    els.hapticSyncToggle = document.getElementById('hapticSyncToggle');

    // Button Labels
    els.audioLabel = document.getElementById('audioLabel');
    els.sessionLabel = document.getElementById('sessionLabel');
    els.visualsLabel = document.getElementById('visualsLabel');

    // Sidebar & Layout Elements
    els.leftPanel = document.getElementById('leftPanel');
    els.rightPanel = document.getElementById('rightPanel');
    els.leftToggle = document.getElementById('leftToggle');
    els.rightToggle = document.getElementById('rightToggle');
    els.leftToggle = document.getElementById('leftToggle');
    els.rightToggle = document.getElementById('rightToggle');
    els.closeLeftBtn = document.getElementById('closeLeftBtn');
    els.disclaimerBackBtn = document.getElementById('disclaimerBackBtn'); // NEW Back Button
    els.closeRightBtn = document.getElementById('closeRightBtn');

    // Visual Mode Buttons
    els.sphereBtn = document.getElementById('sphereBtn');
    els.cubeBtn = document.getElementById('cubeBtn');
    els.dragonBtn = document.getElementById('dragonBtn');
    els.galaxyBtn = document.getElementById('galaxyBtn');
    els.flowBtn = document.getElementById('flowBtn');
    els.lightspeedBtn = document.getElementById('lightspeedBtn');
    els.lavaBtn = document.getElementById('lavaBtn');
    els.fireplaceBtn = document.getElementById('fireplaceBtn');
    els.rainBtn = document.getElementById('rainBtn');
    els.zenBtn = document.getElementById('zenBtn');
    els.oceanBtn = document.getElementById('oceanBtn');
    els.mandalaBtn = document.getElementById('mandalaBtn');
    els.cyberBtn = document.getElementById('cyberBtn');
    els.matrixBtn = document.getElementById('matrixBtn');
    els.snowflakeBtn = document.getElementById('snowflakeBtn');
    els.tsunamiBtn = document.getElementById('tsunamiBtn');
    els.oceanBtn = document.getElementById('oceanBtn'); // New ID for island/waves
    els.cymaticsBtn = document.getElementById('cymaticsBtn'); // Now Fractal Patterns
    
    els.cymaticsRainbowToggle = document.getElementById('cymaticsRainbowToggle');

    const stopAllCymaticsBtn = document.getElementById('stopAllCymaticsBtn');
    if (stopAllCymaticsBtn) {
        stopAllCymaticsBtn.addEventListener('click', () => {
            const viz = window.getVisualizer ? window.getVisualizer() : null;
            if (viz) {
                viz.activeModes.delete('cymatics');
                if (viz.activeModes.size === 0) {
                    // Fallback to particles so the screen doesn't just go black
                    if (window.setVisualMode) window.setVisualMode('particles', null, true);
                    else {
                        viz.activeModes.add('particles');
                        viz.updateVisibility();
                    }
                } else {
                    viz.updateVisibility();
                }
                
                // Deselect all active cymatics buttons in UI
                document.querySelectorAll('.cymatic-btn').forEach(b => {
                    b.classList.remove('border-cyan-400', 'shadow-[0_0_15px_rgba(34,211,238,0.4)]');
                    b.classList.add('border-white/10');
                });
            }
        });
    }


    // Cymatics / Galaxy / Matrix Controls
    els.cymaticPrevBtn = document.getElementById('cymaticPrevBtn');
    els.cymaticNextBtn = document.getElementById('cymaticNextBtn');
    els.cymaticsAutoRotate = document.getElementById('cymaticsAutoRotate');

    els.matrixTextInput = document.getElementById('matrixTextInput');
    els.matrixVibrationToggle = document.getElementById('matrixVibrationToggle');

    els.galaxySunRX = document.getElementById('galaxySunRX');
    els.galaxySunRY = document.getElementById('galaxySunRY');
    els.galaxySunRZ = document.getElementById('galaxySunRZ');
    els.statusIndicator = document.getElementById('statusIndicator');
    els.aiPrompt = document.getElementById('aiPrompt');
    els.lockUIBtn = document.getElementById('lockUIBtn');
    els.lockIcon = document.getElementById('lockIcon');
    els.unlockIcon = document.getElementById('unlockIcon');
    els.visualDock = document.getElementById('visualDock');
    els.saveModal = document.getElementById('saveModal');
    els.saveNameInput = document.getElementById('saveNameInput');
    els.cancelSaveBtn = document.getElementById('cancelSaveBtn');
    els.confirmSaveBtn = document.getElementById('confirmSaveBtn');
    els.loopCountInput = document.getElementById('loopCountInput');
    els.formatSelect = document.getElementById('formatSelect');
    els.loopDurationDisplay = document.getElementById('loopDurationDisplay');
    els.durationText = document.getElementById('durationText');
    els.sizeText = document.getElementById('sizeText');
    els.modalDlBtn = document.getElementById('modalDlBtn');
    els.quickExportBtn = document.getElementById('quickExportBtn');
    els.loopProcessing = document.getElementById('loopProcessing');
    els.progressStep = document.getElementById('progressStep');
    els.progressDetail = document.getElementById('progressDetail');
    els.progressFill = document.getElementById('progressFill');
    els.progressPercent = document.getElementById('progressPercent');
    els.progressEta = document.getElementById('progressEta');
    els.cancelExportBtn = document.getElementById('cancelExportBtn');
    els.aiPrompt = document.getElementById('aiPrompt');
    els.statusIndicator = document.getElementById('statusIndicator');
    els.audioOnlyPlayer = document.getElementById('audioOnlyPlayer');

    // INITIAL LAYOUT SYNC:
    // Force immediate calculation before reveal to prevent shift
    updateTopBarWidth();
    updateBottomBarWidth();
    updateDockScaling();


    console.log('[Controls] Initial layout synchronized');
    els.playbackAudio = document.getElementById('playbackAudio');
    els.profileModal = document.getElementById('profileModal');
    els.profileNameInput = document.getElementById('profileNameInput');
    els.saveProfileBtn = document.getElementById('saveProfileBtn');
    els.profileAvatarBig = document.getElementById('profileAvatarBig');
    els.profileUid = document.getElementById('profileUid');
    els.closeProfileBtn = document.getElementById('closeProfileBtn');
    els.closeLibraryBtn = document.getElementById('closeLibraryBtn');
    els.closeModalBtn = document.getElementById('closeModalBtn'); // Playback modal close

    // AI Goal Elements
    els.aiGoalInput = document.getElementById('aiGoalInput');
    els.aiGenerateBtn = document.getElementById('aiGenerateBtn');
    els.aiBtnText = document.getElementById('aiBtnText');
    els.aiBtnSpinner = document.getElementById('aiBtnSpinner');
    els.aiInsight = document.getElementById('aiInsight');

    // Presence Elements
    els.presenceCounter = document.getElementById('presenceCounter');
    els.presenceText = document.getElementById('presenceText');

    // Global Interactive Elements
    els.appOverlay = document.getElementById('appOverlay');
    els.tapZone = document.getElementById('tapZone');
    els.sphereBtn = document.getElementById('sphereBtn');
    els.cubeBtn = document.getElementById('cubeBtn');
    els.dragonBtn = document.getElementById('dragonBtn');
    els.galaxyBtn = document.getElementById('galaxyBtn');
    els.flowBtn = document.getElementById('flowBtn');
    els.lightspeedBtn = document.getElementById('lightspeedBtn');
    els.lavaBtn = document.getElementById('lavaBtn');
    els.fireplaceBtn = document.getElementById('fireplaceBtn');
    els.rainBtn = document.getElementById('rainBtn');
    els.zenBtn = document.getElementById('zenBtn');
    els.oceanBtn = document.getElementById('oceanBtn');
    els.mandalaBtn = document.getElementById('mandalaBtn');
    els.cyberBtn = document.getElementById('cyberBtn');
    els.matrixBtn = document.getElementById('matrixBtn');
    els.interstellarBtn = els.matrixBtn; // Legacy alias for some internal functions

    // Session Timer Elements
    els.sessionDuration = document.getElementById('sessionDuration');
    els.timerRing = document.getElementById('timerRing');
    els.timerProgress = document.getElementById('timerProgress');
    els.timerDisplay = document.getElementById('timerDisplay');

    // Disclaimer Elements
    els.disclaimerModal = document.getElementById('disclaimerModal');
    els.disclaimerAccept = document.getElementById('disclaimerAccept');
    els.disclaimerContinueBtn = document.getElementById('disclaimerContinueBtn');

    // Session Pause Button
    els.sessionPauseBtn = document.getElementById('sessionPauseBtn');

    // Audio and Visual Play Buttons
    els.audioPlayBtn = document.getElementById('audioPlayBtn');
    els.audioPlayIcon = document.getElementById('audioPlayIcon');
    els.audioPauseIcon = document.getElementById('audioPauseIcon');
    els.visualPlayBtn = document.getElementById('visualPlayBtn');
    els.visualPlayIcon = document.getElementById('visualPlayIcon');
    els.visualPauseIcon = document.getElementById('visualPauseIcon');

    // NEW: Mode Toggle Elements
    els.modeToggle = document.getElementById('modeToggle');
    els.modeLabel = document.getElementById('modeLabel');
    els.modeDescription = document.getElementById('modeDescription');

    // NEW: Sweep Elements
    els.sweepStatus = document.getElementById('sweepStatus');
    els.stopSweepBtn = document.getElementById('stopSweepBtn');

    // NEW: Hyper-Gamma Modal Elements
    els.hyperGammaModal = document.getElementById('hyperGammaModal');
    els.hyperGammaAccept = document.getElementById('hyperGammaAccept');
    els.hyperGammaUnlockBtn = document.getElementById('hyperGammaUnlockBtn');
    els.hyperGammaCancelBtn = document.getElementById('hyperGammaCancelBtn');
    els.hyperGammaBtn = document.getElementById('hyperGammaBtn');
    els.hyperGammaLock = document.getElementById('hyperGammaLock');

    // NEW: Stats Modal Elements
    els.statsModal = document.getElementById('statsModal');
    els.statsBtn = document.getElementById('statsBtn');

    // --- INITIALIZATION ---
    setupGalaxyControls();
    // setupMatrixControls(); // Functionality migrated to direct mode setting, but kept for future refactors

    // --- PERSISTENCE RESTORATION ---
    restoredPrefs = loadUserPreferences();
    if (restoredPrefs) {
        // 1. Apply Volumes to State & UI with NaN guards
        if (restoredPrefs.volumes) {
            const rawMaster = Number(restoredPrefs.volumes.master);
            const rawBinaural = Number(restoredPrefs.volumes.binaural);
            const rawAtmos = Number(restoredPrefs.volumes.atmos);

            state.masterVolume = Number.isFinite(rawMaster) ? Math.max(0, Math.min(1, rawMaster)) : 1.0;
            state.binauralVolume = Number.isFinite(rawBinaural) ? Math.max(0, Math.min(1, rawBinaural)) : 0.5;
            state.atmosVolume = Number.isFinite(rawAtmos) ? Math.max(0, Math.min(1, rawAtmos)) : 0.8;

            if (els.masterVolSlider) els.masterVolSlider.value = state.masterVolume;
            if (els.volSlider) els.volSlider.value = state.binauralVolume;
            if (els.atmosMasterSlider) els.atmosMasterSlider.value = state.atmosVolume;

            // Trigger updates to engine & badges
            updateMasterVolume(state.masterVolume);
            updateBeatsVolume(state.binauralVolume);
            updateAtmosMaster(state.atmosVolume);
        }

        // 2. Apply Visual State
        if (restoredPrefs.visuals) {
            state.aiVisualsLocked = restoredPrefs.visuals.aiLocked;
            // Update lock UI
            if (els.lockUIBtn) {
                if (state.aiVisualsLocked) {
                    els.lockUIBtn.classList.add('locked');
                    if (els.lockIcon) els.lockIcon.style.display = 'block';
                    if (els.unlockIcon) els.unlockIcon.style.display = 'none';
                } else {
                    els.lockUIBtn.classList.remove('locked');
                    if (els.lockIcon) els.lockIcon.style.display = 'none';
                    if (els.unlockIcon) els.unlockIcon.style.display = 'block';
                }
            }

            // Speed/Brightness
            if (restoredPrefs.visuals.speed !== undefined) setVisualSpeed(restoredPrefs.visuals.speed);
            if (restoredPrefs.visuals.brightness !== undefined) setVisualBrightness(restoredPrefs.visuals.brightness);
        }

        // 3. Theme
        // Theme application usually happens in main.js or separate init, but we can enforce here if needed.
        // For now, checks if we need to override the default.
    }

    // Attach Auto-Save Listeners
    const saveTriggers = [
        els.masterVolSlider, els.beatSlider, els.atmosMasterSlider,
        els.visualSpeedSlider, els.lockUIBtn
    ];
    saveTriggers.forEach(el => {
        if (el) el.addEventListener('input', saveUserPreferences); // For sliders
        if (el) el.addEventListener('click', saveUserPreferences); // For buttons
    });

    console.log('[Controls] UI Setup & Persistence Loaded');
    els.closeStatsBtn = document.getElementById('closeStatsBtn');
    els.statStreak = document.getElementById('statStreak');
    els.statHours = document.getElementById('statHours');
    els.statSessions = document.getElementById('statSessions');
    els.weeklyChart = document.getElementById('weeklyChart');
    els.weeklyLabels = document.getElementById('weeklyLabels');
    els.statTopPreset = document.getElementById('statTopPreset');
    els.statAvgSession = document.getElementById('statAvgSession');

    // Mobile Navigation Elements
    els.mobileBottomNav = document.getElementById('mobileBottomNav');
    els.mobilePresetsBtn = document.getElementById('mobilePresetsBtn');
    els.mobilePlayBtn = document.getElementById('mobilePlayBtn');
    els.mobilePlayIcon = document.getElementById('mobilePlayIcon');
    els.mobilePauseIcon = document.getElementById('mobilePauseIcon');
    els.mobileMixerBtn = document.getElementById('mobileMixerBtn');

    // Init Gallery (Moved to Deferred Block)
    // initGallery();

    // Bind Event Listeners

    if (els.playBtn) {
        els.playBtn.addEventListener('click', handlePlayClick);
    }

    // Audio Play Button - toggles audio only
    if (els.audioPlayBtn) {
        els.audioPlayBtn.addEventListener('click', handleAudioToggle);
    }

    // Visual Play Button - toggles visuals only
    if (els.visualPlayBtn) {
        els.visualPlayBtn.addEventListener('click', handleVisualToggle);
    }

    // Haptic Sync Toggle
    if (els.hapticSyncToggle) {
        import('../utils/haptics.js').then(m => {
            els.hapticSyncToggle.checked = m.isHapticsEnabled();
            els.hapticSyncToggle.addEventListener('change', (e) => {
                m.setHapticsEnabled(e.target.checked);
                updateHapticSync();
            });
        });
    }

    // AI Generate Button
    if (els.aiGenerateBtn) {
        els.aiGenerateBtn.addEventListener('click', handleAIGenerate);
    }

    if (els.aiGoalInput) {
        const wipeEmailVal = () => {
            const val = (els.aiGoalInput.value || '').trim();
            if (val.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                els.aiGoalInput.value = '';
            }
        };
        wipeEmailVal();
        els.aiGoalInput.value = '';
        els.aiGoalInput.addEventListener('focus', wipeEmailVal);
        els.aiGoalInput.addEventListener('input', wipeEmailVal);
        els.aiGoalInput.addEventListener('change', wipeEmailVal);
        els.aiGoalInput.addEventListener('animationstart', (e) => {
            if (e.animationName && e.animationName.toLowerCase().includes('autofill')) {
                wipeEmailVal();
            }
        });
        els.aiGoalInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleAIGenerate();
        });
    }

    // Ghost Mode: Lock UI Button
    if (els.lockUIBtn) {
        // Load initial state
        // Load initial state - FORCE UNLOCKED on load per user request
        // const savedLock = localStorage.getItem('mindwave_ui_locked');
        state.uiLocked = false;
        localStorage.setItem('mindwave_ui_locked', 'false'); // Sync storage
        updateLockUI();

        els.lockUIBtn.addEventListener('click', () => {
            state.uiLocked = !state.uiLocked;
            localStorage.setItem('mindwave_ui_locked', state.uiLocked);
            updateLockUI();

            // If locking, force show everything immediately
            if (state.uiLocked) {
                showUI();
            } else {
                // If unlocking, start idle timer
                resetIdleTimer();
            }
        });
    }

    // Ghost Mode: Activity Listeners
    setupIdleTimer();

    if (els.recordBtn) {
        els.recordBtn.addEventListener('click', () => {
            console.log('[Record Button] Clicked - isPlaying:', state.isPlaying, 'isRecording:', state.isRecording);
            if (!state.isPlaying) alert("Start audio session first.");
            else if (state.isRecording) {
                console.log('[Record Button] Calling stopRecording');
                stopRecording();
            }
            else {
                console.log('[Record Button] Calling startRecording');
                startRecording();
            }
        });
    }

    // Session Pause/Resume Button
    if (els.sessionPauseBtn) {
        els.sessionPauseBtn.addEventListener('click', () => {
            if (isSessionPaused()) {
                resumeSession();
                els.sessionPauseBtn.textContent = 'Pause';
                els.sessionPauseBtn.classList.remove('text-[var(--accent)]', 'border-[var(--accent)]');
                showToast('Session resumed', 'info');
            } else {
                pauseSession();
                els.sessionPauseBtn.textContent = 'Resume';
                els.sessionPauseBtn.classList.add('text-[var(--accent)]', 'border-[var(--accent)]');
                showToast('Session paused', 'info');
            }
        });
    }

    if (els.historyBtn) els.historyBtn.addEventListener('click', () => {
        // Open library panel (works offline with localStorage)
        els.libraryPanel.classList.toggle('translate-x-full');
        // Render library list when opening
        if (!els.libraryPanel.classList.contains('translate-x-full')) {
            // Load mixes from localStorage (offline-first)
            const localMixes = JSON.parse(localStorage.getItem('mindwave_mock_library') || '[]');
            renderLibraryList(localMixes);
        }
    });

    // Journey Program Button - opens journey modal
    if (els.journeyBtn) els.journeyBtn.addEventListener('click', () => {
        // Open the journey modal if it exists
        const journeyModal = document.getElementById('journeyModal');
        if (journeyModal) {
            journeyModal.classList.remove('hidden');
            journeyModal.classList.add('active');
        } else {
            showToast('🧭 Journey program coming soon!', 'info');
        }
    });

    // Close Journey Modal - X button and click outside
    const closeJourneyBtn = document.getElementById('closeJourneyBtn');
    const journeyModal = document.getElementById('journeyModal');

    if (closeJourneyBtn) {
        closeJourneyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (journeyModal) {
                journeyModal.classList.remove('active');
                journeyModal.classList.add('hidden');
            }
        });
    }

    // Click outside journey modal content to close
    if (journeyModal) {
        journeyModal.addEventListener('click', (e) => {
            // Only close if clicking the backdrop (not the content)
            if (e.target === journeyModal) {
                journeyModal.classList.remove('active');
                journeyModal.classList.add('hidden');
            }
        });
    }

    if (els.closeLibraryBtn) els.closeLibraryBtn.addEventListener('click', () => els.libraryPanel.classList.add('translate-x-full'));

    // Library backdrop click-outside-to-close
    const libraryBackdrop = document.getElementById('libraryBackdrop');
    if (libraryBackdrop) {
        libraryBackdrop.addEventListener('click', () => {
            els.libraryPanel.classList.add('translate-x-full');
        });
    }

    // Quick save button in library panel footer
    const quickSaveMixBtn = document.getElementById('quickSaveMixBtn');
    if (quickSaveMixBtn) {
        quickSaveMixBtn.addEventListener('click', () => {
            savePreset();
        });
    }

    // Escape key to close library panel
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (els.libraryPanel && !els.libraryPanel.classList.contains('translate-x-full')) {
                els.libraryPanel.classList.add('translate-x-full');
            }
        }
    });

    if (els.saveMixBtn) els.saveMixBtn.addEventListener('click', savePreset);
    if (els.cancelSaveBtn) els.cancelSaveBtn.addEventListener('click', () => els.saveModal.classList.remove('active'));
    if (els.confirmSaveBtn) els.confirmSaveBtn.addEventListener('click', confirmSave);

    if (els.closeModalBtn) els.closeModalBtn.addEventListener('click', () => {
        els.videoModal.classList.remove('active');
        if (els.playbackVideo) { els.playbackVideo.pause(); els.playbackVideo.src = ""; }
        if (els.playbackAudio) { els.playbackAudio.pause(); }
    });

    if (els.spatialOrbitToggleBtn) {
        els.spatialOrbitToggleBtn.addEventListener('click', () => {
            const isActive = els.spatialOrbitToggleBtn.textContent.includes('ON');
            const newState = !isActive;
            
            toggleSpatialOrbit(newState);
            saveStateToLocal();
            
            if (newState) {
                els.spatialOrbitToggleBtn.textContent = 'ORBIT ON';
                els.spatialOrbitToggleBtn.classList.remove('bg-white/5', 'text-[var(--text-muted)]');
                els.spatialOrbitToggleBtn.classList.add('bg-cyan-500/20', 'border-cyan-400', 'text-cyan-300');
            } else {
                els.spatialOrbitToggleBtn.textContent = 'ORBIT OFF';
                els.spatialOrbitToggleBtn.classList.remove('bg-cyan-500/20', 'border-cyan-400', 'text-cyan-300');
                els.spatialOrbitToggleBtn.classList.add('bg-white/5', 'text-[var(--text-muted)]');
            }
        });
    }

    if (els.spatialGyroToggleBtn) {
        els.spatialGyroToggleBtn.addEventListener('click', async () => {
            if (window.spatialGyro) {
                const res = await window.spatialGyro.toggle();
                if (res.active) {
                    els.spatialGyroToggleBtn.textContent = 'GYRO ON';
                    els.spatialGyroToggleBtn.classList.remove('bg-white/5', 'text-[var(--text-muted)]');
                    els.spatialGyroToggleBtn.classList.add('bg-indigo-500/20', 'border-indigo-400', 'text-indigo-300');
                } else {
                    els.spatialGyroToggleBtn.textContent = 'GYRO OFF';
                    els.spatialGyroToggleBtn.classList.remove('bg-indigo-500/20', 'border-indigo-400', 'text-indigo-300');
                    els.spatialGyroToggleBtn.classList.add('bg-white/5', 'text-[var(--text-muted)]');
                }
            }
        });
    }

    if (els.videoToggleBtn) {
        els.videoToggleBtn.addEventListener('click', () => {
            state.videoEnabled = !state.videoEnabled;
            if (state.videoEnabled) {
                els.videoToggleBtn.style.color = "#ef4444"; // Red color
                els.videoToggleBtn.style.backgroundColor = "rgba(239, 68, 68, 0.2)";
                els.videoToggleBtn.style.boxShadow = "0 0 15px rgba(239, 68, 68, 0.5)";
                console.log('[Controls] Video recording enabled');
            } else {
                els.videoToggleBtn.style.color = "var(--text-muted)";
                els.videoToggleBtn.style.backgroundColor = "";
                els.videoToggleBtn.style.boxShadow = "";
                console.log('[Controls] Video recording disabled');
            }
        });
    }

    // Visual Export Actions
    if (els.snapshotBtn) {
        els.snapshotBtn.addEventListener('click', () => {
            const viz = typeof window.getVisualizer === 'function' ? window.getVisualizer() : null;
            if (viz && viz.captureSnapshot) {
                viz.captureSnapshot();
                showToast('Snapshot Saved', 'success');
            } else {
                showToast('Visualizer not ready', 'error');
            }
        });
    }

    if (els.visualRecordBtn) {
        els.visualRecordBtn.addEventListener('click', () => {
            const viz = typeof window.getVisualizer === 'function' ? window.getVisualizer() : null;
            if (!viz) {
                showToast('Visualizer not ready', 'error');
                return;
            }

            const isRecording = window.isVisualRecordingActive;
            const ping = document.getElementById('visualRecordPing');

            if (isRecording) {
                if (viz.stopRecording) viz.stopRecording();
                window.isVisualRecordingActive = false;
                els.visualRecordBtn.classList.remove('text-red-400');
                els.visualRecordBtn.classList.add('text-red-500');
                if (ping) ping.classList.add('hidden');
                showToast('Visual Recording Saved', 'success');
            } else {
                if (viz.startRecording && viz.startRecording()) {
                    window.isVisualRecordingActive = true;
                    els.visualRecordBtn.classList.remove('text-red-500');
                    els.visualRecordBtn.classList.add('text-red-400');
                    if (ping) ping.classList.remove('hidden');
                    showToast('Visual Recording Started', 'success');
                } else {
                    showToast('Failed to start recording', 'error');
                }
            }
        });
    }

    if (els.profileBtn) {
        els.profileBtn.addEventListener('click', () => {
            if (state.currentUser) {
                // Open Profile Modal (if implemented) or just Library/Stats
                // For now, let's open the Auth Modal which handles "Already Logged In" state or Library
                // Actually, let's open the library/profile logic.
                // If logged in, maybe show stats/profile modal?
                // Using openAuthModal for now as it handles sign-out/profile view placeholders
                openAuthModal();
            } else {
                openAuthModal();
            }
        });
    }

    // Sliders (bind both input and change for cross-browser / keyboard / programmatic responsiveness)
    const bindRangeControl = (el, handler) => {
        if (!el) return;
        el.addEventListener('input', handler);
        el.addEventListener('change', handler);
    };

    bindRangeControl(els.baseSlider, () => {
        updateFrequencies();
        saveStateToLocal();
    });
    bindRangeControl(els.beatSlider, () => {
        updateFrequencies();
        saveStateToLocal();
        const viz = getVisualizer();
        if (viz?.setCymaticFreq) viz.setCymaticFreq(parseFloat(els.beatSlider.value));
    });
    bindRangeControl(els.volSlider, () => {
        updateBeatsVolume();
        saveStateToLocal();
        saveUserPreferences();
    });
    bindRangeControl(els.masterVolSlider, () => {
        updateMasterVolume();
        const masterVol = parseFloat(els.masterVolSlider.value);
        if (Number.isFinite(masterVol)) {
            setStoryMasterScale(masterVol);
            setCustomAudioMasterScale(masterVol);
            setClassicalMasterScale(masterVol);
        }
        saveStateToLocal();
        saveUserPreferences();
    });
    bindRangeControl(els.atmosMasterSlider, () => {
        updateAtmosMaster();
        saveStateToLocal();
        saveUserPreferences();
    });
    bindRangeControl(els.balanceSlider, () => {
        updateMasterBalance();
        saveStateToLocal();
    });
    if (els.mouseInfluenceSlider) {
        els.mouseInfluenceSlider.addEventListener('input', () => {
            const val = parseFloat(els.mouseInfluenceSlider.value);
            if (els.mouseInfluenceValue) els.mouseInfluenceValue.textContent = `${Math.round(val * 100)}%`;
            const viz = getVisualizer();
            if (viz?.setMouseInfluence) viz.setMouseInfluence(val);
            saveStateToLocal();
        });
    }

    // --- Speed Mapping Helpers (Quadratic) ---
    // Maps 0-1 slider range to 0.1-15.0x speed with more resolution at low end
    const mapSpeed = (p) => {
        // v = 0.1 + p^2 * 14.9
        const speed = 0.1 + (p * p) * 14.9;
        return Math.round(speed * 10) / 10;
    };
    // Reverse mapping for setting slider from speed
    const unmapSpeed = (v) => {
        // p = sqrt((v - 0.1) / 14.9)
        return Math.sqrt(Math.max(0, v - 0.1) / 14.9);
    };

    // Global Dimmer
    const updateDimmerUI = (val) => {
        if (els.globalDimmerSlider) els.globalDimmerSlider.value = val;
        if (els.dimmerValue) els.dimmerValue.textContent = `${Math.round(val * 100)}%`;
        if (els.dimmerOverlay) els.dimmerOverlay.style.opacity = val.toString();
        
        // Also dim the physical WebGL scene behind it
        const vizCanvas = document.getElementById('visualizerCanvas') || document.getElementById('visualizer');
        if (vizCanvas) {
            vizCanvas.style.opacity = Math.max(0, 1.0 - val).toString();
        }
    };

    if (els.globalDimmerSlider) {
        els.globalDimmerSlider.addEventListener('input', () => {
            const val = parseFloat(els.globalDimmerSlider.value);
            updateDimmerUI(val);
        });
    }

    // Allow Visualizer Engine to forcefully update the Dimmer slider position
    window.addEventListener('mindwave:set-dimmer', (e) => {
        if (e.detail && typeof e.detail.value === 'number') {
            updateDimmerUI(e.detail.value);
        }
    });

    // Visual Speed & Sync Controls
    if (els.visualSpeedSlider) els.visualSpeedSlider.addEventListener('input', () => {
        // If user drags slider, auto-disengage sync mode
        if (state.visualSpeedAuto) {
            state.visualSpeedAuto = false;
            updateSyncUI();
        }
        const p = parseFloat(els.visualSpeedSlider.value);
        const val = mapSpeed(p);
        const viz = getVisualizer();
        if (viz) viz.setSpeed(val);
        if (els.speedValue) els.speedValue.textContent = val.toFixed(1) + 'x';
        // Sync compact slider
        const compactSlider = document.querySelector('.compact-speed-slider');
        const compactValue = document.querySelector('.compact-speed-value');
        if (compactSlider) compactSlider.value = p;
        if (compactValue) compactValue.textContent = val.toFixed(1) + 'x';
    });

    // Compact Speed Slider (syncs with main slider)
    const compactSpeedSlider = document.querySelector('.compact-speed-slider');
    if (compactSpeedSlider) {
        compactSpeedSlider.addEventListener('input', () => {
            const p = parseFloat(compactSpeedSlider.value);
            const val = mapSpeed(p);
            // Sync to main slider
            if (els.visualSpeedSlider) els.visualSpeedSlider.value = p;
            // Update visualizer
            const viz = getVisualizer();
            if (viz) viz.setSpeed(val);
            // Update both displays
            if (els.speedValue) els.speedValue.textContent = val.toFixed(1) + 'x';
            const compactValue = document.querySelector('.compact-speed-value');
            if (compactValue) compactValue.textContent = val.toFixed(1) + 'x';
        });
    }

    // Auto Sync Toggle
    if (els.visualSyncBtn) {
        els.visualSyncBtn.addEventListener('click', () => {
            state.visualSpeedAuto = !state.visualSpeedAuto;
            updateSyncUI();
            updateFrequencies(); // Recalculate speed immediately
        });
    }

    // Compact Sync Button (mirrors main sync button)
    const compactSyncBtn = document.querySelector('.compact-sync-btn');
    if (compactSyncBtn) {
        compactSyncBtn.addEventListener('click', () => {
            state.visualSpeedAuto = !state.visualSpeedAuto;
            updateSyncUI();
            updateFrequencies();
        });
    }

    function updateSyncUI() {
        console.log('[Controls] updateSyncUI. Auto:', state.visualSpeedAuto);
        if (!els.visualSyncBtn || !els.visualSpeedSlider) {
            console.warn('[Controls] Sync UI elements missing:', !!els.visualSyncBtn, !!els.visualSpeedSlider);
            return;
        }

        const compactSyncBtn = document.querySelector('.compact-sync-btn');
        const compactSpeedSlider = document.querySelector('.compact-speed-slider');

        // Slider is ALWAYS enabled — dragging auto-disengages sync
        els.visualSpeedSlider.disabled = false;
        if (compactSpeedSlider) compactSpeedSlider.disabled = false;

        if (state.visualSpeedAuto) {
            // Auto Mode: Locked (accent/active styling)
            els.visualSyncBtn.classList.add('bg-[var(--accent)]', 'text-[var(--bg-main)]');
            els.visualSyncBtn.classList.remove('bg-white/10', 'text-white/50');
            els.visualSyncBtn.title = 'Speed synced to Hz (Auto) — drag slider to override';
            if (els.speedSliderContainer) {
                els.speedSliderContainer.classList.add('opacity-50');
                els.speedSliderContainer.classList.remove('opacity-100');
            }
            if (compactSyncBtn) {
                compactSyncBtn.classList.add('bg-[var(--accent)]', 'text-[var(--bg-main)]');
                compactSyncBtn.classList.remove('bg-white/10', 'text-white/50');
            }
        } else {
            // Manual Mode: Unlocked (full opacity)
            els.visualSyncBtn.classList.remove('bg-[var(--accent)]', 'text-[var(--bg-main)]');
            els.visualSyncBtn.classList.add('bg-white/10', 'text-white/50');
            els.visualSyncBtn.title = 'Manual speed (click to re-sync)';
            if (els.speedSliderContainer) {
                els.speedSliderContainer.classList.remove('opacity-50');
                els.speedSliderContainer.classList.add('opacity-100');
            }
            if (compactSyncBtn) {
                compactSyncBtn.classList.remove('bg-[var(--accent)]', 'text-[var(--bg-main)]');
                compactSyncBtn.classList.add('bg-white/10', 'text-white/50');
            }

            // When switching to manual, ensure slider reflects current actual speed
            const viz = getVisualizer();
            if (viz && viz.speedMultiplier) {
                const p = unmapSpeed(viz.speedMultiplier);
                els.visualSpeedSlider.value = p;
                if (compactSpeedSlider) compactSpeedSlider.value = p;
                if (els.speedValue) els.speedValue.textContent = viz.speedMultiplier.toFixed(1) + 'x';
            }
        }
    }

    // Sidebar Toggles
    const updateVisualizerScale = () => {
        // On Desktop (Cockpit Mode), scaling is handled by CSS
        if (window.innerWidth >= 1024) return;

        const leftOpen = !els.leftPanel.classList.contains('-translate-x-full');
        const rightOpen = !els.rightPanel.classList.contains('translate-x-full');

        // Scale down if any panel is open (Mobile/Tablet)
        const canvas = document.getElementById('visualizer');
        if (canvas) {
            if (leftOpen || rightOpen) {
                canvas.style.transform = 'scale(0.85)';
                canvas.style.opacity = '0.6';
            } else {
                canvas.style.transform = 'scale(1)';
                canvas.style.opacity = '1';
            }
        }
    };

    if (els.leftToggle) els.leftToggle.addEventListener('click', () => {
        const isOpen = els.leftPanel && !els.leftPanel.classList.contains('-translate-x-full');
        if (isOpen) {
            els.leftPanel.classList.remove('translate-x-0');
            els.leftPanel.classList.add('-translate-x-full');
            els.leftToggle.classList.remove('toggle-active');
        } else if (els.leftPanel) {
            els.leftPanel.classList.remove('-translate-x-full');
            els.leftPanel.classList.add('translate-x-0');
            els.leftToggle.classList.add('toggle-active');
        }
        updateVisualizerScale();
        window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
    });
    if (els.closeLeftBtn) els.closeLeftBtn.addEventListener('click', () => {
        if (els.leftPanel) {
            els.leftPanel.classList.remove('translate-x-0');
            els.leftPanel.classList.add('-translate-x-full');
        }
        if (els.leftToggle) els.leftToggle.classList.remove('toggle-active');
        updateVisualizerScale();
        window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
    });

    if (els.rightToggle) els.rightToggle.addEventListener('click', () => {
        const isOpen = els.rightPanel && !els.rightPanel.classList.contains('translate-x-full');
        if (isOpen) {
            els.rightPanel.classList.remove('translate-x-0');
            els.rightPanel.classList.add('translate-x-full');
            els.rightToggle.classList.remove('toggle-active');
        } else if (els.rightPanel) {
            els.rightPanel.classList.remove('translate-x-full');
            els.rightPanel.classList.add('translate-x-0');
            els.rightToggle.classList.add('toggle-active');
            enforceLightThemeStyles();
        }
        updateVisualizerScale();
        window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
    });
    if (els.closeRightBtn) els.closeRightBtn.addEventListener('click', () => {
        if (els.rightPanel) {
            els.rightPanel.classList.remove('translate-x-0');
            els.rightPanel.classList.add('translate-x-full');
        }
        if (els.rightToggle) els.rightToggle.classList.remove('toggle-active');
        updateVisualizerScale();
        window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
    });

    // Enforce light theme styles on initial load (after a delay to ensure DOM is ready)
    setTimeout(enforceLightThemeStyles, 100);

    // All menus expanded by default on load
    if (els.leftPanel) { els.leftPanel.classList.remove('-translate-x-full'); els.leftPanel.classList.add('translate-x-0'); els.leftToggle?.classList.add('toggle-active'); }
    if (els.rightPanel) { els.rightPanel.classList.remove('translate-x-full'); els.rightPanel.classList.add('translate-x-0'); els.rightToggle?.classList.add('toggle-active'); }
    updateVisualizerScale();
    window.dispatchEvent(new CustomEvent('mindwave:layout-change'));

    // Tap Zone Removed (per user request)

    // Immersive Mode
    document.addEventListener('touchstart', resetImmersiveTimer, { passive: true });
    document.addEventListener('mousemove', resetImmersiveTimer, { passive: true });
    document.addEventListener('click', resetImmersiveTimer);

    // --- KEYBOARD SHORTCUTS ---
    document.addEventListener('keydown', (e) => {
        // Ignore shortcuts when typing in inputs
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) {
            return;
        }

        switch (e.code) {
            case 'Space':
                e.preventDefault();
                handlePlayClick();
                break;
            case 'KeyM':
                // Toggle mute (set master volume to 0 or restore)
                if (els.masterVolSlider) {
                    const currentVol = parseFloat(els.masterVolSlider.value);
                    if (currentVol > 0) {
                        els.masterVolSlider.dataset.prevVol = currentVol;
                        els.masterVolSlider.value = 0;
                        showToast('🔇 Muted', 'info');
                    } else {
                        els.masterVolSlider.value = els.masterVolSlider.dataset.prevVol || 1;
                        showToast('🔊 Unmuted', 'info');
                    }
                    updateMasterVolume();
                }
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (els.masterVolSlider) {
                    const newVol = Math.min(1, parseFloat(els.masterVolSlider.value) + 0.05);
                    els.masterVolSlider.value = newVol;
                    updateMasterVolume();
                    if (els.masterVolValue) els.masterVolValue.textContent = Math.round(newVol * 100) + '%';
                }
                break;
            case 'ArrowDown':
                e.preventDefault();
                if (els.masterVolSlider) {
                    const newVol = Math.max(0, parseFloat(els.masterVolSlider.value) - 0.05);
                    els.masterVolSlider.value = newVol;
                    updateMasterVolume();
                    if (els.masterVolValue) els.masterVolValue.textContent = Math.round(newVol * 100) + '%';
                }
                break;
        }
    });

    // Visual Modes
    if (els.sphereBtn) els.sphereBtn.addEventListener('click', () => setVisualMode('sphere', null, true));
    if (els.cubeBtn) els.cubeBtn.addEventListener('click', () => setVisualMode('cube', null, true));
    if (els.dragonBtn) els.dragonBtn.addEventListener('click', () => setVisualMode('dragon', null, true));
    if (els.galaxyBtn) els.galaxyBtn.addEventListener('click', () => setVisualMode('galaxy', null, true));
    if (els.flowBtn) els.flowBtn.addEventListener('click', () => setVisualMode('particles', null, true));
    if (els.lightspeedBtn) els.lightspeedBtn.addEventListener('click', () => setVisualMode('lightspeed', null, true));
    if (els.lavaBtn) els.lavaBtn.addEventListener('click', () => setVisualMode('lava', null, true));
    if (els.fireplaceBtn) els.fireplaceBtn.addEventListener('click', () => setVisualMode('fireplace', null, true));
    if (els.rainBtn) els.rainBtn.addEventListener('click', () => setVisualMode('rainforest', null, true));
    if (els.zenBtn) els.zenBtn.addEventListener('click', () => setVisualMode('zengarden', null, true));
    if (els.oceanBtn) els.oceanBtn.addEventListener('click', () => setVisualMode('waves', null, true));
    if (els.mandalaBtn) els.mandalaBtn.addEventListener('click', () => setVisualMode('mandala', null, true));
    if (els.cyberBtn) els.cyberBtn.addEventListener('click', () => setVisualMode('cyber', null, true));
    if (els.matrixBtn) els.matrixBtn.addEventListener('click', (e) => {
        if (e.target.closest('#matrixSettingsToggle')) return;
        setVisualMode('matrix', null, true);
    });
    if (els.snowflakeBtn) {
        els.snowflakeBtn.addEventListener('click', () => {
            setVisualMode('snowflake', null, true);
            if (window.setCymaticMedium) window.setCymaticMedium(3); // Auto-set to ICE medium
        });
    }
    if (els.tsunamiBtn) {
        els.tsunamiBtn.addEventListener('click', () => {
            setVisualMode('tsunami', null, true);
        });
    }
    // Duplicate oceanBtn listener removed (was causing double-toggle ON→OFF)
    if (els.cymaticsBtn) els.cymaticsBtn.addEventListener('click', (e) => {
        if (e.target.closest('#cymaticsSettingsToggle')) return;
        setVisualMode('cymatics', null, true);
    });

    // ── Cymatics panel controls ────────────────────────────────────
    window.toggleCymaticsPanel = function() {
        const panel = document.getElementById('cymaticsPanel');
        if (panel) {
            panel.classList.toggle('hidden');
            panel.style.display = panel.classList.contains('hidden') ? '' : 'flex';
        }
    };

    window.setCymaticMedium = function(mediumIdx) {
        state.cymaticMedium = mediumIdx;
        
        // Update button UI
        const buttons = document.querySelectorAll('.cym-medium-btn');
        buttons.forEach((btn, idx) => {
            if (idx === mediumIdx) {
                btn.classList.add('active', 'border-purple-400');
                btn.style.backgroundColor = 'rgba(168, 85, 247, 0.2)';
            } else {
                btn.classList.remove('active', 'border-purple-400');
                btn.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
            }
        });
        
        const mediumNames = ['Water', 'Sand', 'Ether', 'Ice/Crystal'];
        showToast(`Simulation Medium: ${mediumNames[mediumIdx]}`, 'info');

        // Instant Engine Update
        const viz = getVisualizer();
        if (viz && viz.cymaticMaterial) {
            viz.cymaticMaterial.uniforms.uMedium.value = mediumIdx;
        }
    };

    window.selectCymaticPattern = function(idx) {
        console.log(`[Controls] Selecting Pattern: ${idx}`);
        
        // UI Highlighting Sync
        const btns = document.querySelectorAll('.cymatics-pattern-btn');
        btns.forEach((btn) => {
            const clickAttr = btn.getAttribute('onclick');
            let btnIdx = -1;
            if (clickAttr) {
                const match = clickAttr.match(/selectCymaticPattern\((\d+)\)/);
                if (match) {
                    btnIdx = parseInt(match[1]);
                }
            }
            
            if (btnIdx === idx) {
                btn.classList.add('active', 'border-purple-400/80', 'bg-purple-400/10');
                btn.style.color = '#ffffff';
            } else {
                btn.classList.remove('active', 'border-purple-400/80', 'bg-purple-400/10');
                btn.style.color = ''; 
            }
        });

        const viz = getVisualizer();
        if (viz) {
            // AUTO-ACTIVATE cymatics mode if not already active
            if (!viz.activeModes || !viz.activeModes.has('cymatics')) {
                console.log('[Controls] Auto-activating Cymatics mode for pattern selection');
                setVisualMode('cymatics', null, true);
            }
            // Small delay to ensure initCymatics completes before setting pattern
            const applyPattern = () => {
                if (viz.cymaticMaterial && typeof viz.setCymaticPatternByIndex === 'function') {
                    viz.setCymaticPatternByIndex(idx);
                } else {
                    // Retry once after initialization
                    setTimeout(() => {
                        if (typeof viz.setCymaticPatternByIndex === 'function') {
                            viz.setCymaticPatternByIndex(idx);
                        }
                    }, 200);
                }
            };
            // If cymatics was just activated, wait for init; otherwise apply immediately
            if (viz.cymaticMaterial) {
                applyPattern();
            } else {
                setTimeout(applyPattern, 100);
            }
        } else {
            console.error("[Controls] Visualizer not available");
        }
    };

    const cymaticPrevBtn = document.getElementById('cymaticPrevBtn');
    const cymaticNextBtn = document.getElementById('cymaticNextBtn');
    if (cymaticPrevBtn) cymaticPrevBtn.addEventListener('click', () => { const viz=getVisualizer(); if(viz?.prevCymatic) viz.prevCymatic(); });
    if (cymaticNextBtn) cymaticNextBtn.addEventListener('click', () => { const viz=getVisualizer(); if(viz?.nextCymatic) viz.nextCymatic(); });

    window.updateCymaticLab = function(key, val) {
        val = parseFloat(val);
        console.log(`[Cymatics Lab] Updating ${key} to ${val}`);
        
        if (window.state) {
            window.state[key] = val;
        }

        // Update UI Display
        const valEl = document.getElementById(`val-${key}`);
        if (valEl) valEl.innerText = `${val.toFixed(1)}x`;

        // Instant Engine Sync
        const viz = getVisualizer();
        if (viz && viz.cymaticMaterial) {
            const uniformKey = 'u' + key.replace('cymatic', ''); 
            if (viz.cymaticMaterial.uniforms[uniformKey]) {
                viz.cymaticMaterial.uniforms[uniformKey].value = val;
            }
        }
        
        // Persistence
        saveUserPreferences();
    };

    window.resetCymaticLab = function() {
        console.log("[Cymatics Lab] Resetting to defaults...");
        updateCymaticLab('cymaticResonance', 1.0);
        updateCymaticLab('cymaticEntropy', 1.0);
        updateCymaticLab('cymaticFlow', 1.0);
        
        const r = document.getElementById('slider-cymaticResonance') || document.getElementById('cymaticsResonanceSlider');
        const e = document.getElementById('slider-cymaticEntropy') || document.getElementById('cymaticsEntropySlider');
        const f = document.getElementById('slider-cymaticFlow') || document.getElementById('cymaticsFlowSlider');
        
        if (r) r.value = 1.0;
        if (e) e.value = 1.0;
        if (f) f.value = 1.0;
        
        showToast("Cymatics Lab Reset", "info");
    };

    // Advanced Cymatics Lab input listeners
    const sliderRes = document.getElementById('slider-cymaticResonance') || document.getElementById('cymaticsResonanceSlider');
    const sliderEnt = document.getElementById('slider-cymaticEntropy') || document.getElementById('cymaticsEntropySlider');
    const sliderFlo = document.getElementById('slider-cymaticFlow') || document.getElementById('cymaticsFlowSlider');

    if (sliderRes) sliderRes.addEventListener('input', (e) => updateCymaticLab('cymaticResonance', e.target.value));
    if (sliderEnt) sliderEnt.addEventListener('input', (e) => updateCymaticLab('cymaticEntropy', e.target.value));
    if (sliderFlo) sliderFlo.addEventListener('input', (e) => updateCymaticLab('cymaticFlow', e.target.value));

    const cymaticAiBtn = document.getElementById('cymaticAiBtn');
    if (cymaticAiBtn) {
        cymaticAiBtn.addEventListener('click', () => {
            state.aiVisualsLocked = !state.aiVisualsLocked;
            cymaticAiBtn.style.backgroundColor = state.aiVisualsLocked ? 'rgba(34, 211, 238, 0.4)' : 'rgba(255, 255, 255, 0.05)';
            cymaticAiBtn.style.borderColor = state.aiVisualsLocked ? '#22d3ee' : 'rgba(34, 211, 238, 0.2)';
            showToast(state.aiVisualsLocked ? 'Cymatic AI Sync Active ✨' : 'AI Sync Disabled', 'info');
        });
    }

    const cymaticsAutoRotate = document.getElementById('cymaticsAutoRotate');
    if (cymaticsAutoRotate) {
        cymaticsAutoRotate.addEventListener('change', () => {
            const viz = getVisualizer();
            if (viz?.setCymaticTimer) viz.setCymaticTimer(parseInt(cymaticsAutoRotate.value));
        });
    }

    // Curated names for all 30 variations in Class 22
    const CYMATIC_22_NAMES = [
        "Fractal Heart", "Fluid Resonance", "Particle Swarm", "Quantum Topology",
        "Prime Harmonic", "Metatron's Cube", "Obsidian Gold", "Abyssal Web",
        "Nebula Plasma", "Emerald Matrix", "Mercury Crimson", "Quantum Crystal",
        "Solar Flare", "Amethyst Fractal", "Astral Lotus", "Celestial Mandala",
        "Quantum Flower", "Ethereal Nexus", "Neon Labyrinth", "Prismatic Core",
        "Obsidian Bloom", "Void Resonance", "Golden Spiral", "Solar Resonance",
        "Lunar Tides", "Cyber Lotus", "Bioluminescent Flora", "Chrono Vortex",
        "Diamond Lattice", "Seraphim Harmonics"
    ];

    // Modern Cymatics Class 22 UI & Floating Sync
    function initCymaticsModernControls() {
        // 1. Color Pickers across sidebar
        document.querySelectorAll('.cymatic-color-picker').forEach(picker => {
            picker.addEventListener('input', (e) => {
                const classId = parseInt(e.target.dataset.class) || 22;
                const colorIdx = parseInt(e.target.dataset.color) || 1;
                const hex = e.target.value;
                if (window.setCymaticColor) window.setCymaticColor(classId, colorIdx, hex);
                const floatingPicker = document.getElementById(`cymaticsFloatingColor${colorIdx}`);
                if (floatingPicker) floatingPicker.value = hex;
            });
        });

        // 2. Intensity / Effect Sliders in sidebar
        document.querySelectorAll('.cymatic-intensity-slider').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const classId = parseInt(e.target.dataset.class) || 22;
                const val = parseFloat(e.target.value);
                const percent = Math.round(val * 100) + '%';
                const readout = document.getElementById(`cymatic${classId}IntensityVal`) || e.target.parentElement.querySelector('.intensity-val');
                if (readout) readout.textContent = percent;
                if (window.setCymaticParam) window.setCymaticParam(classId, 'intensity', val);
                const floatingSlider = document.getElementById('cymaticsFloatingIntensitySlider');
                const floatingVal = document.getElementById('cymaticsFloatingIntensityVal');
                if (floatingSlider) floatingSlider.value = val;
                if (floatingVal) floatingVal.textContent = percent;
            });
        });

        // 3. Floating Panel Controls
        const floatingSlider = document.getElementById('cymaticsFloatingIntensitySlider');
        const floatingVal = document.getElementById('cymaticsFloatingIntensityVal');
        if (floatingSlider) {
            floatingSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                const percent = Math.round(val * 100) + '%';
                if (floatingVal) floatingVal.textContent = percent;
                if (window.setCymaticParam) window.setCymaticParam(22, 'intensity', val);
                const sideSlider = document.querySelector('.cymatic-intensity-slider[data-class="22"]');
                const sideReadout = document.getElementById('cymatic22IntensityVal');
                if (sideSlider) sideSlider.value = val;
                if (sideReadout) sideReadout.textContent = percent;
            });
        }

        const floatingColor1 = document.getElementById('cymaticsFloatingColor1');
        if (floatingColor1) {
            floatingColor1.addEventListener('input', (e) => {
                if (window.setCymaticColor) window.setCymaticColor(22, 1, e.target.value);
                const sidePicker = document.querySelector('.cymatic-color-picker[data-class="22"][data-color="1"]');
                if (sidePicker) sidePicker.value = e.target.value;
            });
        }

        const floatingColor2 = document.getElementById('cymaticsFloatingColor2');
        if (floatingColor2) {
            floatingColor2.addEventListener('input', (e) => {
                if (window.setCymaticColor) window.setCymaticColor(22, 2, e.target.value);
                const sidePicker = document.querySelector('.cymatic-color-picker[data-class="22"][data-color="2"]');
                if (sidePicker) sidePicker.value = e.target.value;
            });
        }

        const floatingRainbow = document.getElementById('cymaticsFloatingRainbowToggle');
        if (floatingRainbow) {
            floatingRainbow.addEventListener('change', (e) => {
                const viz = getVisualizer();
                if (viz?.cymaticsCore) viz.cymaticsCore.setRainbow(e.target.checked);
                const sideRainbow = document.getElementById('cymaticsRainbowToggle');
                if (sideRainbow) sideRainbow.checked = e.target.checked;
            });
        }

        // 4. Color Sync from CymaticsCore palette loader
        window.addEventListener('cymaticColorSync', (e) => {
            const { classId, color1, color2 } = e.detail || {};
            if (!color1) return;
            document.querySelectorAll(`.cymatic-color-picker[data-class="${classId}"][data-color="1"]`).forEach(p => p.value = color1);
            if (color2) {
                document.querySelectorAll(`.cymatic-color-picker[data-class="${classId}"][data-color="2"]`).forEach(p => p.value = color2);
            }
            if (floatingColor1) floatingColor1.value = color1;
            if (floatingColor2 && color2) floatingColor2.value = color2;
        });

        // 5. Pattern Changed Event (sync floating title & open floating panel if active)
        window.addEventListener('cymaticsPatternChanged', (e) => {
            const { classId, variationId } = e.detail || {};
            const titleEl = document.getElementById('cymaticsFloatingTitle');
            const floatingPanel = document.getElementById('cymaticsFloatingPanel');
            if (titleEl) {
                const name = (classId === 22 && CYMATIC_22_NAMES[variationId]) ? CYMATIC_22_NAMES[variationId] : `Variation ${variationId}`;
                titleEl.textContent = `🔊 ${name}`;
            }
            if (floatingPanel) {
                floatingPanel.classList.remove('hidden');
                floatingPanel.classList.add('flex');
            }
        });
    }
    initCymaticsModernControls();

    const cymaticsHarmonicsSlider = document.getElementById('cymaticsHarmonicsSlider');
    const cymaticsHarmonicsVal    = document.getElementById('cymaticsHarmonicsVal');
    if (cymaticsHarmonicsSlider) {
        cymaticsHarmonicsSlider.addEventListener('input', () => {
            const v = parseFloat(cymaticsHarmonicsSlider.value);
            if (cymaticsHarmonicsVal) cymaticsHarmonicsVal.textContent = Math.round(v * 100) + '%';
            state.harmonicsLevel = v; // SYNC WITH ENGINE
            updateHarmonicsLevel(v); // Update Audio
            
            const viz = getVisualizer();
            if (viz && viz.cymaticMaterial) {
                viz.cymaticMaterial.uniforms.uHarmonics.value = v;
            }
        });
    }

    // Snow customization sliders (floating dock and sidebar settings panel)
    const snowSizeSlider = document.getElementById('snowSizeSlider');
    const snowSizeVal   = document.getElementById('snowSizeVal');
    const snowflakeSizeSlider = document.getElementById('snowflakeSizeSlider');
    const snowflakeSizeVal   = document.getElementById('snowflakeSizeVal');
    const snowGlowSlider = document.getElementById('snowGlowSlider');
    const snowGlowVal   = document.getElementById('snowGlowVal');
    const snowSpinSlider = document.getElementById('snowSpinSlider');
    const snowSpinVal   = document.getElementById('snowSpinVal');
    const snowflakeSpinSlider = document.getElementById('snowflakeSpinSlider');
    const snowflakeSpinVal   = document.getElementById('snowflakeSpinVal');

    const updateAllSnowSizes = (val) => {
        const num = parseFloat(val);
        if (isNaN(num)) return;
        if (snowSizeVal) snowSizeVal.textContent = num.toFixed(1) + 'x';
        if (snowflakeSizeVal) snowflakeSizeVal.textContent = num.toFixed(1);
        if (snowSizeSlider && parseFloat(snowSizeSlider.value) !== num) snowSizeSlider.value = num;
        if (snowflakeSizeSlider && parseFloat(snowflakeSizeSlider.value) !== num) snowflakeSizeSlider.value = num;
        const viz = getVisualizer();
        if (viz?.setSnowSize) viz.setSnowSize(num);
    };

    const updateAllSnowSpins = (val) => {
        const num = parseFloat(val);
        if (isNaN(num)) return;
        if (snowSpinVal) snowSpinVal.textContent = num.toFixed(1) + 'x';
        if (snowflakeSpinVal) snowflakeSpinVal.textContent = num.toFixed(1) + 'x';
        if (snowSpinSlider && parseFloat(snowSpinSlider.value) !== num) snowSpinSlider.value = num;
        if (snowflakeSpinSlider && parseFloat(snowflakeSpinSlider.value) !== num) snowflakeSpinSlider.value = num;
        const viz = getVisualizer();
        if (viz?.setSnowSpinRate) viz.setSnowSpinRate(num);
    };

    const initSnowVal = parseFloat(snowSizeSlider?.value || snowflakeSizeSlider?.value || 0.3);
    updateAllSnowSizes(initSnowVal);
    setTimeout(() => updateAllSnowSizes(initSnowVal), 600);

    if (snowSizeSlider) {
        snowSizeSlider.addEventListener('input', () => updateAllSnowSizes(snowSizeSlider.value));
    }
    if (snowflakeSizeSlider) {
        snowflakeSizeSlider.addEventListener('input', () => updateAllSnowSizes(snowflakeSizeSlider.value));
    }
    if (snowSpinSlider) {
        snowSpinSlider.addEventListener('input', () => updateAllSnowSpins(snowSpinSlider.value));
    }
    if (snowflakeSpinSlider) {
        snowflakeSpinSlider.addEventListener('input', () => updateAllSnowSpins(snowflakeSpinSlider.value));
    }
    if (snowGlowSlider) {
        snowGlowSlider.addEventListener('input', () => {
            const v = parseFloat(snowGlowSlider.value);
            if (snowGlowVal) snowGlowVal.textContent = Math.round(v * 100) + '%';
            const viz = getVisualizer();
            if (viz?.setSnowGlow) viz.setSnowGlow(v);
        });
    }

    const updateAllSnowShapes = (shape, persist = true) => {
        const normalized = (shape === 'logo' || shape === 'mindwave') ? 'logo' : 'snowflake';
        const shapeBtnIds = [
            'snowflakeShapeCrystalBtn',
            'snowflakeShapeLogoBtn',
            'snowFloatingShapeCrystalBtn',
            'snowFloatingShapeLogoBtn'
        ];
        shapeBtnIds.forEach((id) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            const isActive = btn.dataset.snowShape === normalized;
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            btn.classList.toggle('bg-sky-400/25', isActive);
            btn.classList.toggle('text-white', isActive);
            btn.classList.toggle('border-sky-400/60', isActive);
            btn.classList.toggle('bg-white/5', !isActive);
            btn.classList.toggle('text-white/60', !isActive);
            btn.classList.toggle('border-white/10', !isActive);
        });
        if (persist && typeof localStorage !== 'undefined') {
            localStorage.setItem('mindwave_snow_shape', normalized);
        }
        const viz = getVisualizer();
        if (viz?.setSnowShape) viz.setSnowShape(normalized);
    };
    window.setSnowflakeShape = updateAllSnowShapes;
    const savedSnowShape = (typeof localStorage !== 'undefined' && localStorage.getItem('mindwave_snow_shape') === 'logo') ? 'logo' : 'snowflake';
    updateAllSnowShapes(savedSnowShape, false);

    // Environmental intensity sliders (gallery + sidebar bidirectional sync)
    if (!window.MindWaveState) window.MindWaveState = {};
    if (!window.MindWaveState.envIntensities) window.MindWaveState.envIntensities = { flow: 1.0, lava: 1.0, rain: 1.0, zen: 1.0, ocean: 1.0 };
    
    ['flow', 'lava', 'rain', 'zen', 'ocean'].forEach(env => {
        const gallerySlider = document.getElementById(env + 'IntensitySlider');
        const galleryVal = document.getElementById(env + 'IntensityVal');
        const sidebarSlider = document.getElementById(env + 'IntensitySidebarSlider');
        const sidebarVal = document.getElementById(env + 'IntensitySidebarVal');

        const syncAll = (v) => {
            const pct = Math.round(v * 100) + '%';
            window.MindWaveState.envIntensities[env] = v;
            if (galleryVal) galleryVal.textContent = pct;
            if (sidebarVal) sidebarVal.textContent = pct;
            if (gallerySlider && gallerySlider.value !== String(v)) gallerySlider.value = v;
            if (sidebarSlider && sidebarSlider.value !== String(v)) sidebarSlider.value = v;
        };

        if (gallerySlider) {
            gallerySlider.addEventListener('input', () => syncAll(parseFloat(gallerySlider.value)));
        }
        if (sidebarSlider) {
            sidebarSlider.addEventListener('input', () => syncAll(parseFloat(sidebarSlider.value)));
        }
    });

    // Matrix Mini-Toggle Logic
    const matrixSettingsToggle = document.getElementById('matrixSettingsToggle');
    if (matrixSettingsToggle) {
        matrixSettingsToggle.addEventListener('click', (e) => {
            e.stopPropagation(); // Don't trigger matrix toggle
            state.matrixPanelOpen = !state.matrixPanelOpen; // Toggle state

            // Update panel visibility immediately if Matrix is active
            const matrixPanel = document.getElementById('matrixSettingsPanel');
            const viz = getVisualizer();
            if (matrixPanel && viz && viz.activeModes.has('matrix')) {
                if (state.matrixPanelOpen) {
                    matrixPanel.classList.remove('hidden');
                    matrixPanel.classList.add('flex', 'items-center');
                } else {
                    matrixPanel.classList.add('hidden');
                    matrixPanel.classList.remove('flex', 'items-center');
                }
            }
        });
    }


    // Matrix Controls

    console.log('[Controls] Calling setupMatrixControls()...');
    setTimeout(() => {
        setupMatrixControls();
    }, 50);

    // Mobile Bottom Navigation Handlers
    if (els.mobilePresetsBtn) {
        els.mobilePresetsBtn.addEventListener('click', () => {
            if (els.leftPanel) {
                els.leftPanel.classList.toggle('-translate-x-full');
                window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
            }
        });
    }

    if (els.mobilePlayBtn) {
        els.mobilePlayBtn.addEventListener('click', handlePlayClick);
    }

    if (els.mobileMixerBtn) {
        els.mobileMixerBtn.addEventListener('click', () => {
            if (els.rightPanel) {
                els.rightPanel.classList.toggle('translate-x-full');
                window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
            }
        });
    }

    initThemeModal();
    if (els.themeBtn) {
        els.themeBtn.addEventListener('click', showThemeGallery);
    }


    // Color Controls
    // Color history for back button
    let colorHistory = [];
    let currentColor = '#60a9ff'; // Default

    function updateColorWithHistory(newColor, isBack = false) {
        if (!isBack && currentColor !== newColor) {
            colorHistory.push(currentColor);
            if (colorHistory.length > 50) colorHistory.shift();
        }
        
        currentColor = newColor;

        if (els.colorPreview) els.colorPreview.style.backgroundColor = newColor;
        if (els.visualColorPicker) els.visualColorPicker.value = newColor;

        const viz = getVisualizer();
        if (viz) viz.setColor(newColor);
        document.querySelectorAll('.cymatic-color-picker[data-class="22"][data-color="1"]').forEach(p => p.value = newColor);
        const fc1 = document.getElementById('cymaticsFloatingColor1');
        if (fc1) fc1.value = newColor;

        // Update button labels to match color
        if (els.audioLabel) els.audioLabel.style.color = newColor;
        if (els.sessionLabel) els.sessionLabel.style.color = newColor;
        if (els.visualsLabel) els.visualsLabel.style.color = newColor;

        // Show back button if we have history
        if (els.prevColorBtn) {
            if (colorHistory.length > 0) {
                els.prevColorBtn.classList.remove('hidden');
            } else {
                els.prevColorBtn.classList.add('hidden');
            }
        }
    }

    // Setup Matrix specific controls
    // Legacy setupMatrixControls removed to use main function (line 3918)


    if (els.visualColorPicker) {
        els.visualColorPicker.addEventListener('input', (e) => {
            updateColorWithHistory(e.target.value);
        });
    }

    if (els.randomColorBtn) {
        els.randomColorBtn.addEventListener('click', () => {
            // Generate random vibrant color
            const randomHex = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
            updateColorWithHistory(randomHex);
        });
    }

    if (els.prevColorBtn) {
        els.prevColorBtn.addEventListener('click', () => {
            if (colorHistory.length > 0) {
                const prevColor = colorHistory.pop();
                updateColorWithHistory(prevColor, true);
            }
        });
    }

    if (els.saveColorBtn) {
        els.saveColorBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof window.saveActiveColorFavorite === 'function') {
                await window.saveActiveColorFavorite(currentColor);
            }
        });
    }

    if (els.vibrationToggleBtn) {
        els.vibrationToggleBtn.addEventListener('click', () => {
            state.visualVibration = !state.visualVibration;
            const viz = getVisualizer();
            if (viz && viz.setVibrationEnabled) {
                viz.setVibrationEnabled(state.visualVibration);
            }
            updateVibrationUI();
        });
    }

    function updateVibrationUI() {
        if (!els.vibrationToggleBtn) return;
        if (state.visualVibration) {
            els.vibrationToggleBtn.classList.remove('text-[var(--text-muted)]');
            els.vibrationToggleBtn.classList.add('text-[var(--accent)]');
            els.vibrationToggleBtn.title = "Visual Vibration: ON";
        } else {
            els.vibrationToggleBtn.classList.remove('text-[var(--accent)]');
            els.vibrationToggleBtn.classList.add('text-[var(--text-muted)]');
            els.vibrationToggleBtn.title = "Visual Vibration: OFF (Static)";
        }
    }
    // Update initial UI state
    updateVibrationUI();

    // Export Controls
    if (els.modalDlBtn) els.modalDlBtn.addEventListener('click', startExport);
    if (els.quickExportBtn) els.quickExportBtn.addEventListener('click', () => {
        // Use current loop count value (don't reset)
        if (els.formatSelect) els.formatSelect.value = 'wav-16';
        startExport();
    });
    if (els.cancelExportBtn) els.cancelExportBtn.addEventListener('click', cancelExport);

    // Profile Modal
    if (els.closeProfileBtn) {
        els.closeProfileBtn.onclick = () => els.profileModal.classList.remove('active');
    }

    if (els.loopCountInput) els.loopCountInput.addEventListener('input', updateExportPreview);
    if (els.formatSelect) els.formatSelect.addEventListener('input', updateExportPreview);

    // Register Callbacks
    registerUICallback(updateUIState);
    registerAuthCallback((user) => {
        // Update Profile Button Avatar if user logs in
        // Handled by auth-controller
    });

    // Register Classical State Listener to sync Main Play Button
    onClassicalStateChange((isPlaying) => {
        updateUIState(isPlaying || state.isPlaying);
    });

    // Listen for cross-tab audio stop events so yielded tabs reset audio, visuals, timer, and play/pause icons
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !window._mwExternalAudioStopBound) {
        window._mwExternalAudioStopBound = true;
        window.addEventListener('mindwave:external-audio-stop', handleExternalAudioStop);
    }

    // Listen for custom load event from auth-controller
    window.addEventListener('load-mix', (e) => {
        loadSettings({ settings: e.detail.settings });
        // Ensure UI sidebars close if needed
        els.libraryPanel.classList.add('translate-x-full');
    });

    // Init Components


    // Safe Initialization Pattern
    try { initMixer(); } catch (e) { console.error("Mixer Init Failed:", e); }
    try { restoreStateFromLocal(); } catch (e) { console.error("State Restore Failed:", e); }
    try { if (typeof renderFavorites === 'function') renderFavorites(); } catch (e) { console.error("Favorites Init Failed:", e); }

    // Initialization happened after applyVisualDefaults moved up


    // Theme - force default (emerald) if no saved theme or if it's a light theme that shouldn't be default
    const savedTheme = localStorage.getItem('mindwave_theme');
    const lightThemes = ['cloud', 'dawn', 'paper', 'ash'];
    if (!savedTheme || (savedTheme === 'cloud' || savedTheme === 'dawn') && !lightThemes.includes(savedTheme)) {
        // Clear and set to default emerald theme
        localStorage.removeItem('mindwave_theme');
        setTheme('default');
    } else {
        setTheme(savedTheme);
    }


    // Check disclaimer acceptance from localStorage
    state.disclaimerAccepted = localStorage.getItem('mindwave_disclaimer_accepted') === 'true';

    // Initialize Timer & Disclaimer UI
    setupTimerUI();
    setupDisclaimerUI();
    setupModeToggle(); // NEW
    setupHyperGammaUI(); // NEW
    setupSweepUI(); // NEW
    setupStatsUI(); // NEW - Session Analytics
    setupGalaxyControls(); // RESTORED MAR 11

    // Mobile Bottom Navigation Handlers
    // ... (existing code) ...

    // IMMEDIATE DISPLAY: Reveal controls now, don't wait for visualizer
    const footer = document.getElementById('bottomControlBar');
    const header = document.getElementById('topControlBar');
    if (footer) {
        updateBottomBarWidth();
        updateDockScaling(); // Ensure scaling is applied immediately
        footer.classList.remove('idle-hidden'); // EXPLICITLY REMOVE
        footer.style.opacity = '1';
        footer.classList.remove('no-transition');
    }
    if (header) {
        header.style.opacity = '1';
        header.classList.remove('no-transition');
    }

    // DEFERRED INITIALIZATION: Unblock Main Thread for Loading Screen Removal
    setTimeout(() => {
        console.log('[Controls] deferred setup starting...');
        setupDJPads(); // NEW - DJ Sound Pads
        setupPresenceUI(); // NEW - Social Pulse
        initGallery(); // Moved from line 219
        console.log('[Controls] deferred setup complete');
    }, 100);

    // SYNC SLIDER VALUES - Ensure displays match slider positions on load
    syncSliderDisplays();

    // Volume Warning on Master Slider
    if (els.masterVolSlider) {
        els.masterVolSlider.addEventListener('change', () => {
            if (isVolumeHigh()) {
                showVolumeWarning();
            }
        });
    }

    // Expose Global Window Functions
    window.setTheme = setTheme;
    window.setVisualMode = setVisualMode;
    // applyPreset and applyComboPreset are exposed at module level
    window.openProfile = openProfile;
    window.startSweepPreset = startSweepPresetUI; // NEW
    window.stopSweep = stopSweepUI; // NEW
    window.handleHyperGammaClick = handleHyperGammaClick; // NEW
    window.handlePlayClick = handlePlayClick;

    // PAYWALL HELPER: Handles Auth + Purchase
    const checkAccessAndPurchase = async (tier) => {
        // 1. Check if logged in
        if (!auth.currentUser) {
            // Show toast and open auth modal
            // We need to import showToast or use a fallback
            console.log('[Paywall] User not logged in. Opening auth modal.');
            alert("Please sign in or create an account to purchase Lifetime Access.");
            openAuthModal();
            return;
        }

        // 2. Check if already purchased (double check)
        const hasAccess = await hasPurchasedApp();
        if (hasAccess) {
            alert("You already have Lifetime Access! refreshing...");
            window.location.reload();
            return;
        }

        // 3. Proceed to Checkout
        try {
            goToCheckout(tier);
        } catch (e) {
            console.error('[Paywall] Checkout failed:', e);
            alert("Checkout Error: " + e.message);
        }
    };

    window.paywall = { goToCheckout, hasPurchasedApp, checkAccessAndPurchase }; // UPDATED

    // --- Visualizer Initialization & Defaults ---

    // Apply visual defaults once visualizer is actually loaded (lazy loader)
    const applyVisualDefaults = () => {
        console.log('[Controls] Applying visual defaults starting...');
        const viz = getVisualizer();
        if (!viz) {
            console.warn('[Controls] applyVisualDefaults: Visualizer not found');
            return;
        }

        try {
            // Default loadout on startup: Snow, Matrix, Ocean (waves), Tsunami
            const defaultLoadout = ['snowflake', 'matrix', 'waves', 'tsunami'];
            console.log('[Controls] Ensuring default visual loadout:', defaultLoadout);
            if (viz.activeModes) {
                defaultLoadout.forEach(mode => {
                    if (!viz.activeModes.has(mode)) viz.toggleMode(mode);
                });
                if (viz.activeModes.has('cymatics')) viz.toggleMode('cymatics');
            } 
            if (typeof viz.updateVisibility === 'function') {
                viz.updateVisibility();
            } 
            
            // Sync Color Picker explicitly to the loaded geometry engine
            const colorPicker = document.getElementById('visualColorPicker');
            if (colorPicker && typeof viz.setCymaticColor === 'function') {
                 viz.setCymaticColor(colorPicker.value);
            } 
            
            // Set Matrix to MindWave mode by default per user specification
            let cText = document.getElementById('cyberTextInput')?.value || "";
            if (cText.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cText.trim())) {
                cText = "";
                const cEl = document.getElementById('cyberTextInput');
                if (cEl) cEl.value = "";
            }
            let mText = document.getElementById('matrixTextInput')?.value || "";
            if (mText.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mText.trim())) {
                mText = "";
                const mEl = document.getElementById('matrixTextInput');
                if (mEl) mEl.value = "";
            }

            if (viz.setCyberLogicMode) viz.setCyberLogicMode('custom', cText);
            if (viz.setMatrixLogicMode) viz.setMatrixLogicMode('mindwave', mText);

            // Sync Matrix Mode buttons UI to MindWave
            const mWaveBtn = document.getElementById('matrixModeMindwave');
            const mRandBtn = document.getElementById('matrixModeRandom');
            const mCustBtn = document.getElementById('matrixModeCustom');
            if (mWaveBtn) {
                mWaveBtn.classList.add('bg-[var(--accent)]', 'text-[var(--bg-main)]', 'font-bold');
                mWaveBtn.classList.remove('text-[var(--text-muted)]');
            }
            if (mRandBtn) {
                mRandBtn.classList.remove('bg-[var(--accent)]', 'text-[var(--bg-main)]', 'font-bold');
                mRandBtn.classList.add('text-[var(--text-muted)]');
            }
            if (mCustBtn) {
                mCustBtn.classList.remove('bg-[var(--accent)]', 'text-[var(--bg-main)]', 'font-bold');
                mCustBtn.classList.add('text-[var(--text-muted)]');
            } 

            // Matrix Rainbow mode is forced to true on load per user request
            const isRainbowEnabled = true;

            if (viz.setMatrixRainbow) viz.setMatrixRainbow(isRainbowEnabled);
            const rainbowToggle = document.getElementById('matrixRainbowToggle');
            if (rainbowToggle) rainbowToggle.checked = isRainbowEnabled;

            // Sync UI labels
            if (setupUI.updateRainbowLabels) setupUI.updateRainbowLabels();

            // Sync UI buttons to match the constructor's active modes (no toggleMode calls needed)
            const buttons = [
                { el: els.sphereBtn, mode: 'sphere' },
                { el: els.cubeBtn, mode: 'box' },
                { el: els.dragonBtn, mode: 'dragon' },
                { el: els.galaxyBtn, mode: 'galaxy' },
                { el: els.flowBtn, mode: 'particles' },
                { el: els.lightspeedBtn, mode: 'lightspeed' },
                { el: els.lavaBtn, mode: 'lava' },
                { el: els.fireplaceBtn, mode: 'fireplace' },
                { el: els.rainBtn, mode: 'rainforest' },
                { el: els.zenBtn, mode: 'zengarden' },
                { el: els.oceanBtn, mode: 'waves' },
                { el: els.mandalaBtn, mode: 'mandala' },
                { el: els.cyberBtn, mode: 'cyber' },
                { el: els.matrixBtn, mode: 'matrix' },
                { el: els.snowflakeBtn, mode: 'snowflake' },
                { el: els.tsunamiBtn, mode: 'tsunami' },
                { el: els.cymaticsBtn, mode: 'cymatics' }
            ];
            buttons.forEach(({ el, mode }) => {
                if (!el) return;
                if (viz.activeModes.has(mode)) {
                    el.classList.add('toggle-active', 'active');
                    el.classList.remove('toggle-inactive');
                } else {
                    el.classList.remove('toggle-active', 'active');
                    el.classList.add('toggle-inactive');
                }
            });

            // Sync all visual button states and contextual settings panels
            syncActiveModePanels(viz.activeModes || defaultLoadout);
            const persistedSnowShape = (typeof localStorage !== 'undefined' && localStorage.getItem('mindwave_snow_shape') === 'logo') ? 'logo' : 'snowflake';
            if (typeof window.setSnowflakeShape === 'function') {
                window.setSnowflakeShape(persistedSnowShape, false);
            } else if (viz.setSnowShape) {
                viz.setSnowShape(persistedSnowShape);
            }

            // Reveal canvas and controls — everything is ready
            const canvas = document.getElementById('visualizer');
            if (canvas) {
                canvas.style.opacity = '1';
            }
            const footer = document.getElementById('bottomControlBar');
            const header = document.getElementById('topControlBar');

            if (footer) {
                // Ensure layout is current one last time
                updateBottomBarWidth();
                footer.style.opacity = '1';
                // Remove no-transition class AFTER first paint to enable future transitions
                setTimeout(() => footer.classList.remove('no-transition'), 100);
            }
            if (header) {
                updateTopBarWidth();
                header.style.opacity = '1';
                setTimeout(() => header.classList.remove('no-transition'), 100);
            }

            console.log('[Controls] Visualizer and controls revealed');

            console.log('[Controls] Visual defaults applied (streamlined)');
        } catch (e) {
            console.error('[Controls] Error in applyVisualDefaults:', e);
            const canvas = document.getElementById('visualizer');
            if (canvas) canvas.style.opacity = '1';
        }
    };

    // Register Listener BEFORE preloading starts to avoid race condition
    const vizNow = getVisualizer();
    if (vizNow) {
        console.log('[Controls] Visualizer already present, applying defaults immediately');
        applyVisualDefaults();
    } else {
        console.log('[Controls] Visualizer not found yet. Registering "visualizerReady" listener...');
        window.addEventListener('visualizerReady', () => {
            console.log('[Controls] Received "visualizerReady" event. Proceeding...');
            applyVisualDefaults();
        }, { once: true });
    }

    // Immediately sync default visual panels and button active states on load
    syncActiveModePanels(['snowflake', 'matrix', 'waves', 'tsunami']);

    // Defer visualizer loading until after UI is fully settled
    setTimeout(() => {
        console.log('[Controls] Deferring visualizer preload to unblock boot path...');
        // Only preload on idle or first interaction to prevent the "Stall"
        if (window.requestIdleCallback) {
            window.requestIdleCallback(() => preloadVisualizer());
        } else {
            setTimeout(() => preloadVisualizer(), 2000); // 2s delay fallback
        }
    }, 2000);

    // WATCHDOG: Force reveal visualizer if it hasn't loaded after 10 seconds
    setTimeout(() => {
        const canvas = document.getElementById('visualizer');
        if (canvas && canvas.style.opacity === '0') {
            console.warn('[Watchdog] Visualizer still hidden after 10s. Forcing reveal...');

            // Check if it was even dispatched
            if (window.VIZ_READY_DISPATCHED) {
                console.log('[Watchdog] Event was dispatched but not caught. Applying defaults manually.');
                applyVisualDefaults();
            } else {
                console.log('[Watchdog] Event never dispatched. Forcing opacity 1 regardless.');
                canvas.style.opacity = '1';
            }
        }
    }, 10000);

    // Sync slider displays & badge state without intercepting HTMLInputElement.prototype.value

    // Initialize UI State
    updateSyncUI();
    
    // Initialize Per-Visual Color Pickers
    initVisualColorPickers();

    // Initialize Click-to-Edit Parameter Values & High-Sensitivity Controls
    initEditableValueDisplays();
    initWheelSliderSetting();
    syncHeaderUserContext();
}
window.setupUI = setupUI; // EXPOSE GLOBALLY FOR DEBUGGING

const WHEEL_SLIDER_STORAGE_KEY = 'mindwave_wheel_sliders';

export function isWheelSliderEnabled() {
    try {
        return typeof localStorage !== 'undefined' && localStorage.getItem(WHEEL_SLIDER_STORAGE_KEY) === 'true';
    } catch (e) {
        return false;
    }
}

export function setWheelSliderEnabled(enabled) {
    const next = Boolean(enabled);
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(WHEEL_SLIDER_STORAGE_KEY, next ? 'true' : 'false');
        }
    } catch (e) {}
    const toggle = typeof document !== 'undefined' ? document.getElementById('wheelSliderToggle') : null;
    if (toggle && toggle.checked !== next) {
        toggle.checked = next;
    }
    return next;
}

function bindWheelRangeGuard() {
    if (typeof window === 'undefined' || typeof document === 'undefined' || window._mwWheelRangeGuardBound) return;
    window._mwWheelRangeGuardBound = true;
    document.addEventListener('wheel', (e) => {
        if (isWheelSliderEnabled()) return;
        const active = document.activeElement;
        if (active && active.tagName === 'INPUT' && active.type === 'range' && typeof active.blur === 'function') {
            active.blur();
        }
        const target = e.target;
        if (target && target.tagName === 'INPUT' && target.type === 'range' && typeof target.blur === 'function') {
            target.blur();
        }
    }, { capture: true, passive: true });
}

export function initWheelSliderSetting() {
    bindWheelRangeGuard();
    const toggle = typeof document !== 'undefined' ? document.getElementById('wheelSliderToggle') : null;
    if (!toggle) return;
    toggle.checked = isWheelSliderEnabled();
    if (!toggle.dataset.wheelToggleBound) {
        toggle.dataset.wheelToggleBound = 'true';
        toggle.addEventListener('change', (e) => {
            const enabled = setWheelSliderEnabled(Boolean(e.target?.checked));
            if (typeof showToast === 'function') {
                showToast(
                    enabled
                        ? 'Mouse wheel slider adjustment enabled'
                        : 'Mouse wheel slider adjustment turned off for smooth scrolling',
                    'info'
                );
            }
        });
    }
}

export function closeTopToolsMenu() {
    if (typeof document === 'undefined') return;
    const dropdown = document.getElementById('topMoreDropdown');
    const btn = document.getElementById('topMoreMenuBtn');
    const chevron = document.getElementById('topMoreMenuChevron');
    if (dropdown) dropdown.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (chevron) chevron.style.transform = '';
}

export function toggleTopToolsMenu(e) {
    if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
    if (typeof document === 'undefined') return;
    const dropdown = document.getElementById('topMoreDropdown');
    const btn = document.getElementById('topMoreMenuBtn');
    const chevron = document.getElementById('topMoreMenuChevron');
    if (!dropdown || !btn) return;

    const willOpen = dropdown.classList.contains('hidden');
    if (!willOpen) {
        closeTopToolsMenu();
        return;
    }

    dropdown.classList.remove('hidden');
    btn.setAttribute('aria-expanded', 'true');
    if (chevron) chevron.style.transform = 'rotate(180deg)';

    if (typeof btn.getBoundingClientRect === 'function' && typeof window !== 'undefined') {
        const rect = btn.getBoundingClientRect();
        const dropW = Math.min(340, Math.max(240, window.innerWidth - 24));
        const desiredLeft = rect.left + (rect.width / 2) - (dropW / 2);
        const clampedLeft = Math.max(12, Math.min(desiredLeft, window.innerWidth - dropW - 12));
        dropdown.style.top = `${Math.round(rect.bottom + 8)}px`;
        dropdown.style.left = `${Math.round(clampedLeft)}px`;
    }

    if (!window._mwTopToolsListenersBound) {
        window._mwTopToolsListenersBound = true;
        document.addEventListener('click', (evt) => {
            const d = document.getElementById('topMoreDropdown');
            const b = document.getElementById('topMoreMenuBtn');
            if (!d || d.classList.contains('hidden')) return;
            if (d.contains(evt.target) || (b && b.contains(evt.target))) return;
            closeTopToolsMenu();
        });
        document.addEventListener('keydown', (evt) => {
            if (evt.key === 'Escape') closeTopToolsMenu();
        });
        dropdown.querySelectorAll('.top-dropdown-item').forEach((item) => {
            item.addEventListener('click', () => {
                closeTopToolsMenu();
            });
        });
    }
}

export function syncHeaderUserContext() {
    if (typeof document === 'undefined') return;
    let isReturning = false;
    let isPremium = false;
    let storedTier = '';
    let specialTier = '';
    try {
        if (typeof localStorage !== 'undefined') {
            isReturning = localStorage.getItem('mindwave_onboarding_complete') === 'true';
            isPremium = localStorage.getItem('mindwave_premium') === 'true' || localStorage.getItem('mindwave_premium_unlocked') === 'true';
            storedTier = (localStorage.getItem('mindwave_tier') || '').toLowerCase();
            specialTier = localStorage.getItem('mindwave_special_tier') || '';
        }
    } catch (e) {}

    const signedIn = Boolean(state?.currentUser && !state.currentUser.isAnonymous);

    // Subtle new-user highlight on Guide button until onboarding completes
    const tutorialBtn = document.getElementById('tutorialBtn');
    if (tutorialBtn && tutorialBtn.classList) {
        tutorialBtn.classList.toggle('mw-new-user-highlight', !isReturning);
    }

    // Update top Profile/Settings pill label for new vs existing users
    const profileBtnLabel = document.getElementById('profileBtnLabel');
    if (profileBtnLabel) {
        profileBtnLabel.textContent = (signedIn || isReturning) ? 'Settings' : 'Account';
    }

    // Sync right sidebar header subscription name directly above the quick studio strip
    const rightTierTitle = document.getElementById('rightPanelTierTitle');
    if (rightTierTitle) {
        let label = 'MindWave Free';
        if (specialTier === 'NirvanaPeace') {
            label = 'MindWave Peace';
        } else if (specialTier === 'Yogananda' || storedTier === 'nirvana' || state?.userTier === 'nirvana') {
            label = 'MindWave Nirvana';
        } else if (isPremium || state?.isLifetime || (state?.userTier && state.userTier !== 'free')) {
            label = 'MindWave Pro';
        }
        rightTierTitle.textContent = label;
    }
}

window.isWheelSliderEnabled = isWheelSliderEnabled;
window.setWheelSliderEnabled = setWheelSliderEnabled;
window.toggleTopToolsMenu = toggleTopToolsMenu;
window.closeTopToolsMenu = closeTopToolsMenu;
window.syncHeaderUserContext = syncHeaderUserContext;

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !window._mwHeaderCtxBound) {
    window._mwHeaderCtxBound = true;
    window.addEventListener('mindwave:tier-updated', () => syncHeaderUserContext());
}

/**
 * Click-to-Edit Parameter Values & High-Sensitivity Controls
 * Enables clicking on any parameter badge/label (e.g., beatValue, baseValue, volValue, etc.)
 * to enter exact numeric values with the keyboard, while keeping sliders in sync.
 * Also provides wheel tuning and fine-grain decimal support on sliders.
 */
export function initEditableValueDisplays() {
    const findSliderForValue = (valEl) => {
        const id = valEl.id;
        if (id) {
            let candidateId = id.replace(/Value$/, 'Slider').replace(/Val$/, 'Slider');
            if (candidateId !== id) {
                const s = document.getElementById(candidateId);
                if (s && s.type === 'range') return s;
            }
            const map = {
                'baseValue': 'baseSlider',
                'beatValue': 'beatSlider',
                'volValue': 'volSlider',
                'masterVolValue': 'masterVolSlider',
                'atmosMasterValue': 'atmosMasterSlider',
                'balanceValue': 'balanceSlider',
                'dimmerValue': 'globalDimmerSlider',
                'dimmerVal': 'globalDimmerSlider',
                'speedValue': 'visualSpeedSlider',
                'visualSpeedVal': 'visualSpeedSlider',
                'audioSensitivityVal': 'audioSensitivitySlider',
                'geoComplexityVal': 'geoComplexitySlider',
                'mouseInfluenceValue': 'mouseInfluenceSlider'
            };
            if (map[id]) {
                const s = document.getElementById(map[id]);
                if (s) return s;
            }
        }
        const container = valEl.closest('.mw-slider-container, .sidebar-section, .flex-col, .flex, div');
        if (container) {
            const s = container.querySelector('input[type="range"]');
            if (s) return s;
        }
        return null;
    };

    const valueSelectors = '.premium-value-badge, .premium-value, [id$="Value"], [id$="Val"]';
    const valueElements = document.querySelectorAll(valueSelectors);

    valueElements.forEach(valEl => {
        if (valEl.dataset.editableBound === 'true') return;
        if (valEl.id === 'audioModeBadge') return;
        if (valEl.closest('button') && !valEl.id.includes('Value') && !valEl.id.includes('Val')) return;

        const slider = findSliderForValue(valEl);
        if (!slider) return;

        valEl.dataset.editableBound = 'true';
        valEl.classList.add('editable-value');
        valEl.setAttribute('title', 'Click to type exact value with keyboard');

        valEl.addEventListener('click', (e) => {
            e.stopPropagation();
            if (valEl.classList.contains('is-editing')) return;

            valEl.classList.add('is-editing');
            const originalText = valEl.textContent.trim();

            let rawNum = '';
            if (slider && !isNaN(parseFloat(slider.value))) {
                if (slider.max === '1' && (slider.id.includes('vol') || slider.id.includes('Vol') || slider.id.includes('Dimmer') || originalText.includes('%'))) {
                    rawNum = String(Math.round(parseFloat(slider.value) * 100));
                } else {
                    rawNum = String(slider.value);
                }
            } else {
                const match = originalText.match(/-?[\d.]+/);
                rawNum = match ? match[0] : '';
            }

            let unit = '';
            if (originalText.includes('Hz')) unit = 'Hz';
            else if (originalText.includes('%')) unit = '%';
            else if (originalText.endsWith('x')) unit = 'x';

            const input = document.createElement('input');
            input.type = 'text';
            input.inputMode = 'decimal';
            input.className = 'editable-value-input';
            input.value = rawNum;

            valEl.textContent = '';
            valEl.appendChild(input);

            requestAnimationFrame(() => {
                input.focus();
                input.select();
            });

            let committed = false;
            const commit = () => {
                if (committed) return;
                committed = true;
                valEl.classList.remove('is-editing');

                const valStr = input.value.trim();
                const parsed = parseFloat(valStr);

                if (!isNaN(parsed)) {
                    let targetVal = parsed;
                    const isPercent = unit === '%' || (slider && slider.max === '1' && (slider.id.includes('vol') || slider.id.includes('Vol') || slider.id.includes('Dimmer')));

                    if (isPercent && slider.max === '1') {
                        if (parsed > 1.0) targetVal = parsed / 100;
                    }

                    if (slider) {
                        const min = slider.min !== '' ? parseFloat(slider.min) : -Infinity;
                        const max = slider.max !== '' ? parseFloat(slider.max) : Infinity;
                        targetVal = Math.min(Math.max(targetVal, min), max);

                        slider.value = targetVal;
                        slider.dispatchEvent(new Event('input', { bubbles: true }));
                        slider.dispatchEvent(new Event('change', { bubbles: true }));

                        if (slider.id === 'baseSlider' || slider.id === 'beatSlider') {
                            if (typeof updateFrequencies === 'function') updateFrequencies();
                        }
                    }

                    if (unit === 'Hz') {
                        const decimals = (targetVal.toString().split('.')[1] || '').length;
                        const precision = Math.min(Math.max(decimals, 1), 2);
                        valEl.textContent = `${targetVal.toFixed(precision)} Hz`;
                    } else if (unit === '%') {
                        valEl.textContent = `${Math.round(isPercent ? targetVal * 100 : targetVal)}%`;
                    } else if (unit === 'x') {
                        valEl.textContent = `${targetVal.toFixed(1)}x`;
                    } else {
                        valEl.textContent = String(targetVal);
                    }
                } else {
                    valEl.textContent = originalText;
                }
            };

            const cancel = () => {
                if (committed) return;
                committed = true;
                valEl.classList.remove('is-editing');
                valEl.textContent = originalText;
            };

            input.addEventListener('keydown', (ke) => {
                if (ke.key === 'Enter') {
                    ke.preventDefault();
                    commit();
                } else if (ke.key === 'Escape') {
                    ke.preventDefault();
                    cancel();
                }
            });

            input.addEventListener('blur', () => {
                commit();
            });
        });

        const handleWheel = (e) => {
            if (!isWheelSliderEnabled()) return;
            e.preventDefault();
            const step = parseFloat(slider.step) || 0.1;
            const dir = e.deltaY < 0 ? 1 : -1;
            const cur = parseFloat(slider.value) || 0;
            const min = slider.min !== '' ? parseFloat(slider.min) : -Infinity;
            const max = slider.max !== '' ? parseFloat(slider.max) : Infinity;
            const next = Math.min(Math.max(Math.round((cur + dir * step) * 1000) / 1000, min), max);

            slider.value = next;
            slider.dispatchEvent(new Event('input', { bubbles: true }));
            slider.dispatchEvent(new Event('change', { bubbles: true }));

            if (slider.id === 'baseSlider' || slider.id === 'beatSlider') {
                if (typeof updateFrequencies === 'function') updateFrequencies();
            }
        };

        bindWheelRangeGuard();
        valEl.addEventListener('wheel', handleWheel, { passive: false });
        if (!slider.dataset.wheelBound) {
            slider.dataset.wheelBound = 'true';
            slider.addEventListener('wheel', handleWheel, { passive: false });
        }
    });
}
window.initEditableValueDisplays = initEditableValueDisplays;


// --- NATIVE BACKGROUND AUDIO HACK ---
// A silent looping audio element forces WKWebView to keep the JS engine alive
window.bgAudioHack = null;
export function initBackgroundAudioHack() {
    if (window.bgAudioHack) return;
    const audio = document.createElement('audio');
    audio.id = 'bgAudioHack';
    audio.loop = true;
    audio.crossOrigin = 'anonymous';
    audio.volume = 0.01;
    // Tiny Base64 silent WAV
    audio.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
    document.body.appendChild(audio);
    window.bgAudioHack = audio;
}

// --- PLAY BUTTON HANDLER ---
let lastPlayClickTime = 0;

export async function handlePlayClick() {
    // Debounce: Prevent double-triggers (e.g. ghost clicks)
    const now = Date.now();
    if (now - lastPlayClickTime < 300) {
        console.log('[Controls] Play click debounced');
        return;
    }
    lastPlayClickTime = now;
    // Check disclaimer first
    if (!state.disclaimerAccepted) {
        showDisclaimerModal();
        return;
    }

    // RESUME CASE: If we are in the middle of stopping (fading out), cancel it and resume!
    if (state.isStopping) {
        console.log('[Controls] Fast Resume triggered!');
        cancelFadeOut();
        fadeIn(1.0);
        state.isStopping = false;
        syncAllButtons();
        return;
    }

    if (isAudioPlaying() || isClassicalPlaying()) {
        // STOPPING
        console.log('[Controls] Play Click -> STOPPING... (isPlaying:', isAudioPlaying(), ')');

        // 1. Mark as stopping so UI knows we are "paused" even if audio is fading
        state.isStopping = true;

        // Pause all independent HTML media
        document.querySelectorAll('audio, video').forEach(media => {
            if (!media.paused) {
                media.dataset.wasPlaying = 'true';
                media.pause();
            } else {
                media.dataset.wasPlaying = 'false';
            }
        });

        // 2. Pause visuals when stopping audio
        pauseVisuals();
        console.log('[Controls] Visuals paused.');

        // 3. Force UI update immediately to show Play icon (Pause state)
        syncAllButtons();

        // 4. Perform the actual stop logic (with fade)
        stopSession();
        if (isClassicalPlaying()) stopClassical();
        if (typeof window !== 'undefined') {
            try { if (window.stopStory) window.stopStory(); } catch (e) { }
            try { if (window.stopCustomAudio) window.stopCustomAudio(); } catch (e) { }
            try { if (window.stopAllLoops) window.stopAllLoops(); } catch (e) { }
            try { if (window.stopVoiceGuide) window.stopVoiceGuide(); } catch (e) { }
            try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
        }
        endSessionTracking(false);

        console.log('[Controls] Calling fadeOut(1.5)...');
        fadeOut(1.5, () => {
            console.log('[Controls] fadeOut complete callback -> calling stopAudio()');
            stopAudio();
            state.isStopping = false; // Reset flag when actually stopped
            syncAllButtons(); // Sync after audio fully stopped
            console.log('[Controls] Stop sequence finished.');
        });

        hideTimerUI();
    } else {
        // STARTING
        try {
            // Resume any previously playing independent HTML media
            document.querySelectorAll('audio, video').forEach(media => {
                if (media.dataset.wasPlaying === 'true') {
                    media.play().catch(e => console.warn('Media resume failed:', e));
                }
            });

            // 1. Resume visuals FIRST so they're ready when audio starts
            resumeVisuals();

            // 2. Start audio and fade in
            await startAudio();
            fadeIn(1.5);
            
            // Start the background audio hack to prevent WKWebView suspension
            if (!window.bgAudioHack) initBackgroundAudioHack();
            if (window.bgAudioHack) {
                window.bgAudioHack.play().catch(e => console.warn('Background hack blocked by browser:', e));
            }

            // 3. Sync buttons IMMEDIATELY to show pause state
            syncAllButtons();

            // 4. Start analytics tracking
            const beatFreq = parseFloat(els.beatSlider?.value || 10);
            let presetName = 'Custom';
            if (beatFreq < 4) presetName = 'Delta';
            else if (beatFreq < 8) presetName = 'Theta';
            else if (beatFreq < 14) presetName = 'Alpha';
            else if (beatFreq < 30) presetName = 'Beta';
            else if (beatFreq < 50) presetName = 'Gamma';
            else presetName = 'Hyper-Gamma';
            startSessionTracking(presetName);

            // 5. Start session timer (0 = infinite/count-up)
            const duration = parseInt(els.sessionDuration?.value || 0);

            startSession(duration, {
                onTick: updateTimerUI,
                onComplete: handleSessionComplete
            });
            showTimerUI();

        } catch (e) {
            console.error("Start Audio Failed", e);
        }
    }
}

// --- AUDIO TOGGLE HANDLER (Left button) ---
async function handleAudioToggle() {
    if (!state.disclaimerAccepted) {
        showDisclaimerModal();
        return;
    }

    const audioPlaying = isAudioPlaying() || isClassicalPlaying();

    if (state.isAudioStopping) {
        console.log('[Controls] Fast resume triggered during audio fade-out!');
        cancelStopAudio();
        cancelFadeOut();
        state.isAudioStopping = false;
        state.isPlaying = true;
        document.querySelectorAll('audio, video').forEach(media => {
            if (media.dataset.wasPlaying === 'true') {
                media.play().catch(e => console.warn('Media resume failed:', e));
            }
        });
        fadeIn(1.5);
        syncAllButtons();
        return;
    }

    if (audioPlaying) {
        // Stop audio only
        console.log('[Controls] Audio Toggle -> Stopping audio...');

        // 1. Mark as stopping so UI shows stopped state immediately
        state.isAudioStopping = true;

        // Pause all independent HTML media
        document.querySelectorAll('audio, video').forEach(media => {
            if (!media.paused) {
                media.dataset.wasPlaying = 'true';
                media.pause();
            } else {
                media.dataset.wasPlaying = 'false';
            }
        });

        // 2. Force UI update immediately to show Play icon
        syncAllButtons();

        // 3. Perform the actual stop logic (with fade)
        stopSession();
        if (isClassicalPlaying()) stopClassical();
        if (typeof window !== 'undefined') {
            try { if (window.stopStory) window.stopStory(); } catch (e) { }
            try { if (window.stopCustomAudio) window.stopCustomAudio(); } catch (e) { }
            try { if (window.stopAllLoops) window.stopAllLoops(); } catch (e) { }
            try { if (window.stopVoiceGuide) window.stopVoiceGuide(); } catch (e) { }
            try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
        }
        endSessionTracking(false);
        fadeOut(1.5, () => {
            stopAudio();
            state.isAudioStopping = false; // Reset flag when actually stopped
            syncAllButtons(); // Sync after audio fully stops
        });
        hideTimerUI();
    } else {
        // Start audio only
        try {
            // Resume any previously playing independent HTML media
            document.querySelectorAll('audio, video').forEach(media => {
                if (media.dataset.wasPlaying === 'true') {
                    media.play().catch(e => console.warn('Media resume failed:', e));
                }
            });

            await startAudio();
            fadeIn(1.5);

            const beatFreq = parseFloat(els.beatSlider?.value || 10);
            let presetName = 'Custom';
            if (beatFreq < 4) presetName = 'Delta';
            else if (beatFreq < 8) presetName = 'Theta';
            else if (beatFreq < 14) presetName = 'Alpha';
            else if (beatFreq < 30) presetName = 'Beta';
            else if (beatFreq < 50) presetName = 'Gamma';
            else presetName = 'Hyper-Gamma';
            startSessionTracking(presetName);

            syncAllButtons();
        } catch (e) {
            console.error("Start Audio Failed", e);
        }
    }
}

// --- VISUAL TOGGLE HANDLER (Right button) ---
function handleVisualToggle() {
    if (isVisualsPaused()) {
        // Resume visuals
        console.log('[Controls] Visual Toggle -> Resuming visuals...');
        resumeVisuals();
        syncAllButtons();
    } else {
        // Pause visuals
        console.log('[Controls] Visual Toggle -> Pausing visuals...');
        pauseVisuals();
        syncAllButtons();
    }
}

// --- SYNC AUDIO BUTTON ---
function syncAudioButton(isPlaying) {
    if (!els.audioPlayBtn) return;

    if (isPlaying) {
        els.audioPlayIcon?.classList.add('hidden');
        els.audioPauseIcon?.classList.remove('hidden');
        els.audioPlayBtn.classList.add('playing');
        els.audioPlayBtn.style.boxShadow = "0 0 20px var(--accent-glow)";
    } else {
        els.audioPlayIcon?.classList.remove('hidden');
        els.audioPauseIcon?.classList.add('hidden');
        els.audioPlayBtn.classList.remove('playing');
        els.audioPlayBtn.style.boxShadow = "";
    }
}

// --- SYNC VISUAL BUTTON ---
function syncVisualButton(isPlaying) {
    if (!els.visualPlayBtn) return;

    if (isPlaying) {
        els.visualPlayIcon?.classList.add('hidden');
        els.visualPauseIcon?.classList.remove('hidden');
        els.visualPlayBtn.classList.add('playing');
        els.visualPlayBtn.style.boxShadow = "0 0 20px var(--accent-glow)";
    } else {
        els.visualPlayIcon?.classList.remove('hidden');
        els.visualPauseIcon?.classList.add('hidden');
        els.visualPlayBtn.classList.remove('playing');
        els.visualPlayBtn.style.boxShadow = "";
    }
}


// --- SYNC MAIN PLAY BUTTON ---
function syncMainButton(isPlaying) {
    if (!els.playBtn) return;

    if (isPlaying) {
        els.playIcon?.classList.add('hidden');
        els.pauseIcon?.classList.remove('hidden');
        els.playBtn.classList.add('playing');
        els.playBtn.style.boxShadow = "0 0 30px var(--accent-glow)";
    } else {
        els.playIcon?.classList.remove('hidden');
        els.pauseIcon?.classList.add('hidden');
        els.playBtn.classList.remove('playing');
        els.playBtn.style.boxShadow = "";
    }

    // Mobile play button sync
    if (els.mobilePlayIcon) els.mobilePlayIcon.classList.toggle('hidden', isPlaying);
    if (els.mobilePauseIcon) els.mobilePauseIcon.classList.toggle('hidden', !isPlaying);
    if (els.mobilePlayBtn) els.mobilePlayBtn.classList.toggle('playing', isPlaying);
}

// --- UNIFIED BUTTON SYNC ---
// Single source of truth: queries actual state and syncs all three buttons
export function syncAllButtons() {
    // Query actual states - these are the single sources of truth
    const audioPlaying = (isAudioPlaying() || isClassicalPlaying()) && !state.isStopping && !state.isAudioStopping;
    const visualsPlaying = !isVisualsPaused();

    // Main button shows pause if EITHER audio OR visuals are active
    const isAnyPlaying = audioPlaying || visualsPlaying;

    // Sync all buttons based on actual state
    syncAudioButton(audioPlaying);
    syncVisualButton(visualsPlaying);
    syncMainButton(isAnyPlaying);

    // Update status indicator
    if (isAnyPlaying) {
        els.statusIndicator?.classList.remove('bg-slate-600');
        els.statusIndicator?.classList.add('bg-teal-400', 'animate-pulse');
    } else {
        els.statusIndicator?.classList.add('bg-slate-600');
        els.statusIndicator?.classList.remove('bg-teal-400', 'animate-pulse');
    }

    console.log(`[Buttons] Synced - audio: ${audioPlaying}, visual: ${visualsPlaying} → main: ${isAnyPlaying ? 'PAUSE' : 'PLAY'} `);
}
// --- AI GOAL GENERATOR ---
async function handleAIGenerate() {
    const goal = els.aiGoalInput?.value.trim();
    if (!goal) return;

    // Loading State
    els.aiBtnText?.classList.add('hidden');
    els.aiBtnSpinner?.classList.remove('hidden');
    els.aiGenerateBtn.disabled = true;

    // Simulate "AI" processing delay
    setTimeout(async () => {
        // 1. Check for Story Match
        const storyMatch = findBestStoryForGoal(goal);
        const aiResult = calculateFrequencyFromGoal(goal);

        if (storyMatch) {
            console.log('[AI] Found Story Match:', storyMatch.title);

            // Override story's recommended frequencies with AI intent if relevant
            if (aiResult) {
                // We'll temporarily modify the story object (or just pass the override)
                // For now, let's just use the story's play logic but apply our frequencies after.
                await playStory(storyMatch.id);

                // Fine-tune after story starts
                setTimeout(async () => {
                    await applyAIPreset(aiResult);
                    if (els.aiInsight) {
                        els.aiInsight.textContent = `Matching Story: "${storyMatch.title}" — ${aiResult.insight}`;
                        els.aiInsight.classList.remove('hidden');
                    }
                }, 500);
            } else {
                await playStory(storyMatch.id);
                // Total Immersion: Stories
                if (window.setVisualMode) window.setVisualMode(['rainforest', 'zengarden']);
            }
        } else {
            // 2. Regular Multi-stage Intent
            const sequence = parseComplexGoal(goal);
            if (sequence.length > 0) {
                state.sessionQueue = sequence;
                await applyNextAIStage();
            }
        }

        // Reset UI
        els.aiBtnText?.classList.remove('hidden');
        els.aiBtnSpinner?.classList.add('hidden');
        els.aiGenerateBtn.disabled = false;
    }, 800);
}

async function applyNextAIStage() {
    if (!state.sessionQueue || state.sessionQueue.length === 0) {
        showToast('All stages of your session are complete. 🧘', 'success');
        return;
    }

    const stage = state.sessionQueue.shift();
    console.log('[AI Stage] Applying:', stage.preset, 'Soundscapes:', stage.soundscapes, 'Duration:', stage.duration);

    // Apply main frequency preset and soundscapes
    await applyAIPreset(stage);

    // Show Insight
    if (els.aiInsight) {
        els.aiInsight.textContent = (state.sessionQueue.length > 0 ? "[Stage 1] " : "") + stage.insight;
        els.aiInsight.classList.remove('hidden');
        els.aiInsight.classList.add('animate-[fade-in_0.5s_ease]');
    }

    // Handle Duration / Timer integration
    if (stage.duration) {
        console.log(`[AI Timer] Setting session for ${stage.duration} minutes`);
        startSession(stage.duration, {
            onTick: updateTimerUI,
            onComplete: () => {
                if (state.sessionQueue.length > 0) {
                    showToast('Next stage starting...', 'info');
                    applyNextAIStage();
                } else {
                    handleSessionComplete();
                }
            }
        });
        showTimerUI();
    }
}

export async function applyAIPreset(result) {
    console.log('[AI] Applying Preset:', result.preset, 'Visuals:', result.visuals, 'Intensity:', result.intensity);

    // Lock visuals to prevent accidental overrides during "Force Mode"
    state.aiVisualsLocked = true;
    showToast('AI Focus Mode Active 🔒', 'info');

    // 0. Handle Intensity (Volume Scaling)
    const baseVol = 0.5;
    const scaledVol = Math.min(1.0, baseVol * (result.intensity || 1.0));
    if (els.volSlider) {
        els.volSlider.value = scaledVol;
        if (typeof updateBeatsVolume === 'function') updateBeatsVolume(scaledVol);
    }

    // 1. Reset current soundscapes first
    resetAllSoundscapes();

    // 2. Clear current visuals
    const viz = getVisualizer();
    if (viz && viz.activeModes) {
        const active = Array.from(viz.activeModes);
        active.forEach(m => viz.toggleMode(m));
    }

    // 3. Apply Carrier Override (if present)
    if (result.carrier && els.baseSlider) {
        console.log('[AI] Overriding carrier frequency to:', result.carrier);
        els.baseSlider.value = result.carrier;
        if (els.baseValue) els.baseValue.textContent = parseFloat(result.carrier).toFixed(1) + ' Hz';
    }

    // 4. Apply main frequency preset
    await applyPreset(result.preset, null, true, true);

    // 5. Enable soundscapes with intensity mapping
    result.soundscapes.forEach(id => {
        const scVol = 0.5 * (result.intensity || 1.0);
        updateSoundscape(id, 'vol', Math.min(1.0, scVol));
    });

    // 6. Enable visuals if suggested (Total Immersion)
    if (result.visuals && Array.isArray(result.visuals)) {
        const visualMap = {
            'flow': 'particles',
            'zen': 'zengarden',
            'matrix': 'matrix',
            'rain': 'rainforest'
        };

        // Apply Speed & Brightness if available
        if (viz && (result.speed !== undefined || result.brightness !== undefined)) {
            console.log('[AI] Visual Parameters:', { speed: result.speed, brightness: result.brightness });

            // Speed
            if (result.speed !== undefined && viz.setGlobalSpeed) {
                viz.setGlobalSpeed(result.speed);
            }

            // Brightness (Intensity)
            if (result.brightness !== undefined && viz.setGlobalBrightness) {
                viz.setGlobalBrightness(result.brightness);
            }
        }

        result.visuals.forEach(v => {
            const vizMode = visualMap[v] || v;
            // Pass 'true' to forceState to bypass lock we just set
            setVisualMode(vizMode, true);
        });
    }

    // 7. Force UI Sync
    initMixer();

    showToast(`Total Immersion: ${result.preset.toUpperCase()}`, 'success');
}

/**
 * Public wrapper to apply AI-derived intent.
 * Used for auto-tuning session from survey.
 */
export async function applyAIIntent(intent) {
    console.log('[AI] Applying Intent:', intent);
    const result = calculateFrequencyFromGoal(intent);
    if (result) {
        await applyAIPreset(result);
        ambientSynth.setMood(intent); // Tune generative music to Solfeggio roots
        biometrics.setIntent(intent); // Update biometrics adaptive engine
        return result.insight;
    }
    return null;
}


// --- SOCIAL PRESENCE (PULSE) ---
function setupPresenceUI() {
    // Start Heartbeat immediately (Anonymous tracks as 'anonymous')
    startPresenceHeartbeat();

    // Subscribe to counts
    subscribeToPresenceCounts((data) => {
        state.lastPresenceData = data;
        if (!els.presenceText) return;

        const count = data.total;
        const preset = state.activePresetType || 'none';
        const presetCount = data.byPreset[preset] || 0;

        if (count > 1 && preset !== 'none') {
            els.presenceText.textContent = `${count} Pulse (${presetCount} in ${preset.toUpperCase()})`;
        } else {
            els.presenceText.textContent = count === 1 ? 'You are the Pulse' : `${count} Pulse Active`;
        }
    });
}

function updatePresenceOnPresetChange() {
    // Force immediate sync when preset changes
    syncPresence();
}


// --- TIMER UI FUNCTIONS ---

function formatIdleTimerPreview(minutes) {
    const mins = parseInt(minutes, 10) || 0;
    if (mins <= 0) return '00:00';
    return `${String(mins).padStart(2, '0')}:00`;
}

function syncTimerForActivePlayback() {
    const duration = parseInt(els.sessionDuration?.value || 0, 10) || 0;
    startSession(duration, {
        onTick: updateTimerUI,
        onComplete: handleSessionComplete
    });
    showTimerUI();
}

function setupTimerUI() {
    if (els.timerDisplay) {
        els.timerDisplay.style.opacity = '1';
        if (!isAudioPlaying() && !isClassicalPlaying()) {
            els.timerDisplay.textContent = formatIdleTimerPreview(els.sessionDuration?.value || 0);
        }
    }

    // Duration selector change handler
    if (els.sessionDuration) {
        els.sessionDuration.addEventListener('change', () => {
            const duration = parseInt(els.sessionDuration.value, 10) || 0;
            if (isAudioPlaying() || isClassicalPlaying()) {
                syncTimerForActivePlayback();
            } else if (els.timerDisplay) {
                els.timerDisplay.textContent = formatIdleTimerPreview(duration);
                els.timerDisplay.style.opacity = '1';
            }
        });
    }
}

function setupGalaxyControls() {
    const rx = document.getElementById('galaxySunRX');
    const ry = document.getElementById('galaxySunRY');
    const rz = document.getElementById('galaxySunRZ');

    const updateSun = () => {
        const viz = getVisualizer();
        // Check for 'galaxy' in activeModes directly via viz.activeModes
        if (viz && viz.activeModes && viz.activeModes.has('galaxy')) {
            if (rx) viz.sunRotationSpeedX = parseFloat(rx.value);
            if (ry) viz.sunRotationSpeedY = parseFloat(ry.value);
            if (rz) viz.sunRotationSpeedZ = parseFloat(rz.value);
        }
    };

    [rx, ry, rz].forEach(el => {
        if (el) el.addEventListener('input', updateSun);
    });

    console.log('[Controls] Galaxy Sun Controls Initialized');
}

// Toggles moved to top for global availability



function showTimerUI() {
    if (els.timerRing) {
        els.timerRing.style.opacity = '1';
        els.timerRing.classList.add('timer-active');
    }
    if (els.timerDisplay) {
        els.timerDisplay.style.opacity = '1';
        els.timerDisplay.classList.add('timer-active');
    }
    // Show session pause button
    if (els.sessionPauseBtn) {
        els.sessionPauseBtn.classList.remove('hidden');
        els.sessionPauseBtn.textContent = 'Pause';
    }
}

function hideTimerUI() {
    if (els.timerRing) {
        els.timerRing.style.opacity = '0';
        els.timerRing.classList.remove('timer-active');
    }
    if (els.timerDisplay) {
        // Keep timer visible in idle state so users can always read the selected duration
        els.timerDisplay.style.opacity = '1';
        els.timerDisplay.classList.remove('timer-active');
        els.timerDisplay.textContent = formatIdleTimerPreview(els.sessionDuration?.value || 0);
    }
    // Reset progress ring
    if (els.timerProgress) els.timerProgress.style.strokeDashoffset = '339.292';
    // Hide session pause button
    if (els.sessionPauseBtn) els.sessionPauseBtn.classList.add('hidden');
}

function updateTimerUI(data) {
    // Update countdown text
    if (els.timerDisplay) {
        els.timerDisplay.textContent = data.formatted;
    }

    // Update progress ring (circumference = 2 * PI * 54 = 339.292)
    if (els.timerProgress) {
        const circumference = 339.292;

        let offset;
        if (data.isInfinite) {
            // For infinite, maybe just keep it full or pulse? 
            // Let's keep it full (0 offset)
            offset = 0;
        } else {
            // standard countdown
            offset = circumference - (data.progress / 100) * circumference;
        }

        els.timerProgress.style.strokeDashoffset = offset;
    }
}

function handleSessionComplete() {
    console.log('[Session] Complete - playing chime and fading out...');
    // Mark session as completed in analytics
    endSessionTracking(true);
    // Play gentle completion chime
    playCompletionChime();
    fadeOut(3, () => {
        stopAudio();
        hideTimerUI();
        showToast('Session complete! 🧘', 'success');

        // Trigger Reflection Journal (Phase 5)
        // Only trigger for sessions longer than 2 minutes to reduce friction
        const sessionLength = parseInt(localStorage.getItem('mindwave_last_session_duration') || '0');
        if (sessionLength > 120) {
            setTimeout(() => showReflectionPrompt({ duration: sessionLength }), 1000);
        }
    });
}

// --- DISCLAIMER MODAL ---
function setupDisclaimerUI() {
    if (els.disclaimerAccept) {
        els.disclaimerAccept.addEventListener('change', () => {
            if (els.disclaimerContinueBtn) {
                els.disclaimerContinueBtn.disabled = !els.disclaimerAccept.checked;
            }
        });
    }

    if (els.disclaimerContinueBtn) {
        els.disclaimerContinueBtn.addEventListener('click', () => {
            state.disclaimerAccepted = true;
            localStorage.setItem('mindwave_disclaimer_accepted', 'true');
            hideDisclaimerModal();
            // Auto-start after accepting
            handlePlayClick();
        });
    }

    // Back button - close the disclaimer without accepting
    if (els.disclaimerBackBtn) {
        els.disclaimerBackBtn.addEventListener('click', () => {
            hideDisclaimerModal();
        });
    }
}

export function showDisclaimerModal() {
    if (els.disclaimerModal) {
        els.disclaimerModal.classList.remove('hidden');
        els.disclaimerModal.classList.add('active');
    }
}

function hideDisclaimerModal() {
    if (els.disclaimerModal) {
        els.disclaimerModal.classList.remove('active');
        els.disclaimerModal.classList.add('hidden');
    }
}
window.showDisclaimerModal = showDisclaimerModal;

// --- SLEEP TIMER UI CONTROLLER ---
window.setSleepTimerMinutes = function(mins, btn) {
    const statusEl = document.getElementById('sleepTimerStatus');
    const cancelBtn = document.getElementById('cancelSleepTimerBtn');
    const pills = document.querySelectorAll('#sleepTimerPills button');
    pills.forEach(p => {
        p.classList.remove('bg-[var(--accent)]/20', 'border-[var(--accent)]', 'text-white');
        p.classList.add('bg-white/5', 'border-white/10', 'text-[var(--text-muted)]');
    });
    if (btn) {
        btn.classList.remove('bg-white/5', 'border-white/10', 'text-[var(--text-muted)]');
        btn.classList.add('bg-[var(--accent)]/20', 'border-[var(--accent)]', 'text-white');
    }
    if (cancelBtn) cancelBtn.classList.remove('hidden');

    const formatTime = (secs) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    if (window.startSleepTimer) {
        window.startSleepTimer(mins, (remainingSecs) => {
            if (statusEl) statusEl.textContent = formatTime(remainingSecs);
        }, () => {
            window.stopSleepTimerUI();
        });
    }
    if (statusEl) statusEl.textContent = `${mins}:00`;
};

window.stopSleepTimerUI = function() {
    const statusEl = document.getElementById('sleepTimerStatus');
    const cancelBtn = document.getElementById('cancelSleepTimerBtn');
    const pills = document.querySelectorAll('#sleepTimerPills button');
    pills.forEach(p => {
        p.classList.remove('bg-[var(--accent)]/20', 'border-[var(--accent)]', 'text-white');
        p.classList.add('bg-white/5', 'border-white/10', 'text-[var(--text-muted)]');
    });
    if (cancelBtn) cancelBtn.classList.add('hidden');
    if (statusEl) statusEl.textContent = 'Off';
    if (window.cancelSleepTimer) window.cancelSleepTimer();
};

// --- MODE TOGGLE SETUP ---
const MODE_DESCRIPTIONS = {
    binaural: 'Requires stereo headphones for brain entrainment',
    isochronic: 'Pulsed tones - works with speakers or headphones',
    monaural: 'Combined beat - works with speakers or headphones'
};

function setupModeToggle() {
    if (!els.modeToggle) return;

    const buttons = els.modeToggle.querySelectorAll('.mode-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.dataset.mode;
            setAudioMode(mode);
            updateModeUI(mode);
        });
    });
}

function updateModeUI(mode) {
    if (!els.modeToggle) return;

    const buttons = els.modeToggle.querySelectorAll('.mode-btn');
    buttons.forEach(btn => {
        if (btn.dataset.mode === mode) {
            // Active style - theme-aware
            btn.classList.add('toggle-active');
            btn.classList.remove('toggle-inactive');
            btn.style.color = '';
        } else {
            // Inactive style - theme-aware
            btn.classList.remove('toggle-active');
            btn.classList.add('toggle-inactive');
            btn.style.color = '';
        }
    });

    if (els.modeLabel) {
        els.modeLabel.textContent = mode.charAt(0).toUpperCase() + mode.slice(1);
    }

    if (els.modeDescription) {
        els.modeDescription.textContent = MODE_DESCRIPTIONS[mode] || '';
    }
}

// --- JOURNEY UI SETUP (formerly Sweep) ---
function setupSweepUI() {
    // Listen for journey completion
    window.addEventListener('sweepComplete', () => {
        activeSweepPreset = null;
        updateSweepStatusUI(false, null);
        showToast('✨ Journey complete!', 'success');
    });
}

// --- STATS MODAL ---
function setupStatsUI() {
    if (els.statsBtn) {
        els.statsBtn.addEventListener('click', openStatsModal);
    }
    if (els.closeStatsBtn) {
        els.closeStatsBtn.addEventListener('click', closeStatsModal);
    }
    // Close on backdrop click
    if (els.statsModal) {
        els.statsModal.addEventListener('click', (e) => {
            if (e.target === els.statsModal) closeStatsModal();
        });
    }
}

function openStatsModal() {
    if (!els.statsModal) return;

    // Get stats data
    const stats = getStats();
    const impact = getImpactStats();
    const weeklyData = getWeeklyData();
    const maxMinutes = Math.max(...weeklyData.map(d => d.minutes), 1);

    // Live Community Sync Data (Phase 5)
    let livePresenceTotal = state.livePresenceTotal || 42; // Fallback to mock/last known
    subscribeToPresenceCounts((counts) => {
        state.livePresenceTotal = counts.total;
        const liveCountLabel = document.getElementById('liveSyncCount');
        if (liveCountLabel) {
            liveCountLabel.textContent = `${counts.total} Users Pulsing Now`;
        }
    });

    // Find the card container inside the modal and replace its content
    const modalContent = els.statsModal.querySelector('.glass-card');
    if (modalContent) {
        modalContent.innerHTML = `
            <!-- Header -->
            <div class="flex justify-between items-center mb-6">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--accent)] to-purple-500 flex items-center justify-center">
                        <span class="text-xl">📊</span>
                    </div>
                    <div>
                        <h3 class="text-lg font-bold text-white">Your Stats</h3>
                        <p class="text-[10px] text-[var(--text-muted)]">Track your meditation journey</p>
                    </div>
                </div>
                <button id="closeStatsBtn" class="p-2 rounded-full hover:bg-white/10 transition-colors" style="color: var(--text-muted);">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>

            <!-- Stats Grid -->
            <div class="grid grid-cols-3 gap-3 mb-6">
                <div class="rounded-xl bg-gradient-to-br from-orange-500/20 to-red-500/10 border border-orange-500/30 p-4 text-center">
                    <div class="text-2xl mb-1">🔥</div>
                    <div class="text-3xl font-bold bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">${stats.currentStreak}</div>
                    <div class="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mt-1">Day Streak</div>
                </div>
                <div class="rounded-xl bg-gradient-to-br from-[var(--accent)]/20 to-cyan-500/10 border border-[var(--accent)]/30 p-4 text-center">
                    <div class="text-2xl mb-1">⏱️</div>
                    <div class="text-3xl font-bold bg-gradient-to-r from-[var(--accent)] to-cyan-400 bg-clip-text text-transparent">${stats.totalHours}</div>
                    <div class="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mt-1">Hours</div>
                </div>
                <div class="rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/10 border border-purple-500/30 p-4 text-center">
                    <div class="text-2xl mb-1">🧘</div>
                    <div class="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">${stats.totalSessions}</div>
                    <div class="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mt-1">Sessions</div>
                </div>
            </div>

            <!-- Weekly Chart -->
            <div class="rounded-xl bg-white/5 border border-white/10 p-4 mb-4">
                <div class="flex justify-between items-center mb-4">
                    <span class="text-xs font-semibold text-white">This Week</span>
                    <span class="text-[10px] text-[var(--accent)]">${stats.weeklyMinutes || 0} min total</span>
                </div>
                <div class="h-32 flex items-end gap-2 px-2">
                    ${weeklyData.map((d, i) => {
            const maxBarHeight = 100;
            const barHeight = d.minutes > 0 ? Math.max(Math.round((d.minutes / maxMinutes) * maxBarHeight), 8) : 8;
            const isToday = i === 6;
            const barBg = d.minutes > 0 ? (isToday ? 'background: linear-gradient(to top, #00d4ff, #06b6d4);' : 'background: linear-gradient(to top, #a855f7, #ec4899);') : 'background: rgba(255,255,255,0.15);';
            return `
                                <div class="flex-1 flex flex-col items-center justify-end h-full">
                                    <div class="w-full rounded-t-lg transition-all duration-500 ease-out hover:brightness-125 cursor-pointer relative group"
                                         style="height: ${barHeight}px; ${barBg}">
                                        <div class="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-1 rounded text-[9px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none"
                                             style="background: rgba(0,0,0,0.9);">
                                            ${d.minutes} min
                                        </div>
                                    </div>
                                    <span class="text-[9px] mt-1 ${isToday ? 'text-cyan-400 font-bold' : 'text-gray-400'}">${d.label}</span>
                                </div>
                            `;
        }).join('')}
                </div>
            </div>

            <!-- PERSONAL IMPACT REPORT -->
            <div class="rounded-xl bg-gradient-to-br from-[var(--accent)]/10 to-purple-500/10 border border-[var(--accent)]/20 p-4 mb-4">
                <h4 class="text-[10px] font-bold text-[var(--accent)] uppercase tracking-widest mb-3">Personal Impact Report</h4>
                
                <!-- State Distribution -->
                <div class="space-y-2 mb-4">
                    ${Object.entries(impact.distribution).map(([state, mins]) => {
            if (mins === 0 && impact.totalMinutes > 0) return '';
            const percent = impact.totalMinutes > 0 ? Math.round((mins / impact.totalMinutes) * 100) : 0;
            if (percent === 0 && impact.totalMinutes > 0) return '';
            const colors = { delta: '#f87171', theta: '#fb923c', alpha: '#4ade80', beta: '#60a5fa', gamma: '#a78bfa' };
            return `
                        <div class="flex flex-col gap-1">
                            <div class="flex justify-between text-[9px]">
                                <span class="capitalize text-white/70">${state}</span>
                                <span class="text-white/50">${mins}m (${percent}%)</span>
                            </div>
                            <div class="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                                <div class="h-full rounded-full transition-all duration-1000" style="width: ${percent}%; background-color: ${colors[state] || '#fff'};"></div>
                            </div>
                        </div>
                    `;
        }).join('')}
                </div>

                <!-- Community Sync -->
                <div class="flex items-center gap-3 p-2 rounded-lg bg-black/20 border border-white/5">
                    <div class="w-8 h-8 rounded-full bg-[var(--accent)]/20 flex items-center justify-center text-sm">✨</div>
                    <div class="flex-1">
                        <div id="liveSyncCount" class="text-[10px] text-white/70">${livePresenceTotal} Users Pulsing Now</div>
                        <div class="text-xs font-bold text-[var(--accent)]">${impact.pulseHours} Pulse Hours Generated</div>
                    </div>
                </div>
            </div>

            <!--Additional Stats-->
            <div class="space-y-3">
                <div class="flex justify-between items-center p-3 rounded-xl bg-white/5 border border-white/5">
                    <div class="flex items-center gap-2">
                        <span class="text-lg">⭐</span>
                        <span class="text-xs text-[var(--text-muted)]">Favorite Preset</span>
                    </div>
                    <span class="text-sm font-bold text-[var(--accent)]">${stats.topPreset}</span>
                </div>
                <div class="flex justify-between items-center p-3 rounded-xl bg-white/5 border border-white/5">
                    <div class="flex items-center gap-2">
                        <span class="text-lg">⏰</span>
                        <span class="text-xs text-[var(--text-muted)]">Avg. Session</span>
                    </div>
                    <span class="text-sm font-bold text-[var(--accent)]">${stats.avgMinutes} min</span>
                </div>
                <div class="flex justify-between items-center p-3 rounded-xl bg-white/5 border border-white/5">
                    <div class="flex items-center gap-2">
                        <span class="text-lg">🏆</span>
                        <span class="text-xs text-[var(--text-muted)]">Longest Streak</span>
                    </div>
                    <span class="text-sm font-bold text-[var(--accent)]">${stats.longestStreak} days</span>
                </div>
            </div>

            <!--Animation styles-- >
    <style>
        @keyframes barGrow {
            from {height: 0%; }
                }
    </style>
`;

        // Re-attach close button listener
        const closeBtn = modalContent.querySelector('#closeStatsBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeStatsModal);
        }
    }

    // Show modal
    els.statsModal.classList.add('active');
}

function closeStatsModal() {
    if (els.statsModal) els.statsModal.classList.remove('active');
}


let activeSweepPreset = null; // Track which preset button is active

async function startSweepPresetUI(presetKey) {
    // If clicking the same journey that's active, stop it (toggle off)
    if (activeSweepPreset === presetKey) {
        stopSweepUI();
        return;
    }

    if (!state.isPlaying) {
        await handlePlayClick();
    }

    // If another journey is active, stop it first
    if (activeSweepPreset) {
        stopSweep();
    }

    const success = startSweepPreset(presetKey);
    if (success) {
        activeSweepPreset = presetKey;
        updateSweepStatusUI(true, presetKey);

        const presetInfo = SWEEP_PRESETS[presetKey];
        if (presetInfo) {
            // Apply visuals
            if (presetInfo.visuals && window.setVisualMode) {
                window.setVisualMode(presetInfo.visuals);
            }
            // Apply color
            if (presetInfo.color) {
                const viz = getVisualizer();
                if (viz && viz.setColor) viz.setColor(presetInfo.color);
            }
            // Apply cymatics
            if (presetInfo.cymaticClass !== undefined && window.setCymaticState) {
                window.setCymaticState(presetInfo.cymaticClass, presetInfo.cymaticVariation);
            }
        }
        const preset = SWEEP_PRESETS[presetKey];
        if (preset) {
            showToast(`${preset.icon} ${preset.name} started`, 'success');
        }
    }
}

function stopSweepUI() {
    console.log('[UI] stopSweepUI called');
    stopSweep();
    console.log('[UI] stopSweep returned, beatSlider value now:', els.beatSlider?.value);
    activeSweepPreset = null;
    updateSweepStatusUI(false, null);
    showToast('⏹ Journey stopped - Restored to original frequency', 'info');
}



function updateSweepStatusUI(active, activePresetKey = null) {
    if (els.sweepStatus) {
        els.sweepStatus.classList.toggle('hidden', !active);
    }
    if (els.stopSweepBtn) {
        els.stopSweepBtn.classList.toggle('hidden', !active);
    }

    // Highlight the active journey button using data attribute
    const journeyBtns = document.querySelectorAll('.sweep-btn[data-journey]');
    journeyBtns.forEach(btn => {
        const presetKey = btn.dataset.journey;
        if (active && presetKey === activePresetKey) {
            // Add active class for highlighting
            btn.classList.add('journey-active');
        } else {
            btn.classList.remove('journey-active');
        }
    });

    // Apply Theme Styles
    updateJourneyStyles();
}

function updateJourneyStyles() {
    // Check for Light Mode
    const themeAttr = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme');
    const lightThemes = ['cloud', 'dawn', 'paper', 'ash'];
    const isLight = lightThemes.includes(themeAttr) || document.body.getAttribute('data-theme-type') === 'light';

    const btns = document.querySelectorAll('.sweep-btn');
    btns.forEach(btn => {
        const isActive = btn.classList.contains('journey-active');

        if (isActive) {
            // Active State: Let CSS handle it (usually filled)
            // Or ensure specific override if needed, but existing classes likely suffice.
            // Reset inline styles just in case
            btn.style.backgroundColor = '';
            btn.style.borderColor = '';
            btn.style.color = '';
        } else {
            // Inactive State
            if (isLight) {
                // LIGHT MODE: Outline Style
                btn.style.setProperty('background-color', 'transparent', 'important');
                btn.style.setProperty('border-color', 'var(--accent)', 'important');
                btn.style.setProperty('color', 'var(--accent)', 'important');
                // Optional: Reduce opacity of border/text for a more subtle look?
                // The user liked DJ Studio which was solid accent color. Let's stick to that.
                // Or maybe lighter border? DJ Studio used category color for border.
                // Here we use accent.
                btn.style.borderWidth = '1px';
            } else {
                // DARK MODE: Generic Glass (Reset to default look if previously overridden)
                // The HTML classes are `bg - white / 5 border - white / 10`.
                // We can't easily "reset" to class values if we overrode with inline styles,
                // so we must explicitly set them to matching values or remove the inline styles.
                // Removing inline styles reverts to CSS classes.
                btn.style.backgroundColor = '';
                btn.style.borderColor = '';
                btn.style.color = '';
            }
        }
    });
}

// --- HYPER-GAMMA UNLOCK ---
function setupHyperGammaUI() {
    // Check if already unlocked from localStorage
    state.hyperGammaUnlocked = localStorage.getItem('mindwave_hypergamma_unlocked') === 'true';

    // Update UI based on unlock state
    if (state.hyperGammaUnlocked) {
        updateHyperGammaUnlockedUI();
    } else {
        // Ensure lock icon is shown if not unlocked
        if (els.hyperGammaLock) {
            els.hyperGammaLock.textContent = '🔒';
        }
    }

    // Checkbox enable/disable unlock button
    if (els.hyperGammaAccept) {
        els.hyperGammaAccept.addEventListener('change', () => {
            if (els.hyperGammaUnlockBtn) {
                els.hyperGammaUnlockBtn.disabled = !els.hyperGammaAccept.checked;
            }
        });
    }

    // Unlock button
    if (els.hyperGammaUnlockBtn) {
        els.hyperGammaUnlockBtn.addEventListener('click', () => {
            state.hyperGammaUnlocked = true;
            state.hyperGammaDisclaimerAccepted = true;
            localStorage.setItem('mindwave_hypergamma_unlocked', 'true');
            hideHyperGammaModal();
            updateHyperGammaUnlockedUI();
            showToast('⚡ Hyper-Gamma mode unlocked!', 'success');
            // Apply the preset
            applyPreset('hyper-gamma', els.hyperGammaBtn);
        });
    }

    // Cancel button
    if (els.hyperGammaCancelBtn) {
        els.hyperGammaCancelBtn.addEventListener('click', () => {
            hideHyperGammaModal();
        });
    }
}

function handleHyperGammaClick(btnElement) {
    if (state.hyperGammaUnlocked) {
        // Already unlocked, just apply preset
        applyPreset('hyper-gamma', btnElement);
    } else {
        // Show unlock modal
        showHyperGammaModal();
    }
}

function showHyperGammaModal() {
    if (els.hyperGammaModal) {
        els.hyperGammaModal.classList.remove('hidden');
        els.hyperGammaModal.classList.add('active');
    }
}

function hideHyperGammaModal() {
    if (els.hyperGammaModal) {
        els.hyperGammaModal.classList.remove('active');
        els.hyperGammaModal.classList.add('hidden');
    }
    // Reset checkbox
    if (els.hyperGammaAccept) {
        els.hyperGammaAccept.checked = false;
    }
    if (els.hyperGammaUnlockBtn) {
        els.hyperGammaUnlockBtn.disabled = true;
    }
}

function updateHyperGammaUnlockedUI() {
    // Remove lock icon
    if (els.hyperGammaLock) {
        els.hyperGammaLock.textContent = '🔓';
    }
    // Update button styling
    if (els.hyperGammaBtn) {
        els.hyperGammaBtn.classList.remove('border-amber-500/30');
        els.hyperGammaBtn.classList.add('border-amber-500/50');
    }
}

// --- VOLUME WARNING ---
function showVolumeWarning() {

    showToast('⚠️ High volume! Recommended max: 85%', 'warning');
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `fixed top - 4 left - 1 / 2 - translate - x - 1 / 2 px - 4 py - 2 rounded - lg text - sm font - medium z - [200] transition - all duration - 300 opacity - 0 transform - translate - y - 2`;

    if (type === 'success') {
        toast.style.backgroundColor = 'rgba(16, 185, 129, 0.95)';
        toast.style.color = 'white';
    } else if (type === 'warning') {
        toast.style.backgroundColor = 'rgba(245, 158, 11, 0.95)';
        toast.style.color = 'black';
    } else {
        toast.style.backgroundColor = 'rgba(59, 130, 246, 0.95)';
        toast.style.color = 'white';
    }

    toast.textContent = message;
    document.body.appendChild(toast);

    // Animate in
    const revealToast = () => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
    };
    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(revealToast);
    } else {
        revealToast();
    }

    // Remove after 3s
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

export function updateUIState(isPlaying) {
    // Sync all buttons based on actual state (single source of truth)
    syncAllButtons();

    // Determine if any audio/visual is active for non-button UI updates
    const isAudioActive = (state.isPlaying || isClassicalPlaying()) && !state.isStopping;
    const isVisualsActive = !isVisualsPaused();
    const isAnyActive = isAudioActive || isVisualsActive;

    // Non-button UI updates
    if (isAnyActive) {
        if (els.recordBtn) els.recordBtn.disabled = false;
        resetImmersiveTimer();
    } else {
        if (els.recordBtn) els.recordBtn.disabled = true;
        clearTimeout(state.immersiveTimeout);
        if (els.appOverlay) els.appOverlay.classList.remove('immersive-hidden');

        // Reset active preset type so next click starts fresh
        state.activePresetType = null;
        if (typeof updatePresetButtons === 'function') updatePresetButtons(null);
    }
}

/**
 * Syncs controls, timer, visuals, preset state, and play/pause buttons when another tab takes over audio.
 */
export function handleExternalAudioStop() {
    state.isStopping = false;
    state.isAudioStopping = false;
    stopSession();
    hideTimerUI();
    try {
        pauseVisuals();
    } catch (e) { }
    state.activePresetType = null;
    state.activeComboPreset = null;
    if (typeof updatePresetButtons === 'function') updatePresetButtons(null);
    updateUIState(false);
    if (typeof showToast === 'function') {
        showToast('Paused — playback started in another MindWave tab.', 'info');
    }
}



export function resetImmersiveTimer() {
    if (els.appOverlay) els.appOverlay.classList.remove('immersive-hidden');
    clearTimeout(state.immersiveTimeout);
    if (state.isPlaying) {
        state.immersiveTimeout = setTimeout(() => {
            if (state.isPlaying && els.appOverlay) {
                els.appOverlay.classList.add('immersive-hidden');
            }
        }, 5000);
    }
}

export function setVisualMode(mode, forceState = null, isManual = false) {
    if (mode === 'cymatics') console.log('%c[Visuals] CYMATICS MODE ACTIVATED', 'color: #a855f7; font-weight: bold; font-size: 14px;');
    let viz = getVisualizer();
    let activeModes = new Set();
    const state = window.MindWaveState || {};

    // 1. Manual Override Check (Unlock AI Lock)
    if (isManual && state.aiVisualsLocked) {
        state.aiVisualsLocked = false;
        showToast('AI Focus Mode Unlocked 🔓', 'info');
    }

    // 2. Check for AI Lock (if still locked)
    if (state.aiVisualsLocked && forceState !== true) {
        console.log('[Visuals] Blocked by AI Lock');
        showToast('Visuals locked by AI Focus Mode 🔒', 'info');
        return;
    }

    if (!viz) {
        console.warn('[Controls] Visualizer not ready for setVisualMode. Triggering load...');
        preloadVisualizer();
        if (isManual) { showToast('Initializing Visualizer...', 'info'); }

        // Queue the click action instead of silently dropping it!
        let retries = 0;
        const maxRetries = 20; // 10 seconds total wait
        const checkViz = setInterval(() => {
            retries++;
            const v = getVisualizer();
            if (v && v.initialized) {
                clearInterval(checkViz);
                setVisualMode(mode, forceState, false); // Re-execute silently
            } else if (retries >= maxRetries) {
                clearInterval(checkViz);
                console.error('[Controls] Visualizer failed to load after ' + (maxRetries * 500) + 'ms. Aborting mode switch.');
            }
        }, 500);

        return; // EXIT EARLY
    }

    if (viz) {
        const modes = Array.isArray(mode) ? mode : [mode];

        // If applying an array (preset), clear existing modes for 'Total Immersion'
        if (Array.isArray(mode)) {
            viz.activeModes.clear();
        }

        modes.forEach(m => {
            const becomingActive = forceState !== false && !viz.activeModes.has(m);

            // EXCLUSIVITY LOGIC REMOVED to allow mixing Cymatics with other visuals

            if (forceState !== null) {
                const isActive = viz.activeModes.has(m);
                if (isActive !== forceState) {
                    viz.toggleMode(m);
                }
            } else {
                // If applying an array, ensure it's enabled.
                if (Array.isArray(mode)) {
                    if (!viz.activeModes.has(m)) viz.toggleMode(m);
                } else {
                    viz.toggleMode(m);
                }
            }

            // RESTORE ISOLATED COLOR: If the mode just became active, ensure it uses its specific saved color if one exists
            if (viz.activeModes.has(m) && state.visualColors && state.visualColors[m]) {
                const col = state.visualColors[m];
                // Apply to the 3D engine specifically for this mode
                if (viz.setColor) viz.setColor(col, m);
            }
        });
        // Render a single frame so the mode is visible even when paused
        if (isVisualsPaused()) {
            viz.renderSingleFrame();
        }
        activeModes = viz.activeModes;

        // Contextual Sync: Reveal corresponding Sidebar panel if mode is active
        const contextualMap = {
            'galaxy': 'galaxyPanel',
            'cyber': 'cyberSettingsPanel',
            'matrix': 'matrixSettingsPanel',
            'snowflake': 'snowflakeSettingsPanel',
            'tsunami': 'tsunamiSettingsPanel',
            'cymatics': 'cymaticsPanel',
            'particles': 'visualsPanel',
            'lava': 'visualsPanel',
            'rainforest': 'visualsPanel',
            'zengarden': 'visualsPanel',
            'ocean': 'visualsPanel',
            'waves': 'visualsPanel'
        };
        
        const target = (viz && viz.mapMode) ? viz.mapMode(mode) : mode;
        if (isManual && activeModes.has(target)) {
            // Always open sidebar for any mode with settings
            if (contextualMap[target]) {
                window.controls.syncSidebar(contextualMap[target]);
            }
        }

        // Update button states with theme-aware styling
        const buttons = [
            { el: els.sphereBtn, mode: 'sphere' },
            { el: els.cubeBtn, mode: 'box' },
            { el: els.dragonBtn, mode: 'dragon' },
            { el: els.galaxyBtn, mode: 'galaxy' },
            { el: els.flowBtn, mode: 'particles' },
            { el: els.lightspeedBtn, mode: 'lightspeed' },
            { el: els.lavaBtn, mode: 'lava' },
            { el: els.fireplaceBtn, mode: 'fireplace' },
            { el: els.rainBtn, mode: 'rainforest' },
            { el: els.zenBtn, mode: 'zengarden' },
            { el: els.oceanBtn, mode: 'waves' },
            { el: els.mandalaBtn, mode: 'mandala' },
            { el: els.cyberBtn, mode: 'cyber' },
            { el: els.matrixBtn, mode: 'matrix' },
            { el: els.snowflakeBtn, mode: 'snowflake' },
            { el: els.tsunamiBtn, mode: 'tsunami' },
            { el: els.cymaticsBtn, mode: 'cymatics' }
        ];

        buttons.forEach(({ el, mode: btnMode }) => {
            if (!el) return;
            // Handle mapped modes (e.g. snowflake -> cymatics)
            const target = (viz && viz.mapMode) ? viz.mapMode(btnMode) : btnMode;
            const isActive = activeModes.has(target);

            if (isActive) {
                // Active style - theme-aware
                el.classList.add('toggle-active');
                el.classList.add('active'); // Added for visual-active.css support
                el.classList.remove('toggle-inactive');
            } else {
                // Inactive style - theme-aware
                el.classList.remove('toggle-active');
                el.classList.remove('active'); // Added to clear highlight
                el.classList.add('toggle-inactive');
            }
        });
    }
    // Delegate panel visibility and button states to unified sync function
    syncActiveModePanels(activeModes);
}
window.setVisualMode = setVisualMode;

// Redundant toggleMixerSection removed to fix syntax error



export function setTheme(themeName) {
    const t = THEMES[themeName] || THEMES.default;
    const r = document.documentElement.style;

    // Core theme colors
    r.setProperty('--bg-main', t.bg);
    r.setProperty('--bg-panel', t.panel);
    r.setProperty('--border', t.border);
    r.setProperty('--text-main', t.text);
    r.setProperty('--text-muted', t.muted);
    r.setProperty('--accent', t.accent);
    r.setProperty('--accent-glow', t.glow);
    r.setProperty('--slider-track', t.border);

    // SYNC VISUALS WITH THEME
    setVisualColor(t.accent);

    // CRITICAL: Set data-theme on body for CSS selectors to work
    document.body.dataset.theme = themeName;

    // NEW: Set theme type (light/dark) for consistent styling
    const lightThemes = ['cloud', 'dawn', 'paper', 'ash'];
    const themeType = lightThemes.includes(themeName) ? 'light' : 'dark';
    document.body.dataset.themeType = themeType;

    console.log(`[Theme] Setting theme to: ${themeName} (${themeType}) - CONSOLIDATED VERSION`);

    // Dispatch event for components that need to react (e.g. Cursor)
    window.dispatchEvent(new CustomEvent('themeChanged', {
        detail: {
            theme: t,
            name: themeName,
            type: themeType
        }
    }));

    // Volume slider colors (all themes have these)
    if (t.volumeAccent) {
        r.setProperty('--volume-accent', t.volumeAccent);
        r.setProperty('--volume-glow', t.volumeGlow);
    }

    // Glass properties for light themes (with dark theme fallbacks)
    r.setProperty('--glass-bg', t.glassBg || 'rgba(30, 41, 59, 0.8)');
    r.setProperty('--glass-border', t.glassBorder || 'rgba(255, 255, 255, 0.1)');

    localStorage.setItem('mindwave_theme', themeName);

    // DIRECT INLINE STYLE ENFORCEMENT for light themes
    // This bypasses any CSS specificity issues
    const isLightTheme = themeType === 'light';
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');

    // Theme-Aware Logo Switching
    const logoImg = document.querySelector('#leftPanel img');
    if (logoImg) {
        // Use the new light logo for bright themes, standard logo for dark themes
        const newSrc = isLightTheme ? '/mindwave-logo-light.png' : '/mindwave-logo.png';
        if (logoImg.getAttribute('src') !== newSrc) {
            logoImg.src = newSrc;
        }
    }

    if (isLightTheme) {
        const bgColor = t.panel;
        if (leftPanel) {
            leftPanel.style.backgroundColor = bgColor;
            leftPanel.style.color = t.text;
        }
        if (rightPanel) {
            rightPanel.style.backgroundColor = bgColor;
            rightPanel.style.color = t.text;
        }

        // Also fix all preset buttons text
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.style.backgroundColor = 'rgba(255,255,255,0.7)';
            btn.querySelectorAll('*').forEach(child => {
                child.style.color = t.text;
            });
        });

        // FIX THEME MODAL TEXT VISIBILITY (Aggressive)
        const themeModal = document.getElementById('themeModal');
        if (themeModal) {
            themeModal.style.color = t.text;
            themeModal.querySelectorAll('h2, h3, .text-lg, .text-xs, .text-sm, div, span, label').forEach(el => {
                if (!el.style.color || el.style.color.includes('rgba(255,255,255')) {
                    el.style.color = t.text;
                }
            });
            const modalCard = document.getElementById('themeModalCard');
            if (modalCard) modalCard.style.backgroundColor = t.panel;
        }

        // FIX AUTH MODAL (Sign In) visibility
        const authModal = document.getElementById('authModal');
        if (authModal) {
            authModal.querySelectorAll('h3, p, label, span, button:not([type="submit"])').forEach(el => {
                if (!el.classList.contains('text-[var(--accent)]') && !el.classList.contains('text-white')) {
                    el.style.color = t.text;
                }
            });
            // Specifically fix the subtitle and forgot password link
            const sub = document.getElementById('authSubtitle');
            if (sub) sub.style.color = t.muted;
            const forgot = document.getElementById('resetPasswordBtn');
            if (forgot) forgot.style.color = t.muted;
        }

        // FIX TOP CONTROL BAR VISIBILITY
        const topBar = document.getElementById('topControlBar');
        if (topBar) {
            topBar.style.backgroundColor = t.panel;
            topBar.style.borderColor = t.border;
            topBar.querySelectorAll('span, label').forEach(el => {
                if (!el.classList.contains('toggle-active')) {
                    el.style.color = t.text;
                }
            });
            topBar.querySelectorAll('button').forEach(btn => {
                if (!btn.classList.contains('toggle-active') && !btn.classList.contains('locked')) {
                    btn.style.color = t.accent;
                }
            });
        }

        if (typeof updateJourneyStyles === 'function') updateJourneyStyles();

    } else {
        // Clear inline styles for dark themes
        if (leftPanel) leftPanel.style.backgroundColor = '';
        if (rightPanel) rightPanel.style.backgroundColor = '';
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.style.backgroundColor = '';
            btn.querySelectorAll('*').forEach(child => {
                child.style.color = '';
            });
        });

        // Clear theme modal styles
        const themeModal = document.getElementById('themeModal');
        if (themeModal) {
            themeModal.querySelectorAll('h2, h3, .text-lg, .text-xs, .text-sm, div').forEach(el => {
                el.style.color = '';
            });
            const modalCard = document.getElementById('themeModalCard');
            if (modalCard) {
                modalCard.style.backgroundColor = '';
            }
        }

        // Clear top bar styles
        const topBar = document.getElementById('topControlBar');
        if (topBar) {
            topBar.style.backgroundColor = '';
            topBar.style.borderColor = '';
            topBar.querySelectorAll('span, label').forEach(el => {
                el.style.color = '';
            });
            topBar.querySelectorAll('button').forEach(btn => {
                if (!btn.classList.contains('toggle-active') && !btn.classList.contains('locked')) {
                    btn.style.color = t.accent;
                }
            });
        }
        if (typeof updateJourneyStyles === 'function') updateJourneyStyles();
    }

    document.querySelectorAll('.tab-pill, #modeToggle .mode-btn').forEach(btn => {
        if (!btn.classList.contains('active') && !btn.classList.contains('toggle-active')) {
            btn.style.color = t.accent;
        }
    });
    
    // Always call enforceLightThemeStyles to update global injected CSS
    if (typeof enforceLightThemeStyles === 'function') {
        enforceLightThemeStyles();
    }
}

/**
 * Enforce light theme styles on sidebars and buttons
 * Called when: panel opens, page loads, theme changes
 */
function enforceLightThemeStyles() {
    const themeName = localStorage.getItem('mindwave_theme') || 'default';
    const isLightTheme = document.body.dataset.themeType === 'light';

    let styleTag = document.getElementById('light-theme-overrides');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'light-theme-overrides';
        document.head.appendChild(styleTag);
    }

    if (!isLightTheme) {
        styleTag.textContent = '';
        return;
    }

    const t = THEMES[themeName];
    if (!t) return;

    // Apply global overrides for light themes to override Tailwind dark defaults
    styleTag.textContent = `
        [data-theme-type="light"] body,
        [data-theme-type="light"] .text-white,
        [data-theme-type="light"] .text-gray-200,
        [data-theme-type="light"] .text-gray-300,
        [data-theme-type="light"] .text-gray-400,
        [data-theme-type="light"] .text-white\\/70,
        [data-theme-type="light"] .text-white\\/50 {
            color: var(--text-main) !important;
        }
        
        [data-theme-type="light"] .glass-lux,
        [data-theme-type="light"] .glass-panel,
        [data-theme-type="light"] .bg-black\\/50,
        [data-theme-type="light"] .bg-gray-900\\/50,
        [data-theme-type="light"] .bg-white\\/5,
        [data-theme-type="light"] .bg-white\\/10 {
            background-color: var(--bg-panel) !important;
        }

        [data-theme-type="light"] .border-white\\/10,
        [data-theme-type="light"] .border-gray-800 {
            border-color: var(--border-main) !important;
        }

        [data-theme-type="light"] svg.lucide, 
        [data-theme-type="light"] svg.text-white {
            stroke: var(--text-main) !important;
            color: var(--text-main) !important;
        }
        
        /* Specific overrides for accent colors to not be overwritten */
        [data-theme-type="light"] .text-\\[var\\(--accent\\)\\],
        [data-theme-type="light"] .text-\\[var\\(--accent-secondary\\)\\] {
            color: var(--accent) !important;
        }
        
        /* Fix theme modal text visibility */
        [data-theme-type="light"] #themeModalCard,
        [data-theme-type="light"] .theme-card-title,
        [data-theme-type="light"] .theme-card-desc,
        [data-theme-type="light"] .theme-card-content,
        [data-theme-type="light"] #themeModalCard h2,
        [data-theme-type="light"] #themeModalCard h3,
        [data-theme-type="light"] #themeModalCard .opacity-70 {
            color: var(--text-main) !important;
        }
        
        [data-theme-type="light"] .text-amber-500 {
            color: #f59e0b !important;
        }
    `;

    // Fix preset button text - make it DARK
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.style.backgroundColor = 'rgba(255,255,255,0.8)';
        btn.style.borderColor = t.border;
    });
}

export function initMixer() {
    els.soundscapeContainer.innerHTML = '';
    SOUNDSCAPES.forEach(s => {
        // Initialize missing soundscape settings without resetting active channels
        if (!state.soundscapeSettings[s.id]) {
            state.soundscapeSettings[s.id] = { vol: 0, tone: 0.5, speed: 0.5 };
        }
        const settings = state.soundscapeSettings[s.id];
        const item = document.createElement('div');
        item.className = "soundscape-item p-2 rounded border border-[var(--border)] flex flex-col gap-1";
        item.innerHTML = `<div class="flex items-center justify-between mb-1">
<label class="text-[10px] font-semibold truncate block atmos-label" title="${s.label}">${s.label}${s.bpm ? ` <span class="text-[8px] fader-label font-normal">${s.bpm} BPM</span>` : ''}</label>
<button onclick="window.toggleQuickFavorite('audio', '${s.id}', { soundscapeId: '${s.id}', title: '${s.label}', subtitle: 'Environmental Layer', vol: parseFloat(this.closest('.soundscape-item').querySelector('input[data-type=vol]')?.value || 0.35) })" class="text-white/30 hover:text-amber-400 p-0.5 text-[10px] transition-colors" title="Favorite this Soundscape">⭐</button>
</div>
<div class="flex items-center gap-2"><span class="text-[8px] w-6 fader-label">VOL</span><input type="range" min="0" max="0.5" step="0.01" value="${settings.vol}" class="flex-1 h-1" data-id="${s.id}" data-type="vol"><span class="text-[9px] font-mono w-8 text-right tabular-nums fader-value" data-val="vol">${Math.round(settings.vol * 200)}%</span></div>
<div class="flex items-center gap-2"><span class="text-[8px] w-6 fader-label">TONE</span><input type="range" min="0" max="1" step="0.01" value="${settings.tone}" class="flex-1 tone-slider h-1" data-id="${s.id}" data-type="tone"><span class="text-[9px] font-mono w-8 text-right tabular-nums fader-value" data-val="tone">${Math.round(settings.tone * 100)}%</span></div>
<div class="flex items-center gap-2"><span class="text-[8px] w-6 fader-label">SPD</span><input type="range" min="0" max="1" step="0.01" value="${settings.speed}" class="flex-1 speed-slider h-1" data-id="${s.id}" data-type="speed"><span class="text-[9px] font-mono w-8 text-right tabular-nums fader-value" data-val="speed">${Math.round(settings.speed * 100)}%</span></div>`;

        // Vol slider with value update
        const volInput = item.querySelector('input[data-type="vol"]');
        const volVal = item.querySelector('[data-val="vol"]');
        if (volInput) volInput.addEventListener('input', async (e) => {
            const v = parseFloat(e.target.value);
            volVal.textContent = Math.round(v * 200) + '%';

            // Update state FIRST before calling updateSoundscape
            state.soundscapeSettings[s.id].vol = v;
            updateSoundscape(s.id, 'vol', v);
            saveStateToLocal();

            // When ambience volume is increased, just ensure visuals are running and sync button states
            if (v > 0) {
                // Resume visuals if paused
                if (isVisualsPaused()) {
                    resumeVisuals();
                }
                // Sync button states to reflect playing state (ambience will play via updateSoundscape)
                syncAllButtons();
            } else {
                // Volume reduced to 0 - use setTimeout to ensure all state is updated
                setTimeout(() => {
                    // Check if ALL soundscapes are now at 0 using state
                    const allSoundscapesOff = Object.values(state.soundscapeSettings).every(s => s.vol === 0);

                    console.log('[Controls] Ambience slider to 0, all soundscapes off?', allSoundscapesOff, state.soundscapeSettings);

                    if (allSoundscapesOff && !state.isPlaying) {
                        console.log('[Controls] All ambience off & no beats active - pausing visuals');
                        // Pause visuals
                        if (!isVisualsPaused()) {
                            pauseVisuals();
                        }
                        // Stop all audio and sync buttons
                        fadeOut(1.5, () => {
                            stopAudio();
                            syncAllButtons();
                        });
                    } else if (allSoundscapesOff) {
                        syncAllButtons();
                    }
                }, 50); // Small delay to ensure state is fully updated
            }
        });

        // Tone slider with value update
        const toneInput = item.querySelector('input[data-type="tone"]');
        const toneVal = item.querySelector('[data-val="tone"]');
        if (toneInput) toneInput.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            toneVal.textContent = Math.round(v * 100) + '%';
            updateSoundscape(s.id, 'tone', v);
            saveStateToLocal();
        });

        // Speed slider with value update
        const speedInput = item.querySelector('input[data-type="speed"]');
        const speedVal = item.querySelector('[data-val="speed"]');
        if (speedInput) speedInput.addEventListener('input', (e) => {
            const v = parseFloat(e.target.value);
            speedVal.textContent = Math.round(v * 100) + '%';
            updateSoundscape(s.id, 'speed', v);
            saveStateToLocal();
        });

        els.soundscapeContainer.appendChild(item);
    });
}

function saveStateToLocal() {
    try {
        const viz = typeof window.getVisualizer === 'function' ? window.getVisualizer() : null;
        const s = {
            base: els.baseSlider?.value ?? '200',
            beat: els.beatSlider?.value ?? '10',
            beatsVol: els.volSlider?.value ?? '0.5',
            masterVol: els.masterVolSlider?.value ?? '1.0',
            atmosMaster: els.atmosMasterSlider?.value ?? '0.8',
            soundscapes: state.soundscapeSettings,
            visualMode: viz && viz.activeModes ? Array.from(viz.activeModes) : ['snowflake', 'matrix', 'waves', 'tsunami'],
            cymaticClass: viz?.cymaticsCore?.activeClassId || 22,
            cymaticVariation: viz?.cymaticsCore?.activeVariationId || 0
        };
        localStorage.setItem('mindwave_state_v2', JSON.stringify(s));
    } catch (e) {
        console.warn('[Controls] saveStateToLocal skipped:', e?.message || e);
    }
}

// Sync all slider value displays to match their actual positions
function syncSliderDisplays() {
    // Base/Pitch slider
    if (els.baseSlider && els.baseValue) {
        els.baseValue.textContent = `${parseFloat(els.baseSlider.value).toFixed(1)} Hz`;
    }
    // Beat slider
    if (els.beatSlider && els.beatValue) {
        els.beatValue.textContent = `${parseFloat(els.beatSlider.value).toFixed(1)} Hz`;
    }
    // Volume slider
    if (els.volSlider && els.volValue) {
        els.volValue.textContent = `${Math.round(els.volSlider.value * 100)}% `;
    }
    // Master volume slider
    if (els.masterVolSlider && els.masterVolValue) {
        els.masterVolValue.textContent = `${Math.round(els.masterVolSlider.value * 100)}% `;
    }
    // LR Balance slider
    if (els.balanceSlider && els.balanceValue) {
        const val = parseFloat(els.balanceSlider.value) || 0;
        if (val === 0) {
            els.balanceValue.textContent = '0';
        } else if (Math.abs(val) < 0.05) {
            els.balanceValue.textContent = 'C';
        } else if (val < 0) {
            els.balanceValue.textContent = `L ${Math.round(Math.abs(val) * 100)}% `;
        } else {
            els.balanceValue.textContent = `R ${Math.round(val * 100)}% `;
        }
    }
    // Atmos Master slider
    if (els.atmosMasterSlider && els.atmosMasterValue) {
        els.atmosMasterValue.textContent = `${Math.round(els.atmosMasterSlider.value * 100)}% `;
    }
    // Visual Speed slider
    if (els.visualSpeedSlider && els.speedValue) {
        els.speedValue.textContent = `${parseFloat(els.visualSpeedSlider.value).toFixed(1)} x`;
    }
    console.log('[Controls] Slider displays synchronized');
}

function restoreStateFromLocal() {
    try {
        const saved = localStorage.getItem('mindwave_state_v2');
        if (saved) {
            const s = JSON.parse(saved);
            // Visual mode and cymatics state are preserved

            loadSettings({ settings: s });
        } else {
            // Instead of applyPreset which overrides visuals, just set default audio state
            if (els.baseSlider) els.baseSlider.value = 200;
            if (els.beatSlider) els.beatSlider.value = 10;
            updateFrequencies();
        }
    } catch (e) { console.warn("Failed to restore state", e); }
}

export function loadSettings(payload) {
    if (!payload || !payload.settings) return;
    const settings = payload.settings;
    if (settings.base !== undefined && settings.base !== null && els.baseSlider) {
        // Block frequency overwrite if story is playing or transitioning
        if (!storyState.isPlaying && !storyState.isTransitioning) els.baseSlider.value = settings.base;
    }
    if (settings.beat !== undefined && settings.beat !== null && els.beatSlider) {
        if (!storyState.isPlaying && !storyState.isTransitioning) els.beatSlider.value = settings.beat;
    }
    if (settings.beatsVol !== undefined && settings.beatsVol !== null && els.volSlider) els.volSlider.value = settings.beatsVol;
    if (settings.masterVol !== undefined && settings.masterVol !== null && els.masterVolSlider) els.masterVolSlider.value = settings.masterVol;
    if (settings.atmosMaster !== undefined && settings.atmosMaster !== null && els.atmosMasterSlider) els.atmosMasterSlider.value = settings.atmosMaster;

    // Update Frequencies immediately
    updateFrequencies();
    updateBeatsVolume();
    updateMasterVolume();
    updateAtmosMaster();

    // NEW: Restore enhanced settings
    if (settings.audioMode) {
        setAudioMode(settings.audioMode);
        // Update mode toggle UI
        const modeButtons = document.querySelectorAll('.mode-btn');
        modeButtons.forEach(btn => {
            if (btn.dataset.mode === settings.audioMode) {
                btn.classList.add('bg-[var(--accent)]', 'text-[var(--bg-main)]');
                btn.classList.remove('text-[var(--text-muted)]');
            } else {
                btn.classList.remove('bg-[var(--accent)]', 'text-[var(--bg-main)]');
                btn.classList.add('text-[var(--text-muted)]');
            }
        });
        if (els.modeLabel) {
            els.modeLabel.textContent = settings.audioMode.charAt(0).toUpperCase() + settings.audioMode.slice(1);
        }
    }

    if (settings.visualColor) {
        if (els.visualColorPicker) els.visualColorPicker.value = settings.visualColor;
        if (els.colorPreview) els.colorPreview.style.backgroundColor = settings.visualColor;
        const viz = getVisualizer();
        if (viz) viz.setColor(settings.visualColor);
    }

    if (settings.visualMode) {
        let vModes = settings.visualMode;
        if (!Array.isArray(vModes) || vModes.includes('cymatics') || !vModes.includes('snowflake')) {
            vModes = ['snowflake', 'matrix', 'waves', 'tsunami'];
        }
        setVisualMode(vModes);
    }

    if (settings.cymaticClass !== undefined) {
        let attempts = 0;
        const checkViz = setInterval(() => {
            attempts++;
            const viz = typeof window.getVisualizer === 'function' ? window.getVisualizer() : null;
            if (viz && viz.initialized && viz.applyCymaticClassAndVariation) {
                clearInterval(checkViz);
                viz.applyCymaticClassAndVariation(settings.cymaticClass, settings.cymaticVariation || 0);
            } else if (attempts > 20) { // 10 seconds max
                clearInterval(checkViz);
                console.warn('[Controls] Visualizer never loaded. Aborting cymatic class application.');
            }
        }, 500);
    }

    if (settings.theme) {
        setTheme(settings.theme);
    }

    if (settings.soundscapes) {
        state.soundscapeSettings = settings.soundscapes;
        SOUNDSCAPES.forEach(s => {
            const id = s.id;
            const saved = settings.soundscapes[id];

            // Restore saved volumes (fixed: was forcing to 0)
            const newVol = saved ? (saved.vol || 0) : 0;
            const newTone = saved ? (saved.tone || 0.5) : 0.5;
            const newSpeed = saved ? (saved.speed || 0.5) : 0.5;
            state.soundscapeSettings[id] = { vol: newVol, tone: newTone, speed: newSpeed };

            // Update Inputs
            const vIn = els.soundscapeContainer.querySelector(`input[data-id="${id}"][data-type="vol"]`);
            const tIn = els.soundscapeContainer.querySelector(`input[data-id="${id}"][data-type="tone"]`);
            const sIn = els.soundscapeContainer.querySelector(`input[data-id="${id}"][data-type="speed"]`);
            if (vIn) vIn.value = newVol;
            if (tIn) tIn.value = newTone;
            if (sIn) sIn.value = newSpeed;

            // Update Audio if playing
            if (state.isPlaying) {
                updateSoundscape(id, 'vol', newVol);
                updateSoundscape(id, 'tone', newTone);
                updateSoundscape(id, 'speed', newSpeed);
            }
        });
    }

    showToast('✨ Preset loaded!', 'success');
}



export function openProfile() {
    if (!state.currentUser) return;
    if (!els.profileModal) return;
    els.profileModal.classList.add('active');
    const user = state.currentUser;
    if (els.profileNameInput) els.profileNameInput.value = user.displayName || "";
    if (els.profileUid) els.profileUid.textContent = `ID: ${user.uid.slice(0, 6)}...`;
    if (els.profileAvatarBig) els.profileAvatarBig.textContent = (user.displayName || "A")[0].toUpperCase();

    // Fetch and display referral count without overwriting paid/promo plan badges
    getReferralCount(user.uid).then(count => {
        const tierBadge = document.getElementById('profileUserTier');
        if (tierBadge) {
            const promoTier = typeof localStorage !== 'undefined' ? localStorage.getItem('mindwave_promo_tier') : null;
            const activeTier = state.userTier || promoTier || 'free';
            if (activeTier === 'nirvana' || activeTier === 'peace') tierBadge.innerHTML = '🌌 Nirvana Peace';
            else if (activeTier === 'lifetime' || activeTier === 'pro' || hasPurchasedApp()) tierBadge.innerHTML = '💎 MindWave Pro';
            else if (activeTier === 'zen') tierBadge.innerHTML = '🧘 Zen Plan';
            else if (count >= 10) tierBadge.innerHTML = '🌟 Grand Ambassador';
            else if (count >= 5) tierBadge.innerHTML = '💎 Elite Ambassador';
            else if (count >= 3) tierBadge.innerHTML = '🥈 Ambassador';
            else tierBadge.innerHTML = 'Free Plan';
        }

        // Optionally update a stat box for referrals if exists
        const refStat = document.getElementById('statReferrals');
        if (refStat) refStat.textContent = count;
    });
}

// --- Auth Logic (Profile Button) ---
if (els.profileBtn) {
    els.profileBtn.addEventListener('click', () => {
        // Check auth state
        import('../services/firebase.js').then(({ getAuth }) => {
            const auth = getAuth();
            if (auth && auth.currentUser) {
                // User is logged in -> Show pricing modal
                if (window.showPricingModal) {
                    window.showPricingModal();
                } else {
                    console.warn('[Controls] Pricing modal not available');
                }
            } else {
                // User not logged in -> Show auth modal
                openAuthModal();
            }
        }).catch(err => {
            console.warn('[Controls] Auth check failed, opening auth modal:', err);
            openAuthModal();
        });
    });
}


// --- Journey Logic (Phase 2B) ---

// Helper to categorize presets by brainwave type
function detectCategory(beatFreq) {
    if (beatFreq < 4) return 'sleep';
    if (beatFreq < 8) return 'meditation';
    if (beatFreq < 14) return 'relaxation';
    if (beatFreq < 30) return 'focus';
    if (beatFreq < 50) return 'awareness';
    return 'peak-performance';
}

function savePreset() {
    if (!state.currentUser) {
        // Not logged in -> Open Auth
        openAuthModal();
        return;
    }
    els.saveModal.classList.add('active');
    els.saveNameInput.value = `Mix ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} `;
    setTimeout(() => els.saveNameInput.select(), 50);
}

async function confirmSave() {
    const name = els.saveNameInput.value || "Untitled Mix";
    els.saveModal.classList.remove('active');

    // Spinner
    const originalContent = els.saveMixBtn.innerHTML;
    els.saveMixBtn.innerHTML = `< svg xmlns = "http://www.w3.org/2000/svg" width = "16" height = "16" viewBox = "0 0 24 24" fill = "none" stroke = "currentColor" stroke - width="2" stroke - linecap="round" stroke - linejoin="round" class="animate-spin" > <path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg > `;
    els.saveMixBtn.style.color = "var(--accent)";

    const sessionData = {
        name: name,
        settings: {
            base: els.baseSlider.value,
            beat: els.beatSlider.value,
            beatsVol: els.volSlider.value,
            masterVol: els.masterVolSlider.value,
            atmosMaster: els.atmosMasterSlider.value,
            soundscapes: { ...state.soundscapeSettings },
            // NEW: Enhanced settings
            audioMode: state.audioMode || 'binaural',
            visualColor: els.visualColorPicker?.value || '#60a9ff',
            visualMode: state.visualMode || 'particles',
            theme: localStorage.getItem('mindwave_theme') || 'default'
        },
        // NEW: Sharing flag (for Phase 4)
        isPublic: false,
        category: detectCategory(parseFloat(els.beatSlider.value))
    };

    try {
        await saveMixToCloud(sessionData);
        // Success Tick
        els.saveMixBtn.innerHTML = `< svg xmlns = "http://www.w3.org/2000/svg" width = "16" height = "16" viewBox = "0 0 24 24" fill = "none" stroke = "currentColor" stroke - width="2" stroke - linecap="round" stroke - linejoin="round" > <polyline points="20 6 9 17 4 12"></polyline></svg > `;
        // Open library to show result
        els.libraryPanel.classList.remove('translate-x-full');
    } catch (e) {
        console.error("Save failed", e);
        els.saveMixBtn.style.color = "#ef4444";
        alert("Save failed: " + e.message);
    } finally {
        setTimeout(() => {
            els.saveMixBtn.innerHTML = originalContent;
            els.saveMixBtn.style.color = "var(--text-muted)";
        }, 2000);
    }
}
// Remove old setupLibraryListener and renderLibrary as they are handled by auth-controller now.

/**
 * Load a public preset from the gallery (Phase 7)
 */
window.loadPublicPreset = (preset) => {
    if (!preset || !preset.settings) return;

    console.log('[Gallery] Loading public preset data:', preset.name);

    // Apply pitch and beat
    if (els.baseSlider) {
        els.baseSlider.value = preset.settings.base || 200;
        els.baseValue.textContent = `${parseFloat(els.baseSlider.value).toFixed(1)} Hz`;
    }
    if (els.beatSlider) {
        els.beatSlider.value = preset.settings.beat || 10;
        els.beatValue.textContent = `${parseFloat(els.beatSlider.value).toFixed(1)} Hz`;
    }

    // Apply volumes if present
    if (preset.settings.beatsVol && els.volSlider) {
        els.volSlider.value = preset.settings.beatsVol;
        els.volValue.textContent = `${Math.round(preset.settings.beatsVol * 100)}%`;
    }

    // Apply Mode
    if (preset.settings.audioMode) {
        setAudioMode(preset.settings.audioMode);
    }

    // Apply visuals
    if (preset.settings.visualColor) {
        setVisualColor(preset.settings.visualColor);
    }
    if (preset.settings.visualMode) {
        toggleVisual(preset.settings.visualMode);
    }

    // Apply Soundscapes
    if (preset.settings.soundscapes) {
        Object.keys(preset.settings.soundscapes).forEach(id => {
            const scVal = preset.settings.soundscapes[id];
            if (scVal && typeof scVal === 'object') {
                if (scVal.vol !== undefined) updateSoundscape(id, 'vol', scVal.vol);
                if (scVal.tone !== undefined) updateSoundscape(id, 'tone', scVal.tone);
                if (scVal.speed !== undefined) updateSoundscape(id, 'speed', scVal.speed);
            } else {
                updateSoundscape(id, 'vol', scVal);
            }
        });
    }

    updateFrequencies();

    // Toast notification
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-24 left-1/2 -translate-x-1/2 glass-card px-6 py-3 rounded-2xl border border-[var(--accent)]/30 text-white text-sm z-[300] animate-bounce';
    toast.innerHTML = `🌟 Multi-user Mix Loaded: <b>${preset.name}</b>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);

    // Start audio if not playing
    if (!state.isPlaying) {
        handlePlayClick();
    }
};

export async function applyPreset(type, btnElement, autoStart = true, skipPaywall = false) {
    // Synchronously unlock AudioContext inside user gesture before any async awaits
    if (autoStart) {
        try { initAudio(); } catch (e) {}
    }

    // NEW: Manual Override Check
    // If a user clicks a preset button (btnElement exists), we unlock the AI visual lock
    if (btnElement && state.aiVisualsLocked) {
        state.aiVisualsLocked = false;
        showToast('AI Focus Mode Unlocked 🔓', 'info');
    }
    // Check paywall for presets (skip if called from combo preset)
    // EXEMPT BASIC BRAINWAVES from paywall
    // STRICT LOCKING: Only Delta (Sleep) and Beta (Focus) are free
    const freePresets = ['delta', 'beta'];

    if (!skipPaywall && !freePresets.includes(type)) {
        const presetOrder = ['beta', 'delta', 'theta', 'alpha', 'gamma', 'mu', 'hyper-gamma'];
        const normalizedType = type === 'focus' ? 'beta' : type === 'sleep' ? 'delta' : type;
        const presetIndex = presetOrder.indexOf(normalizedType);

        if (presetIndex >= 0 && window.canAccessFeature) {
            const access = await window.canAccessFeature('preset', presetIndex);
            if (!access.allowed) {
                // Pass a callback to retry this action after signin
                const retryCallback = () => {
                    console.log('[Controls] Retrying applyPreset after signin:', type);
                    applyPreset(type, btnElement, autoStart, skipPaywall);
                };
                window.showUpgradePrompt(access.reason, retryCallback);
                return;
            }
        }
    }

    // Stop conflicting standalone playback if user is applying a new preset
    if (btnElement || autoStart) {
        if (typeof window !== 'undefined') {
            if (storyState && storyState.isPlaying) {
                console.log('[Controls] User switched to preset, stopping story');
                try { if (window.stopStory) window.stopStory(); } catch (e) { }
            }
            try { if (window.stopClassical) window.stopClassical(); } catch (e) { }
            try { if (window.stopCustomAudio) window.stopCustomAudio(); } catch (e) { }
            try { if (window.stopAllLoops) window.stopAllLoops(); } catch (e) { }
        }
    } else {
        // If programmatic and story is playing/transitioning, protect story frequency
        if (storyState && (storyState.isPlaying || storyState.isTransitioning)) {
            console.log('[Controls] Blocked programmatic applyPreset because Story is Playing/Transitioning');
            return;
        }
    }

    console.log("[Controls] applyPreset called:", type, "autoStart:", autoStart);

    // 0. Toggle Logic (Stop if clicking same active preset) - UNLESS Journey is active
    if (state.isPlaying && state.activePresetType === type) {
        // Check if a journey session is active
        if (typeof window.isJourneyActive === 'function' && window.isJourneyActive()) {
            console.log('[Controls] Journey active - preventing preset toggle off, restarting instead');
            // Don't toggle off, just restart/refresh the preset
            // This ensures journey lessons stay running
        } else {
            // Normal toggle behavior when no journey
            console.log('[Controls] Toggle: Stopping active preset', type);
            handlePlayClick(); // This toggles play/pause
            state.activePresetType = null;
            updatePresetButtons(null);
            return;
        }
    }

    state.activePresetType = type;

    // 1. Total Immersion: Apply Visuals
    const viz = window.getVisualizer ? window.getVisualizer() : null;
    const isCymaticsActive = viz && viz.activeModes && viz.activeModes.has('cymatics');

    if (!isCymaticsActive) {
        const { BRAINWAVE_VISUALS, HEALING_VISUALS, ORGAN_VISUALS } = await import('../state.js');
        
        let targetVisuals = null;
        if (BRAINWAVE_VISUALS && BRAINWAVE_VISUALS[type]) {
            targetVisuals = BRAINWAVE_VISUALS[type];
        } else if (HEALING_VISUALS && HEALING_VISUALS[type]) {
            targetVisuals = HEALING_VISUALS[type];
        } else if (ORGAN_VISUALS && ORGAN_VISUALS[type]) {
            targetVisuals = ORGAN_VISUALS[type];
        } else if (type.startsWith('heal-') || type.startsWith('organ-')) {
            // Fallback for custom healing frequencies
            let fallbackVisuals = ['matrix', 'particles'];
            const freq = parseInt(type.split('-')[1]);
            if (freq <= 396) fallbackVisuals = ['lava', 'fireplace'];
            else if (freq <= 528) fallbackVisuals = ['rainforest', 'ocean'];
            targetVisuals = fallbackVisuals;
        }

        if (targetVisuals && window.setVisualMode) {
            console.log(`[Controls] Total Immersion: Applying visuals for ${type} ->`, targetVisuals);
            window.setVisualMode(targetVisuals);
        }
    } else {
        console.log(`[Controls] Cymatics engine is active! Delegating ${type} preset shift to AI-Sync module.`);
        // MUST forcefully engage AI-Sync if the user clicks a new Frequency Preset
        if (window.state) {
             window.state.aiVisualsLocked = true;
             const aiBtn = document.getElementById('cymaticAiBtn');
             if (aiBtn) {
                 aiBtn.style.backgroundColor = 'rgba(34, 211, 238, 0.4)';
                 aiBtn.style.borderColor = '#22d3ee';
             }
        }
    }




    // 1. Update UI Buttons & Sync Presence
    if (els.presetButtons) {
        els.presetButtons.forEach(b => {
            b.classList.remove('preset-active', 'bg-white/10', 'border-white/20');
            b.style.boxShadow = '';
            b.style.background = '';
            b.style.borderColor = '';
            b.classList.add('bg-white/5', 'border-white/10');
        });

        const targetBtn = btnElement || document.querySelector(`.preset-btn[onclick*="'${type}'"]`);
        if (targetBtn) {
            targetBtn.classList.remove('bg-white/5', 'border-white/10');
            targetBtn.classList.add('preset-active');
            targetBtn.style.borderColor = 'var(--accent)';
            targetBtn.style.background = 'color-mix(in srgb, var(--accent) 15%, transparent)';
            targetBtn.style.boxShadow = '0 0 20px var(--accent-glow), inset 0 0 10px color-mix(in srgb, var(--accent) 10%, transparent)';
        }
    }

    // Force immediate presence update
    updatePresenceOnPresetChange();

    // Show community count if available
    setTimeout(() => {
        const stats = state.lastPresenceData;
        if (stats && stats.byPreset && stats.byPreset[type] > 1) {
            const count = stats.byPreset[type];
            showToast(`Joined ${count - 1} others in ${type.toUpperCase()}`, 'info');
        }
    }, 1500); // Wait for sync/snapshot

    // 2. Set Frequencies & Colors
    let base = 200, beat = 10;
    let color = '#ffffff';

    switch (type) {
        
        // --- CUSTOM DEEP DIVE FREQUENCIES ---
        case 'freq-0.5': base = 100; beat = 0.5; color = '#8b0000'; window.setCymaticState?.(9, 0); break;
        case 'freq-1.5': base = 105; beat = 1.5; color = '#0000cd'; window.setCymaticState?.(3, 1); break;
        case 'freq-2.5': base = 110; beat = 2.5; color = '#2e8b57'; window.setCymaticState?.(20, 1); break;
        case 'freq-3.0': base = 111; beat = 3.0; color = '#8b0000'; window.setCymaticState?.(22, 10); break;
        case 'freq-4.5': base = 120; beat = 4.5; color = '#191970'; window.setCymaticState?.(13, 6); break;
        case 'freq-5.5': base = 130; beat = 5.5; color = '#ff4500'; window.setCymaticState?.(5, 4); break;
        case 'freq-6.5': base = 140; beat = 6.5; color = '#006400'; window.setCymaticState?.(11, 3); break;
        case 'freq-7.83': base = 144; beat = 7.83; color = '#00ff7f'; window.setCymaticState?.(22, 9); break;
        case 'freq-8.5': base = 150; beat = 8.5; color = '#00ced1'; window.setCymaticState?.(8, 7); break;
        case 'freq-10.0': base = 160; beat = 10.0; color = '#ffb6c1'; window.setCymaticState?.(19, 4); break;
        case 'freq-11.5': base = 170; beat = 11.5; color = '#39ff14'; window.setCymaticState?.(6, 8); break;
        case 'freq-12.0': base = 180; beat = 12.0; color = '#8b4513'; window.setCymaticState?.(14, 9); break;
        case 'freq-14.0': base = 190; beat = 14.0; color = '#ffffff'; window.setCymaticState?.(1, 0); break;
        case 'freq-16.0': base = 200; beat = 16.0; color = '#ffd700'; window.setCymaticState?.(10, 2); break;
        case 'freq-18.0': base = 210; beat = 18.0; color = '#ffff00'; window.setCymaticState?.(15, 4); break;
        case 'freq-20.0': base = 220; beat = 20.0; color = '#1e90ff'; window.setCymaticState?.(12, 7); break;
        case 'freq-30.0': base = 250; beat = 30.0; color = '#172554'; window.setCymaticState?.(4, 5); break;
        case 'freq-40.0': base = 300; beat = 40.0; color = '#ff00ff'; window.setCymaticState?.(17, 0); break;
        case 'freq-50.0': base = 400; beat = 50.0; color = '#60a9ff'; window.setCymaticState?.(25, 0); break;
        case 'freq-200.0': base = 800; beat = 200.0; color = '#adff2f'; window.setCymaticState?.(18, 9); break;

        case 'delta': base = 100; beat = 2.5; color = '#6366f1'; window.setCymaticState?.(3, 1); break;
        case 'theta': base = 144; beat = 5.5; color = '#a855f7'; window.setCymaticState?.(5, 4); break;
        case 'alpha': base = 120; beat = 10; color = '#60a5fa'; window.setCymaticState?.(19, 4); break;
        case 'beta': base = 200; beat = 20; color = '#facc15'; window.setCymaticState?.(1, 0); break;
        case 'gamma': base = 200; beat = 40; color = '#f472b6'; window.setCymaticState?.(17, 0); break;
        // case 'hyper-gamma': base = 300; beat = 100; color = '#ffffff'; break; // REMOVED: Duplicate causing glitch

        // Solfeggio Healing Frequencies
        // We combine Solfeggio Base with Theta Beat for deep healing state
        // using Theta (5.5Hz) beat for relaxation, except 963Hz (Gamma/40Hz)
        case 'heal-174': base = 174; beat = 5.5; color = '#2dd4bf'; window.setCymaticState?.(22, 14); break; // Teal
        case 'heal-285': base = 285; beat = 5.5; color = '#38bdf8'; window.setCymaticState?.(21, 2); break; // Sky Blue [NEW]
        case 'heal-396': base = 396; beat = 5.5; color = '#f43f5e'; window.setCymaticState?.(22, 20); break; // Rose
        case 'heal-417': base = 417; beat = 5.5; color = '#fb923c'; window.setCymaticState?.(22, 12); break; // Orange [NEW]
        case 'heal-432': base = 432; beat = 5.5; color = '#10b981'; window.setCymaticState?.(22, 22); break; // Emerald
        case 'heal-528': base = 528; beat = 5.5; color = '#06b6d4'; window.setCymaticState?.(22, 16); break; // Cyan
        case 'heal-639': base = 639; beat = 5.5; color = '#3b82f6'; window.setCymaticState?.(21, 0); break; // Blue
        case 'heal-741': base = 741; beat = 5.5; color = '#6366f1'; window.setCymaticState?.(22, 13); break; // Indigo
        case 'heal-852': base = 852; beat = 5.5; color = '#8b5cf6'; window.setCymaticState?.(21, 5); break; // Violet
        case 'heal-963': base = 963; beat = 40; color = '#d946ef'; window.setCymaticState?.(22, 29); break; // Fuchsia (Hyper-Gamma)

        // Mu Waves (Motor Cortex / Body Awareness) - 8-13Hz range
        // Using significantly different base frequency (150Hz vs Alpha's 200Hz) for audible distinction
        // Beat at 9Hz (lower end of Mu range) for a more grounding/body-focused feel
        case 'mu': base = 150; beat = 9; color = '#10b981'; break; // Emerald


        // Hyper-Gamma (40-100Hz) - Extended range
        case 'hyper-gamma': base = 640; beat = 80; color = '#f59e0b'; break; // Amber - higher octave

        // --- HUMAN ORGAN & BODY RESONANCE FREQUENCIES ---
        case 'organ-teeth': base = 528.0; beat = 7.83; color = '#e2e8f0'; window.setCymaticState?.(22, 16); break; // Teeth & Enamel / Oral Matrix
        case 'organ-brain': base = 315.8; beat = 10.0; color = '#a855f7'; window.setCymaticState?.(19, 4); break;  // Brain & Central Nervous System
        case 'organ-heart': base = 341.3; beat = 5.5; color = '#ef4444'; window.setCymaticState?.(22, 18); break;  // Heart & Cardiovascular
        case 'organ-lungs': base = 220.0; beat = 5.5; color = '#38bdf8'; window.setCymaticState?.(21, 2); break;   // Lungs & Respiratory
        case 'organ-liver': base = 317.8; beat = 6.0; color = '#10b981'; window.setCymaticState?.(22, 12); break;  // Liver & Hepatic Matrix
        case 'organ-kidneys': base = 319.9; beat = 5.5; color = '#06b6d4'; window.setCymaticState?.(22, 9); break; // Kidneys & Renal Fluid
        case 'organ-stomach': base = 110.0; beat = 4.5; color = '#f59e0b'; window.setCymaticState?.(20, 1); break; // Stomach & Gastric Motility
        case 'organ-gut': base = 281.0; beat = 7.83; color = '#d97706'; window.setCymaticState?.(22, 14); break;   // Intestines & Microbiome
        case 'organ-pancreas': base = 117.3; beat = 5.5; color = '#eab308'; window.setCymaticState?.(13, 6); break;// Pancreas & Glycemic
        case 'organ-spleen': base = 317.8; beat = 8.5; color = '#8b5cf6'; window.setCymaticState?.(8, 7); break;   // Spleen & Lymphatic System
        case 'organ-gallbladder': base = 164.3; beat = 5.5; color = '#84cc16'; window.setCymaticState?.(11, 3); break; // Gallbladder & Biliary Duct
        case 'organ-bladder': base = 352.0; beat = 6.0; color = '#0ea5e9'; window.setCymaticState?.(21, 0); break; // Bladder & Pelvic Matrix
        case 'organ-thyroid': base = 295.8; beat = 10.0; color = '#3b82f6'; window.setCymaticState?.(22, 13); break;// Thyroid & Metabolism
        case 'organ-adrenals': base = 492.8; beat = 7.83; color = '#ec4899'; window.setCymaticState?.(22, 22); break;// Adrenal Glands & Vitality
        case 'organ-bones': base = 418.3; beat = 12.0; color = '#f8fafc'; window.setCymaticState?.(14, 9); break;  // Bones & Skeletal Matrix
        case 'organ-muscles': base = 324.0; beat = 8.0; color = '#f97316'; window.setCymaticState?.(15, 4); break;  // Muscles & Fascial Release
        case 'organ-blood': base = 321.9; beat = 10.0; color = '#dc2626'; window.setCymaticState?.(22, 20); break;  // Blood Circulation & Hemoglobin
        case 'organ-skin': base = 494.0; beat = 7.83; color = '#fb7185'; window.setCymaticState?.(6, 8); break;    // Skin & Collagen Rejuvenation
        case 'organ-eyes': base = 352.0; beat = 10.0; color = '#22d3ee'; window.setCymaticState?.(12, 7); break;   // Eyes & Retinal Rest
        case 'organ-spine': base = 136.1; beat = 5.5; color = '#6366f1'; window.setCymaticState?.(22, 10); break;  // Spine & Vertebral Alignment
    }


    if (els.baseSlider) { els.baseSlider.value = base; if (els.baseValue) els.baseValue.textContent = parseFloat(base).toFixed(1) + ' Hz'; }
    if (els.beatSlider) { els.beatSlider.value = beat; if (els.beatValue) els.beatValue.textContent = parseFloat(beat).toFixed(1) + ' Hz'; }

    // 3. Update Audio (Safely)
    try {
        updateFrequencies();
    } catch (e) {
        console.warn("[Controls] updateFrequencies warning (audio might trigger this later):", e);
    }

    if (autoStart && !state.isPlaying) {
        try {
            await startAudio();
            syncTimerForActivePlayback();
        } catch (e) {
            console.error("[Controls] Auto-start failed:", e);
        }
    } else if (autoStart && state.isPlaying) {
        syncTimerForActivePlayback();
    }

    // 4. Update Visualizer
    const activeViz = getVisualizer();
    if (activeViz) activeViz.setColor(color);
    if (els.visualColorPicker) els.visualColorPicker.value = color;
    if (els.colorPreview) els.colorPreview.style.backgroundColor = color;

    // 5. Auto-start visuals when applying preset (only if autoStart is true)
    if (autoStart) {
        resumeVisuals();
        syncAllButtons();
    }

    // 6. Save
    saveStateToLocal();
}

// Expose to global scope for HTML onclick handlers & AI Generator
window.applyPreset = applyPreset;
window.applyComboPreset = applyComboPreset;
window.handlePlayClick = handlePlayClick;
window.setVisualMode = setVisualMode;
window.updateHarmonicsLevel = updateHarmonicsLevel;

window.setBeatFrequency = function(beat) {
    if (els.beatSlider) {
        els.beatSlider.value = beat;
        if (els.beatValue) els.beatValue.textContent = beat + ' Hz';
        updateFrequencies();
    }
};

// --- COMBO PRESET LOGIC (Ambient Presets) ---
// Combines binaural frequency presets with atmospheric soundscapes
export async function applyComboPreset(comboId, btnElement) {
    // Synchronously unlock Web Audio within user gesture before any await
    try { initAudio(); } catch (e) {}

    const combo = PRESET_COMBOS.find(c => c.id === comboId);
    if (!combo) {
        console.warn('[Controls] Unknown combo preset:', comboId);
        return;
    }

    console.log('[Controls] Applying combo preset:', comboId, combo);

    // NEW: Toggle Logic - Stop if clicking same active combo preset
    if (state.isPlaying && state.activeComboPreset === comboId) {
        console.log('[Controls] Toggle: Stopping active combo preset', comboId);

        // 1. Reset all soundscape volumes to 0 IMMEDIATELY
        const soundscapeContainer = document.getElementById('soundscapeContainer');
        if (soundscapeContainer) {
            const allVolInputs = soundscapeContainer.querySelectorAll('input[data-type="vol"]');
            allVolInputs.forEach(input => {
                input.value = 0;
                const soundscapeId = input.getAttribute('data-id');
                // Update state first
                if (state.soundscapeSettings[soundscapeId]) {
                    state.soundscapeSettings[soundscapeId].vol = 0;
                }
                updateSoundscape(soundscapeId, 'vol', 0);
                // Update display
                const valSpan = input.closest('div')?.querySelector('[data-val="vol"]');
                if (valSpan) valSpan.textContent = '0%';
            });
        }

        // 2. Stop the main audio session using standard logic
        handlePlayClick();

        // 3. Pause visuals when combo preset is toggled off
        setTimeout(() => {
            if (!isVisualsPaused()) {
                pauseVisuals();
            }
            syncAllButtons();
        }, 100);

        state.activeComboPreset = null;
        updatePresetButtons(null);
        return;
    }


    // Track active combo preset
    state.activeComboPreset = comboId;

    // Stop conflicting external audio
    if (typeof window !== 'undefined') {
        try { if (window.stopStory) window.stopStory(); } catch (e) { }
        try { if (window.stopClassical) window.stopClassical(); } catch (e) { }
        try { if (window.stopCustomAudio) window.stopCustomAudio(); } catch (e) { }
        try { if (window.stopAllLoops) window.stopAllLoops(); } catch (e) { }
    }

    // Turn off audio first if playing (visuals continue independently)
    const wasPlaying = isAudioPlaying(); // Use helper to catch fade states

    if (wasPlaying) {
        console.log('[Controls] Stopping audio before applying combo preset');
        // Do NOT use handlePlayClick() here, as it has "resume if stopping" logic
        state.isStopping = true;
        // Kill currently playing audio immediately to prevent overlap
        stopAudio(true);
        cancelStopAudio();
        cancelFadeOut();
        state.isStopping = false;
    }

    // 1. Update frequencies immediately (bypass Firebase dependency)
    const presetFrequencies = {
        'delta': { base: 100, beat: 2.5, color: '#6366f1' },
        'theta': { base: 144, beat: 5.5, color: '#a855f7' },
        'alpha': { base: 120, beat: 10, color: '#60a5fa' },
        'beta': { base: 200, beat: 20, color: '#facc15' },
        'gamma': { base: 200, beat: 40, color: '#f472b6' },
        'mu': { base: 150, beat: 9, color: '#10b981' }
    };

    const freq = presetFrequencies[combo.preset];
    if (freq && els.baseSlider && els.beatSlider) {
        els.baseSlider.value = freq.base;
        els.beatSlider.value = freq.beat;
        if (els.baseValue) els.baseValue.textContent = parseFloat(freq.base).toFixed(1) + ' Hz';
        if (els.beatValue) els.beatValue.textContent = parseFloat(freq.beat).toFixed(1) + ' Hz';

        // Update audio frequencies
        try {
            updateFrequencies();
        } catch (e) {
            console.warn('[Controls] updateFrequencies warning:', e);
        }
    }

    // 2. Apply the full base preset WITHOUT auto-starting
    // We'll manually start audio  after everything is set up
    await applyPreset(combo.preset, null, false, true).catch(err => {
        console.warn('[Controls] Preset application failed, continuing with soundscape updates:', err);
    });

    // 3. Reset all soundscape volumes to 0 first
    // 3. Reset all active soundscapes (Nuclear Option)
    resetAllSoundscapes();

    // Also clear UI values to match
    const soundscapeContainer = document.getElementById('soundscapeContainer');
    if (soundscapeContainer) {
        const allVolInputs = soundscapeContainer.querySelectorAll('input[data-type="vol"]');
        allVolInputs.forEach(input => {
            input.value = 0;
            const valSpan = input.closest('div')?.querySelector('[data-val="vol"]');
            if (valSpan) valSpan.textContent = '0%';
        });
    }

    // Reset state values in memory too
    Object.keys(state.soundscapeSettings).forEach(id => {
        state.soundscapeSettings[id].vol = 0;
    });

    // 4. Activate the specified soundscapes with default volume (0.25) in state first so startAudio() launches them cleanly
    if (Array.isArray(combo.soundscapes)) {
        combo.soundscapes.forEach(soundscapeId => {
            const vol = 0.25; // 50% when displayed (0.25 * 200)
            const prev = state.soundscapeSettings[soundscapeId] || { tone: 0.5, speed: 0.5 };
            state.soundscapeSettings[soundscapeId] = { ...prev, vol };

            if (soundscapeContainer) {
                const volInput = soundscapeContainer.querySelector(`input[data-id="${soundscapeId}"][data-type="vol"]`);
                if (volInput) {
                    volInput.value = vol;
                    const valSpan = volInput.closest('div')?.querySelector('[data-val="vol"]');
                    if (valSpan) valSpan.textContent = Math.round(vol * 200) + '%';
                }
            }
        });
    }

    // 4b. Set atmosphere master slider value BEFORE startAudio() so safeAtmos reads the target level
    if (combo.atmosVolume !== undefined && els.atmosMasterSlider) {
        els.atmosMasterSlider.value = combo.atmosVolume;
        if (els.atmosMasterValue) {
            els.atmosMasterValue.textContent = Math.round(combo.atmosVolume * 100) + '%';
        }
    }

    // 5. Set Harmonics Level
    if (combo.harmonicsLevel !== undefined) {
        const hSlider = document.getElementById('cymaticsHarmonicsSlider');
        const hVal    = document.getElementById('cymaticsHarmonicsVal');
        if (hSlider) {
            hSlider.value = combo.harmonicsLevel;
            if (hVal) hVal.textContent = Math.round(combo.harmonicsLevel * 100) + '%';
        }
        updateHarmonicsLevel(combo.harmonicsLevel);
    }

    // 5. Update visualizer color
    if (combo.color) {
        const viz = getVisualizer();
        if (viz) viz.setColor(combo.color);
        if (els.visualColorPicker) els.visualColorPicker.value = combo.color;
        if (els.colorPreview) els.colorPreview.style.backgroundColor = combo.color;
    }

    // 6. Update UI buttons (highlight selected combo)
    if (els.presetButtons) {
        els.presetButtons.forEach(b => {
            b.classList.remove('preset-active', 'bg-white/10', 'border-white/20');
            b.style.boxShadow = '';
            b.style.background = '';
            b.style.borderColor = '';
            b.classList.add('bg-white/5', 'border-white/10');
        });
    }
    if (btnElement) {
        btnElement.classList.remove('bg-white/5', 'border-white/10');
        btnElement.classList.add('preset-active');
        btnElement.style.borderColor = 'var(--accent)';
        btnElement.style.background = 'color-mix(in srgb, var(--accent) 15%, transparent)';
        btnElement.style.boxShadow = '0 0 20px var(--accent-glow), inset 0 0 10px color-mix(in srgb, var(--accent) 10%, transparent)';
    }

    // 7. Total Immersion: Apply Visuals (never block audio startup on visual loader errors)
    try {
        if (combo.visuals && combo.visuals.length > 0) {
            console.log('[Controls] Total Immersion: Applying combo visuals', combo.visuals);
            if (window.setVisualMode) {
                window.setVisualMode(combo.visuals);
            }
        }

        // 7.5. Apply Cymatics
        if (combo.cymaticClass !== undefined && combo.cymaticVariation !== undefined) {
            console.log('[Controls] Applying cymatics:', combo.cymaticClass, combo.cymaticVariation);
            if (window.setCymaticState) {
                window.setCymaticState(combo.cymaticClass, combo.cymaticVariation);
            }
        }
    } catch (visErr) {
        console.warn('[Controls] Combo visual update skipped:', visErr?.message || visErr);
    }

    // 8. Save state
    saveStateToLocal();

    console.log('[Controls] Combo preset configured:', comboId);

    // 8. Start both binaural beats AND ambience together
    try {
        await startAudio();
        if (state.audioCtx && state.audioCtx.state === 'suspended') {
            await state.audioCtx.resume().catch(() => {});
        }
        updateAtmosMaster();
        resumeVisuals();
        syncTimerForActivePlayback();
        syncAllButtons();

        // Show toast
        showToast(`🎧 ${combo.label}: ${combo.description} `, 'success');

        console.log('[Controls] Combo preset fully active - beats + ambience');
    } catch (err) {
        console.error('[Controls] Failed to start combo preset:', err);
    }

    return true;
}
/** LEGACY FAILSAFE - DO NOT REMOVE **/
window.renderThemeModal = () => {
    console.log('[Failsafe] renderThemeModal redirected to showThemeGallery');
    if (typeof showThemeGallery === 'function') showThemeGallery();
};


export function initThemeModal() {
    console.log('[Theme] initThemeModal CALLED (Optimized)');
    const grid = document.getElementById('themeGrid');
    const container = document.getElementById('themeModalContent');
    if (!grid || !container) {
        console.warn('[Theme] target elements missing for initThemeModal');
        return;
    }

    grid.innerHTML = ''; // Clear existing

    // Non-blocking referral count fetch
    const renderThemes = (refCount) => {
        grid.innerHTML = ''; // Clear for fresh render or update
        Object.keys(THEMES).forEach(key => {
            const theme = THEMES[key];
            const isLocked = theme.threshold && refCount < theme.threshold;

            const card = document.createElement('div');
            const currentTheme = document.body && document.body.dataset ? document.body.dataset.theme : (document.body && document.body.getAttribute ? document.body.getAttribute('data-theme') : 'default');
            card.className = `theme-card group ${currentTheme === key ? 'active' : ''} ${isLocked ? 'locked opacity-60' : ''} `;
            card.style.setProperty('--theme-bg', theme.bg);
            if (card.dataset) card.dataset.themeId = key;
            const displayName = key === 'default' ? 'Emerald' : key;
            const prettyName = displayName.charAt(0).toUpperCase() + displayName.slice(1);
            const themeDesc = isLocked ? `Refer ${theme.threshold} friends to unlock this Ambassador theme.` : getThemeDesc(key);
            if (card.setAttribute) {
                card.setAttribute('data-theme-id', key);
                card.setAttribute('role', 'button');
                card.setAttribute('tabindex', '0');
                card.setAttribute('data-tooltip-title', `${prettyName} Theme`);
                card.setAttribute('data-tooltip-desc', themeDesc);
            }

            // Card HTML
            card.innerHTML = `
                <div class="theme-preview">
                    <div class="absolute inset-0 opacity-50" style="background: radial-gradient(circle at 50% 50%, ${theme.accent}, transparent 70%);"></div>
                    ${isLocked ? `
                        <div class="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-white/80">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                        </div>
                    ` : ''}
                </div>
                <div class="p-3 theme-card-content">
                    <div class="flex justify-between items-start mb-1">
                        <div class="theme-card-title text-sm font-bold capitalize">${displayName}</div>
                        ${isLocked ? `<span class="text-[9px] font-bold text-amber-500">REF: ${refCount}/${theme.threshold}</span>` : ''}
                    </div>
                    <div class="theme-card-desc text-[10px] opacity-70">
                        ${themeDesc}
                    </div>
                </div>
            `;

            card.onclick = () => {
                if (isLocked) {
                    showToast(`🤝 Refer ${theme.threshold - refCount} more friends to unlock ${displayName}!`, 'warning');
                    return;
                }
                setTheme(key);
                document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                setTimeout(closeThemeModal, 300);
            };
            card.onkeydown = (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    card.onclick();
                }
            };

            grid.appendChild(card);
        });
    };

    // Initial render with 0 (or cached if we add it)
    renderThemes(0);

    // Background update
    if (state.currentUser) {
        getReferralCount(state.currentUser.uid).then(count => {
            console.log('[Theme] Async referral count update:', count);
            renderThemes(count);
        }).catch(err => {
            console.error('[Theme] Failed to update referral count:', err);
        });
    }


    // Close Button
    const closeBtn = document.getElementById('closeThemeBtn');
    if (closeBtn) closeBtn.onclick = closeThemeModal;

    // Click outside to close
    const modal = document.getElementById('themeModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeThemeModal();
        });
    }

    // --- Cursor Settings UI (Inlined for robustness) ---
    const existing = document.getElementById('cursorSettingsDefinitive');
    if (existing) existing.remove();

    const section = document.createElement('div');
    section.id = 'cursorSettingsDefinitive';
    section.className = 'mt-6 pt-6 border-t border-white/10';

    const savedShape = localStorage.getItem('mindwave_cursor_shape') || 'default';
    const savedColor = localStorage.getItem('mindwave_cursor_color') || null;
    const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#60a9ff';
    const effectiveColor = savedColor || accentColor;

    const CURSOR_SHAPES_DATA = [
        { id: 'sun', name: 'Sun', icon: '☀️' },
        { id: 'moon', name: 'Moon', icon: '🌙' },
        { id: 'heart', name: 'Heart', icon: '❤️' },
        { id: 'mindwave', name: 'MindWave', icon: '<img src="./mindwave-cursor.png" width="24" height="24" style="display:inline-block;">' },
        { id: 'sun2', name: 'Sun 2', icon: '🌞' },
        { id: 'default', name: 'Default', icon: '🖱️' }
    ];

    section.innerHTML = `
        <div class="flex items-center gap-3 mb-4">
            <div class="p-2 rounded-lg bg-[var(--accent)]/20">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="var(--accent)" stroke="var(--accent)" stroke-width="1.5">
                    <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="M13 13l6 6" fill="none"/>
                </svg>
            </div>
            <div>
                <h3 class="text-sm font-bold tracking-tight">CUSTOM CURSOR</h3>
                <div class="text-xs opacity-70">Choose shape and color</div>
            </div>
        </div>
        <div class="flex items-center gap-3 mb-4 p-3 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/20">
            <span class="text-xs font-medium">Color:</span>
            <div class="relative group">
                <div id="cursorColorPreview" class="w-8 h-8 rounded-full border-2 border-[var(--accent)]/40 cursor-pointer shadow-lg transition-transform hover:scale-110" style="background-color: ${effectiveColor};"></div>
                <input type="color" id="cursorColorPicker" value="${savedColor || '#60a9ff'}" class="absolute inset-0 opacity-0 cursor-pointer w-full h-full">
            </div>
            <button id="resetCursorColor" class="px-3 py-1.5 text-[11px] font-semibold rounded-lg bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 transition-all border border-[var(--accent)]/30">Reset</button>
        </div>
        <div class="grid grid-cols-3 sm:grid-cols-5 gap-2" id="cursorShapeGrid">
            ${CURSOR_SHAPES_DATA.map(s => `
                <button class="cursor-option p-3 rounded-xl text-center transition-all border ${s.id === savedShape ? 'active bg-[var(--accent)]/20 border-[var(--accent)]' : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'}" data-shape="${s.id}" title="${s.name}">
                    <span class="text-2xl block">${s.icon}</span>
                    <div class="text-[10px] mt-1 font-semibold">${s.name}</div>
                </button>
            `).join('')}
        </div>`;

    container.appendChild(section);

    // Event Listeners for Cursor
    section.querySelectorAll('.cursor-option').forEach(btn => {
        btn.addEventListener('click', () => {
            if (typeof window.setCursorShape === 'function') {
                window.setCursorShape(btn.dataset.shape);
                // Update UI active state
                section.querySelectorAll('.cursor-option').forEach(b => b.classList.remove('active', 'bg-[var(--accent)]/20', 'border-[var(--accent)]'));
                btn.classList.add('active', 'bg-[var(--accent)]/20', 'border-[var(--accent)]');
            }
        });
    });

    const cp = section.querySelector('#cursorColorPicker');
    if (cp) {
        ['input', 'change'].forEach(evt => {
            cp.addEventListener(evt, (e) => {
                if (typeof window.setCursorColor === 'function') {
                    window.setCursorColor(e.target.value);
                    const prev = section.querySelector('#cursorColorPreview');
                    if (prev) prev.style.backgroundColor = e.target.value;
                }
            });
        });
    }

    const rb = section.querySelector('#resetCursorColor');
    if (rb) {
        rb.addEventListener('click', () => {
            if (typeof window.resetCursorColor === 'function') {
                window.resetCursorColor();
            }
        });
    }
}

function getThemeDesc(key) {
    switch (key) {
        // Original Dark Themes
        case 'default': return "Clean Slate";
        case 'midnight': return "Deep Blue Focus";
        case 'ember': return "Warm Intensity";
        case 'abyss': return "Total Darkness";
        case 'cyberpunk': return "Neon & High-Contrast";
        case 'nebula': return "Cosmic Depth";
        case 'quantum': return "Matrix Grid";
        case 'sunset': return "Synthwave Glow";

        // Ambassador Themes
        case 'platinum': return "Elite Silver Focus";
        case 'titanium': return "Indigo Power State";
        case 'supernova': return "Peak Energetic Flow";

        // Premium Dark Themes
        case 'aurora': return "Glacial Cyan";
        case 'forest': return "Natural Green";
        case 'royal': return "Purple Elegance";
        case 'ocean': return "Deep Sea Blue";
        case 'rose': return "Pink Blush";
        case 'gold': return "Amber Warmth";
        case 'obsidian': return "Pure Monochrome";
        case 'arctic': return "Ice Blue";
        case 'sentaient': return "Deep Space Blue & Orange";

        // Light Themes
        case 'cloud': return "Light & Airy";
        case 'dawn': return "Soft Rose";
        case 'paper': return "Clean Minimalism";
        case 'ash': return "Subtle Gray";

        default: return "Custom Theme";
    }
}

/**
 * Definitive function to show the theme gallery.
 * Renamed from openThemeModal to bypass potential caching/reference errors.
 */
export function showThemeGallery() {
    console.log('[Theme] showThemeGallery CALLED');
    const modal = document.getElementById('themeModal');
    const card = document.getElementById('themeModalCard');
    if (!modal || !card) return;

    // Simplified: Just update active state and show
    const currentTheme = document.body && document.body.dataset ? document.body.dataset.theme : (document.body && document.body.getAttribute ? document.body.getAttribute('data-theme') : 'default');
    document.querySelectorAll('.theme-card').forEach(card => {
        if (card.dataset.themeId === currentTheme) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });

    // Show modal
    modal.classList.remove('hidden');
    void modal.offsetWidth; // Force reflow
    modal.classList.add('active');

    // Reset scroll position on open
    const scrollContent = document.getElementById('themeModalContent');
    if (scrollContent) scrollContent.scrollTop = 0;

    // Animation
    card.classList.remove('opacity-0', 'scale-95');
    card.classList.add('opacity-100', 'scale-100');

    // Layout
    if (typeof adjustModalLayout === 'function') {
        adjustModalLayout(modal);
    }
}

export function closeThemeModal() {
    const modal = document.getElementById('themeModal');
    const card = document.getElementById('themeModalCard');
    if (modal && card) {
        card.classList.remove('scale-100', 'opacity-100');
        card.classList.add('scale-95', 'opacity-0');

        setTimeout(() => {
            modal.classList.remove('active');
            setTimeout(() => modal.classList.add('hidden'), 300);
        }, 300);
    }
}
window.showThemeGallery = showThemeGallery;
window.closeThemeModal = closeThemeModal;
export function updatePresetButtons(activeType) {
    if (!els.presetButtons) return;

    els.presetButtons.forEach(b => {
        // Remove active styling classes
        b.classList.remove('preset-active', 'border-[var(--accent)]', 'text-[var(--accent)]', 'bg-white/10', 'border-white/20');
        b.style.boxShadow = '';
        b.style.background = '';
        b.style.borderColor = '';

        // Add inactive styling
        b.classList.add('bg-white/5', 'border-white/10');

        // Check if this button matches the active type
        if (activeType && b.getAttribute('onclick') && b.getAttribute('onclick').includes(`'${activeType}'`)) {
            // Remove inactive styling
            b.classList.remove('bg-white/5', 'border-white/10');
            
            // Add prominent active styling
            b.classList.add('preset-active');
            b.style.borderColor = 'var(--accent)';
            b.style.background = 'color-mix(in srgb, var(--accent) 15%, transparent)';
            b.style.boxShadow = '0 0 20px var(--accent-glow), inset 0 0 10px color-mix(in srgb, var(--accent) 10%, transparent)';
        }
    });
}

// =============================================================================
// DJ PADS CONTROLLER
// =============================================================================

let djCurrentCategory = 'ambient';
let djMode = 'oneshot'; // 'oneshot' or 'loop'
let djShowAllCategories = true; // Default to showing all categories when DJ Studio expands

// Helper functions that need to be accessible to the global reset function
let renderAllDJPads;
let updateShowAllButton;

// Global function for Expand All button to reset DJ Studio to Show All view
// Must be at module level to be available when index.html needs it
window.resetDJStudioToShowAll = function () {
    console.log('[DJ Studio] Reset function called, djShowAllCategories is:', djShowAllCategories);

    // Always force reset to show all
    djShowAllCategories = true;

    // Force re-render with a slight delay to ensure DOM is ready
    setTimeout(() => {
        console.log('[DJ Studio] Resetting to Show All Categories from Expand All button');

        if (renderAllDJPads) renderAllDJPads();
        if (updateShowAllButton) updateShowAllButton();

        // Deactivate all category tabs
        const tabs = document.querySelectorAll('.dj-cat-tab');
        tabs.forEach(tab => {
            tab.className = 'dj-cat-tab px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide bg-white/5 text-[var(--text-muted)] border border-white/10 whitespace-nowrap hover:bg-white/10';
        });

        console.log('[DJ Studio] Reset complete, processed', tabs.length, 'tabs');
    }, 10);
};

function setupDJPads() {
    const grid = document.getElementById('djPadsGrid');
    const categoryTabs = document.getElementById('djCategoryTabs');
    const masterVolume = document.getElementById('djMasterVolume');
    const masterValue = document.getElementById('djMasterValue');
    const modeOneShot = document.getElementById('djModeOneShot');
    const modeLoop = document.getElementById('djModeLoop');
    const stopAllBtn = document.getElementById('djStopAll');
    const showAllBtn = document.getElementById('djShowAllCategoriesBtn'); // NEW

    if (!grid) {
        console.log('[DJ Pads] UI elements not found, skipping setup');
        return;
    }

    console.log('[DJ Pads] Initializing...');

    // Render all categories by default to show full DJ Studio collection
    renderAllDJPads();
    updateShowAllButton(); // Ensure "All" button shows active state on load

    // Category Tab Clicks
    if (categoryTabs) {
        categoryTabs.querySelectorAll('.dj-cat-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const category = tab.dataset.category;
                if (category && category !== djCurrentCategory) {
                    djCurrentCategory = category;
                    djShowAllCategories = false; // Exit "show all" mode
                    updateShowAllButton(); // Update button state
                    updateCategoryTabs();
                    renderDJPads(category);
                }
            });
        });
    }

    // NEW: Show All Categories Button
    if (showAllBtn) {
        showAllBtn.addEventListener('click', () => {
            djShowAllCategories = !djShowAllCategories;

            if (djShowAllCategories) {
                renderAllDJPads();
                // Deactivate category tabs
                const tabs = document.querySelectorAll('.dj-cat-tab');
                tabs.forEach(tab => {
                    tab.className = 'dj-cat-tab px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide bg-white/5 text-[var(--text-muted)] border border-white/10 whitespace-nowrap hover:bg-white/10';
                });
            } else {
                // Return to current category
                updateCategoryTabs();
                renderDJPads(djCurrentCategory);
            }

            updateShowAllButton();
        });
    }


    // Mode Toggle
    if (modeOneShot) {
        modeOneShot.addEventListener('click', () => {
            if (djMode !== 'oneshot') {
                djMode = 'oneshot';
                updateModeButtons();
            }
        });
    }

    if (modeLoop) {
        modeLoop.addEventListener('click', () => {
            if (djMode !== 'loop') {
                djMode = 'loop';
                updateModeButtons();
            }
        });
    }

    // Master Volume
    if (masterVolume) {
        masterVolume.addEventListener('input', () => {
            const vol = parseFloat(masterVolume.value);
            if (masterValue) masterValue.textContent = Math.round(vol * 100) + '%';
            setDJVolume(vol);
        });
    }

    // Stop All
    if (stopAllBtn) {
        stopAllBtn.addEventListener('click', () => {
            console.log('[DJ Pads] Stop All clicked');
            stopAllLoops();
            updateAllPadStates();
            showToast('All DJ sounds stopped', 'info');
        });
    } else {
        console.warn('[DJ Pads] Stop All button not found');
    }

    // Pitch Slider
    const pitchSlider = document.getElementById('djSoundPitch');
    const pitchValue = document.getElementById('djSoundPitchVal');
    if (pitchSlider) {
        pitchSlider.addEventListener('input', () => {
            const val = parseInt(pitchSlider.value);
            setDJPitch(val);
            pitchValue.textContent = val > 0 ? `+ ${val} ` : val;
        });
    }

    // Tone Slider
    const toneSlider = document.getElementById('djSoundTone');
    const toneValue = document.getElementById('djSoundToneVal');
    if (toneSlider) {
        toneSlider.addEventListener('input', () => {
            const val = parseInt(toneSlider.value);
            setDJTone(val);
            // Format value display (e.g., 4000 -> "4k")
            if (val >= 1000) {
                toneValue.textContent = (val / 1000).toFixed(val % 1000 === 0 ? 0 : 1) + 'k';
            } else {
                toneValue.textContent = val;
            }
        });
    }

    // Speed Slider
    const speedSlider = document.getElementById('djSoundSpeed');
    const speedValue = document.getElementById('djSoundSpeedVal');
    if (speedSlider) {
        speedSlider.addEventListener('input', () => {
            const val = parseFloat(speedSlider.value);
            setDJSpeed(val);
            speedValue.textContent = val.toFixed(1) + 'x';
        });
    }

    console.log('[DJ Pads] Setup complete');
}

// Helper to get consistent category colors
function getCategoryColor(cat) {
    if (cat === 'pulse') {
        return {
            name: 'red',
            text: 'text-red-400',
            bg: 'bg-red-500/20',
            border: 'border-red-500/30',
            from: 'from-red-500',
            to: 'to-rose-600',
            glow: 'shadow-red-500/30'
        };
    } else if (cat === 'drops') {
        return {
            name: 'blue',
            text: 'text-blue-400',
            bg: 'bg-blue-500/20',
            border: 'border-blue-500/30',
            from: 'from-blue-500',
            to: 'to-indigo-600',
            glow: 'shadow-blue-500/30'
        };
    } else if (cat === 'texture') {
        return {
            name: 'gold',
            text: 'text-amber-500',
            bg: 'bg-amber-500/20',
            border: 'border-amber-500/30',
            from: 'from-amber-400',
            to: 'to-amber-600',
            glow: 'shadow-amber-500/30'
        };
    } else if (cat === 'healing') {
        return {
            name: 'emerald',
            text: 'text-emerald-400',
            bg: 'bg-emerald-500/20',
            border: 'border-emerald-500/30',
            from: 'from-emerald-500',
            to: 'to-green-600',
            glow: 'shadow-emerald-500/30'
        };
    } else if (cat === 'ambient') {
        return {
            name: 'purple',
            text: 'text-purple-400',
            bg: 'bg-purple-500/20',
            border: 'border-purple-500/30',
            from: 'from-purple-500',
            to: 'to-violet-600',
            glow: 'shadow-purple-500/30'
        };
    } else if (cat === 'bass') {
        return {
            name: 'indigo',
            text: 'text-indigo-400',
            bg: 'bg-indigo-500/20',
            border: 'border-indigo-500/30',
            from: 'from-indigo-500',
            to: 'to-blue-600',
            glow: 'shadow-indigo-500/30'
        };
    }
    // Default
    return {
        name: 'gray',
        text: 'text-[var(--text-muted)]',
        bg: 'bg-white/5',
        border: 'border-white/10',
        from: 'from-gray-500',
        to: 'to-gray-600',
        glow: 'shadow-gray-500/30'
    };
}

function updateCategoryTabs() {
    const tabs = document.querySelectorAll('.dj-cat-tab');

    // Check for Light Mode
    const themeAttr = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme');
    const lightThemes = ['cloud', 'dawn', 'paper', 'ash'];
    const isLight = lightThemes.includes(themeAttr) || document.body.getAttribute('data-theme-type') === 'light';

    tabs.forEach(tab => {
        const cat = tab.dataset.category;
        const colors = getCategoryColor(cat);

        if (cat === djCurrentCategory) {
            // Active state
            if (isLight) {
                // Light Mode Active: Accent Tint BG + Category Text/Border
                // Use color-mix for valid opacity with hex variable
                tab.className = `dj-cat-tab px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide whitespace-nowrap border shadow-sm ${colors.text}`;
                tab.style.borderColor = 'currentColor';
                tab.style.backgroundColor = 'color-mix(in srgb, var(--accent), transparent 80%)';
            } else {
                // Dark Mode Active: Legacy
                tab.className = `dj-cat-tab px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide whitespace-nowrap ${colors.bg} ${colors.text} border ${colors.border}`;
                tab.style.borderColor = '';
                tab.style.backgroundColor = '';
            }
        } else {
            // Inactive state
            tab.style.backgroundColor = ''; // Reset
            if (isLight) {
                tab.className = `dj-cat-tab px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide whitespace-nowrap bg-transparent hover:bg-black/5 text-[var(--text-muted)] border border-transparent hover:border-black/5`;
                tab.style.borderColor = '';
            } else {
                tab.className = `dj-cat-tab px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide whitespace-nowrap hover:bg-white/10 ${colors.text} border border-white/10 hover:border-white/20`;
                tab.style.borderColor = '';
            }
        }
    });

    // Also update Show All/Stop All buttons
    updateShowAllButton();
    updateStopAllButton();
}



function updateModeButtons() {
    const modeOneShot = document.getElementById('djModeOneShot');
    const modeLoop = document.getElementById('djModeLoop');

    // Check for Light Mode
    const themeAttr = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme');
    const lightThemes = ['cloud', 'dawn', 'paper', 'ash'];
    const isLight = lightThemes.includes(themeAttr) || document.body.getAttribute('data-theme-type') === 'light';

    if (modeOneShot) {
        if (djMode === 'oneshot') {
            if (isLight) {
                // Light Mode Active: Accent Tint BG
                modeOneShot.className = 'dj-mode-btn px-2 py-1 rounded text-[9px] font-bold text-[var(--accent)] border border-[var(--accent)] shadow-sm';
                modeOneShot.style.backgroundColor = 'color-mix(in srgb, var(--accent), transparent 80%)';
            } else {
                // Dark Mode Active: Pink (Legacy)
                modeOneShot.className = 'dj-mode-btn px-2 py-1 rounded text-[9px] font-bold bg-pink-500/20 text-pink-400 border border-pink-500/30';
                modeOneShot.style.backgroundColor = '';
            }
        } else {
            // Inactive
            modeOneShot.className = 'dj-mode-btn px-2 py-1 rounded text-[9px] font-bold bg-white/5 text-[var(--text-muted)] border border-white/10 hover:bg-white/10';
            modeOneShot.style.backgroundColor = '';
        }
    }

    if (modeLoop) {
        if (djMode === 'loop') {
            if (isLight) {
                // Light Mode Active: Accent Tint BG
                modeLoop.className = 'dj-mode-btn px-2 py-1 rounded text-[9px] font-bold text-[var(--accent)] border border-[var(--accent)] shadow-sm';
                modeLoop.style.backgroundColor = 'color-mix(in srgb, var(--accent), transparent 80%)';
            } else {
                // Dark Mode Active: Pink (Legacy)
                modeLoop.className = 'dj-mode-btn px-2 py-1 rounded text-[9px] font-bold bg-pink-500/20 text-pink-400 border border-pink-500/30';
                modeLoop.style.backgroundColor = '';
            }
        } else {
            // Inactive
            modeLoop.className = 'dj-mode-btn px-2 py-1 rounded text-[9px] font-bold bg-white/5 text-[var(--text-muted)] border border-white/10 hover:bg-white/10';
            modeLoop.style.backgroundColor = '';
        }
    }
}

function renderDJPads(category) {
    const grid = document.getElementById('djPadsGrid');
    if (!grid) return;

    const catData = DJ_SOUNDS[category];
    if (!catData) {
        console.warn('[DJ Pads] Unknown category:', category);
        return;
    }

    // Get gradient colors based on category using helper
    const colors = getCategoryColor(category);
    let gradientFrom = colors.from;
    let gradientTo = colors.to;
    let borderColor = colors.border;
    let textColor = colors.text;
    let glowColor = colors.glow;

    grid.innerHTML = '';

    // Check for Light Mode
    const themeAttr = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme');
    const lightThemes = ['cloud', 'dawn', 'paper', 'ash'];
    const isLight = lightThemes.includes(themeAttr) || document.body.getAttribute('data-theme-type') === 'light';

    Object.entries(catData.sounds).forEach(([id, sound]) => {
        const isActive = isLoopActive(id);
        const canLoop = sound.canLoop;

        let inactiveClasses = `bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20`;
        let inactiveStyle = '';

        if (!isActive && isLight) {
            // Light Mode Outline Style: Transparent BG, Colored Border, Colored Text
            // We use inline styles for the specific category color on border/text
            inactiveClasses = `bg-transparent hover:bg-[var(--accent)]/5`;
            // Note: Border width is handled by 'border' class in template below
        }

        const pad = document.createElement('button');
        pad.className = `dj-pad group relative flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-150 active:scale-95
            ${isActive
                ? `bg-gradient-to-br ${gradientFrom}/30 ${gradientTo}/20 ${borderColor} shadow-lg ${glowColor}`
                : inactiveClasses}`;

        pad.dataset.soundId = id;
        pad.dataset.canLoop = canLoop;

        // Force inline colors for Light Mode Inactive
        if (!isActive && isLight) {
            pad.style.borderColor = textColor.replace('text-', 'var(--color-').replace('-400', '-500'); // Approximate or use standard var if possible? 
            // Better: use the hex colors from getCategoryColor logic/map if we had access, 
            // OR just use the computed color of the text class.
            // Simpler: Use the text class for the element, and set border-color: currentColor
            pad.style.borderColor = 'currentColor';
            pad.style.color = 'currentColor';
            // Wait, we need to SET the color first. 
            // The class `textColor` (e.g. text-blue-400) is NOT applied to the pad container, it's inside on the icon/label?
            // Actually, usually `text-blue-400` is applied to inner, but we want the Whole Pad to have this text color so border matches.
            pad.classList.add(textColor);
        }

        // Add loop indicator if looping
        const loopIndicator = isActive ? `<div class="absolute top-1 right-1 w-2 h-2 rounded-full bg-gradient-to-r ${gradientFrom} ${gradientTo} animate-pulse"></div>` : '';

        // Active class for label
        const activeClass = isActive ? 'dj-pad-active' : '';

        // Inner content
        // If Light Mode Inactive, we already set text color on parent, so no need for explicit color classes on children unless we want to override?
        // But `sound.icon` might not inherit? Icons are text usually.

        pad.innerHTML = `
            ${loopIndicator}
            <span class="dj-pad-icon text-2xl mb-1">${sound.icon}</span>
            <span class="dj-pad-label text-[10px] font-bold uppercase tracking-wide ${activeClass}">${sound.label}</span>
            ${canLoop ? `<span class="dj-pad-loop text-[8px] mt-0.5">● LOOP</span>` : ''}
        `;

        // Click handler
        pad.addEventListener('click', () => handlePadClick(id, canLoop, category));

        // Touch feedback
        pad.addEventListener('touchstart', () => {
            pad.classList.add('scale-95');
        }, { passive: true });
        pad.addEventListener('touchend', () => {
            pad.classList.remove('scale-95');
        }, { passive: true });

        grid.appendChild(pad);
    });
}

async function handlePadClick(soundId, canLoop, category) {
    // Initialize audio context if not already
    if (!state.audioCtx || state.audioCtx.state === 'closed') {
        console.log('[DJ Pads] No audio context, initializing...');
        try {
            // Import and call initAudio to create the audio context
            const { initAudio } = await import('../audio/engine.js');
            initAudio();

            // Give it a moment to initialize
            await new Promise(r => setTimeout(r, 100));

            if (!state.audioCtx) {
                console.error('[DJ Pads] Failed to create audio context');
                showToast('Could not start audio. Please try again.', 'error');
                return;
            }
        } catch (e) {
            console.error('[DJ Pads] Audio init error:', e);
            showToast('Audio initialization failed', 'error');
            return;
        }
    }

    // Resume audio context if suspended (browser autoplay policy)
    if (state.audioCtx.state === 'suspended') {
        try {
            await state.audioCtx.resume();
            console.log('[DJ Pads] Audio context resumed');
        } catch (e) {
            console.warn('[DJ Pads] Could not resume audio context:', e);
        }
    }

    // Initialize DJ audio system
    initDJAudio();

    if (djMode === 'loop' && canLoop) {
        // Toggle loop
        if (isLoopActive(soundId)) {
            stopLoop(soundId);
        } else {
            startLoop(soundId);
        }
        // Re-render to update pad state
        setTimeout(() => renderDJPads(category), 50);
    } else {
        // One-shot
        triggerOneShot(soundId);

        // Visual feedback for one-shot
        const pad = document.querySelector(`[data-sound-id="${soundId}"]`);
        if (pad) {
            pad.classList.add('ring-2', 'ring-white/50');
            setTimeout(() => {
                pad.classList.remove('ring-2', 'ring-white/50');
            }, 150);
        }
    }
}

function updateAllPadStates() {
    // Re-render current category to update all pad states
    if (djShowAllCategories) {
        renderAllDJPads();
    } else {
        renderDJPads(djCurrentCategory);
    }
}

// NEW: Render all pads from all categories
renderAllDJPads = function () {
    const grid = document.getElementById('djPadsGrid');
    if (!grid) return;

    grid.innerHTML = '';
    grid.className = 'grid grid-cols-3 gap-2'; // Keep same grid

    // Categories to render in order
    const categories = ['ambient', 'pulse', 'texture', 'healing', 'drops'];

    categories.forEach(category => {
        const catData = DJ_SOUNDS[category];
        if (!catData) return;

        // Category-specific styling using helper
        const colors = getCategoryColor(category);
        const headerColor = colors.text;

        const icon = catData.sounds[Object.keys(catData.sounds)[0]]?.icon || '';
        const header = document.createElement('div');
        header.className = 'text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)] flex items-center gap-2';
        header.style.gridColumn = '1 / -1'; // Span all columns (equivalent to col-span-3)
        header.style.marginTop = category === categories[0] ? '0' : '24px'; // 24px spacing between categories
        header.style.marginBottom = '8px';

        header.innerHTML = `<span class="${headerColor}">${icon} ${category.toUpperCase()}</span>`;
        header.innerHTML += '<div class="flex-1 h-px bg-white/10"></div>';
        grid.appendChild(header);

        // Get gradient colors based on category
        let gradientFrom = colors.from;
        let gradientTo = colors.to;
        let borderColor = colors.border;
        let glowColor = colors.glow;

        // Check for Light Mode
        const themeAttr = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme');
        const lightThemes = ['cloud', 'dawn', 'paper', 'ash'];
        const isLight = lightThemes.includes(themeAttr) || document.body.getAttribute('data-theme-type') === 'light';

        // Add all pads for this category
        Object.entries(catData.sounds).forEach(([id, sound]) => {
            const isActive = isLoopActive(id);
            const canLoop = sound.canLoop;

            let inactiveClasses = `bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20`;

            if (!isActive && isLight) {
                // Light Mode Outline Style: Transparent BG, Colored Border, Colored Text
                inactiveClasses = `bg-transparent hover:bg-[var(--accent)]/5`;
            }

            const pad = document.createElement('button');
            pad.className = `dj-pad group relative flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-150 active:scale-95
                ${isActive
                    ? `bg-gradient-to-br ${gradientFrom}/30 ${gradientTo}/20 ${borderColor} shadow-lg ${glowColor}`
                    : inactiveClasses}`;

            pad.dataset.soundId = id;
            pad.dataset.canLoop = canLoop;

            // Force inline colors for Light Mode Inactive
            if (!isActive && isLight) {
                // Approximate valid text color class usage or fallback
                // We use currentColor approach which is safest
                pad.style.borderColor = 'currentColor';
                pad.style.color = 'currentColor';
                pad.classList.add(headerColor); // headerColor is e.g. 'text-blue-400'
            }

            const loopIndicator = isActive ? `<div class="absolute top-1 right-1 w-2 h-2 rounded-full bg-gradient-to-r ${gradientFrom} ${gradientTo} animate-pulse"></div>` : '';
            const activeClass = isActive ? 'dj-pad-active' : '';

            pad.innerHTML = `
                ${loopIndicator}
                <span class="dj-pad-icon text-2xl mb-1">${sound.icon}</span>
                <span class="dj-pad-label text-[10px] font-bold uppercase tracking-wide ${activeClass}">${sound.label}</span>
                ${canLoop ? `<span class="dj-pad-loop text-[8px] mt-0.5">● LOOP</span>` : ''}
            `;

            pad.addEventListener('click', () => handlePadClick(id, canLoop, category));

            pad.addEventListener('touchstart', () => {
                pad.classList.add('scale-95');
            }, { passive: true });
            pad.addEventListener('touchend', () => {
                pad.classList.remove('scale-95');
            }, { passive: true });

            grid.appendChild(pad);
        });
    });

    console.log('[DJ Pads] Rendered all categories');
}

// NEW: Update Show All button state
updateShowAllButton = function () {
    const btn = document.getElementById('djShowAllCategoriesBtn');
    if (!btn) return;

    if (djShowAllCategories) {
        btn.className = 'px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide bg-[var(--accent)]/40 text-[var(--accent)] border border-[var(--accent)]/50 whitespace-nowrap hover:bg-[var(--accent)]/50 transition-all flex items-center gap-1 shrink-0';
        btn.title = 'Show Single Category';
    } else {
        // Inactive: lighter accent border/text
        btn.className = 'px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wide bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/30 whitespace-nowrap hover:bg-[var(--accent)]/30 transition-all flex items-center gap-1 shrink-0';
        btn.title = 'Show All Categories';
    }
}

// NEW: Update Stop All button state (Light Mode Aware)
function updateStopAllButton() {
    const stopAllBtn = document.getElementById('djStopAll');
    if (!stopAllBtn) return;

    // Check loop count
    const hasLoops = getActiveLoopCount() > 0;

    // Check for Light Mode
    const themeAttr = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme');
    const lightThemes = ['cloud', 'dawn', 'paper', 'ash', 'light'];
    const isLight = lightThemes.includes(themeAttr) || document.body.getAttribute('data-theme-type') === 'light';

    if (hasLoops) {
        stopAllBtn.classList.add('dj-playing'); // For animation/display logic

        if (isLight) {
            // Light Mode Active: Red Tint Style
            stopAllBtn.className = 'px-2 py-1 rounded text-[9px] font-bold bg-red-500/20 text-red-500 border border-red-500/50 shadow-sm dj-playing order-last ml-auto';
        } else {
            // Dark Mode Active: Red Glow
            stopAllBtn.className = 'px-2 py-1 rounded text-[9px] font-bold bg-red-500/20 text-red-400 border border-red-500/30 dj-playing order-last ml-auto';
        }
    } else {
        stopAllBtn.classList.remove('dj-playing');

        if (isLight) {
            // Light Mode Inactive: Hidden or Neutral
            // Usually Stop All is hidden when no loops?
            // CSS handles .dj-playing visibility? 
            // If JS controls class completely, we need to ensure opacity/visibility.
            // Usually defined in style.css: #djStopAll { opacity: 0; pointer-events: none; } .dj-playing { opacity: 1; }
            // Only reset class name to base state
            stopAllBtn.className = 'px-2 py-1 rounded text-[9px] font-bold bg-transparent text-[var(--text-muted)] border border-transparent order-last ml-auto opacity-0 pointer-events-none transition-opacity duration-300';
        } else {
            stopAllBtn.className = 'px-2 py-1 rounded text-[9px] font-bold bg-white/5 text-[var(--text-muted)] border border-white/10 opacity-0 pointer-events-none transition-opacity duration-300 order-last ml-auto';
        }
    }
}

// --- INFO MODAL SYSTEM (Rich Tooltips) ---
const INFO_CONTENT = {
    brain_waves: {
        title: "🧠 Brain Wave Frequencies",
        emoji: "🌊",
        content: `
            <div class="space-y-4">
                <p class="text-white/80 leading-relaxed font-sans">
                    Entrain your brain to specific states of consciousness using precise frequency differences.
                </p>
                <div class="space-y-2 font-sans">
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5">
                        <div class="flex justify-between font-bold text-[var(--accent)] mb-1">
                            <span>Delta (0.5-4Hz)</span>
                            <span>💤 Deep Sleep</span>
                        </div>
                        <div class="text-xs text-white/60">Restorative sleep, dreamless state, and healing.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5">
                        <div class="flex justify-between font-bold text-[var(--accent)] mb-1">
                            <span>Theta (4-8Hz)</span>
                            <span>🧘 Meditation</span>
                        </div>
                        <div class="text-xs text-white/60">Deep relaxation, vivid imagery, and creativity.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5">
                        <div class="flex justify-between font-bold text-[var(--accent)] mb-1">
                            <span>Alpha (8-14Hz)</span>
                            <span>😌 Relaxation</span>
                        </div>
                        <div class="text-xs text-white/60">Calm focus, stress reduction, and light meditation.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5">
                        <div class="flex justify-between font-bold text-[var(--accent)] mb-1">
                            <span>Mu (9-11Hz)</span>
                            <span>🧠 Body Sync</span>
                        </div>
                        <div class="text-xs text-white/60">Sensorimotor rhythm, physical calm with mental alertness.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5">
                        <div class="flex justify-between font-bold text-[var(--accent)] mb-1">
                            <span>Beta (14-30Hz)</span>
                            <span>🎯 Active Focus</span>
                        </div>
                        <div class="text-xs text-white/60">Problem solving, high-level cognition, and active concentration.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5">
                        <div class="flex justify-between font-bold text-[var(--accent)] mb-1">
                            <span>Gamma (30-100Hz)</span>
                            <span>⚡ Peak Performance</span>
                        </div>
                        <div class="text-xs text-white/60">Universal consciousness, memory recall, and hyper-awareness.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-amber-500/30">
                        <div class="flex justify-between font-bold text-amber-400 mb-1">
                            <span>Hyper-Gamma (40-100Hz)</span>
                            <span>🚀 Advanced</span>
                        </div>
                        <div class="text-xs text-white/60">High-intensity transcendental states. Use with caution.</div>
                    </div>
                </div>
            </div>
        `
    },
    healing: {
        title: "✨ Solfeggio Healing Frequencies",
        emoji: "🕊️",
        content: `
            <div class="space-y-4">
                <p class="text-white/80 leading-relaxed font-sans">
                    Ancient 6-tone scale frequencies believed to balance energy and promote healing.
                </p>
                <div class="bg-white/5 p-3 rounded-lg border border-white/5 space-y-2 font-sans">
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">174Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Pain Relief</span><span class="text-[10px] text-white/50">Natural anaesthetic, reduces pain</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">285Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Tissue Healing</span><span class="text-[10px] text-white/50">Restores tissues and organs</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">396Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Liberation</span><span class="text-[10px] text-white/50">Releases guilt and fear</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">417Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Change</span><span class="text-[10px] text-white/50">Undoing situations, facilitating change</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">432Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Nature</span><span class="text-[10px] text-white/50">Universal harmony, calming</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">528Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Miracles</span><span class="text-[10px] text-white/50">Transformation and DNA repair</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">639Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Connection</span><span class="text-[10px] text-white/50">Harmonizing relationships</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">741Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Intuition</span><span class="text-[10px] text-white/50">Awakening intuition, expression</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">852Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Spirit</span><span class="text-[10px] text-white/50">Returning to spiritual order</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-12 text-right">963Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Oneness</span><span class="text-[10px] text-white/50">Divine consciousness</span></div>
                    </div>
                </div>
            </div>
        `
    },
    organs: {
        title: "🧬 Organ & Body Resonance",
        emoji: "🫀",
        content: `
            <div class="space-y-4">
                <p class="text-white/80 leading-relaxed font-sans">
                    Bio-acoustic and harmonic frequencies tuned to the resonant signatures of human organs and physiological systems, based on acoustic cellular research.
                </p>
                <div class="bg-white/5 p-3 rounded-lg border border-white/5 space-y-2 font-sans max-h-[300px] overflow-y-auto custom-scrollbar">
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">528Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Teeth & Enamel</span><span class="text-[10px] text-white/50">Oral matrix remineralization & pulp vitality</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">315.8Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Brain & CNS</span><span class="text-[10px] text-white/50">Neuroplasticity, synaptic calm & cognitive focus</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">341.3Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Heart</span><span class="text-[10px] text-white/50">Cardiac coherence & vascular rhythm</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">220Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Lungs & Respiratory</span><span class="text-[10px] text-white/50">Bronchial cellular oxygenation & breath depth</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">317.8Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Liver</span><span class="text-[10px] text-white/50">Hepatic detox & metabolic filtration</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">319.9Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Kidneys</span><span class="text-[10px] text-white/50">Renal fluid balance & cellular hydration</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">110Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Stomach</span><span class="text-[10px] text-white/50">Gastric lining soothing & vagal digestive tone</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">281Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Intestines & Colon</span><span class="text-[10px] text-white/50">Gut-brain axis, peristalsis & microbiome harmony</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">117.3Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Pancreas</span><span class="text-[10px] text-white/50">Endocrine balance & digestive enzyme release</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">317.8Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Spleen & Lymph</span><span class="text-[10px] text-white/50">Lymphatic drainage & immune defense</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">164.3Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Gallbladder</span><span class="text-[10px] text-white/50">Biliary flow & lipid assimilation</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">352Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Bladder</span><span class="text-[10px] text-white/50">Pelvic floor relaxation & fluid regulation</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">295.8Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Thyroid</span><span class="text-[10px] text-white/50">Metabolic equilibrium & endocrine rhythm</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">492.8Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Adrenal Glands</span><span class="text-[10px] text-white/50">Cortisol regulation & adrenal fatigue recovery</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">418.3Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Bones & Skeleton</span><span class="text-[10px] text-white/50">Osteoblast density & structural strength</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">324Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Muscles & Fascia</span><span class="text-[10px] text-white/50">Myofascial tension relief & lactic recovery</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">321.9Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Blood Circulation</span><span class="text-[10px] text-white/50">Nitric oxide release & hemoglobin oxygenation</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">494Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Skin & Collagen</span><span class="text-[10px] text-white/50">Fibroblast regeneration & dermal elasticity</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">352Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Eyes & Vision</span><span class="text-[10px] text-white/50">Optic nerve soothing & retinal strain release</span></div>
                    </div>
                    <div class="flex items-center gap-3 text-sm">
                        <span class="font-mono font-bold text-[var(--accent)] w-14 text-right">136.1Hz</span>
                        <div class="flex flex-col"><span class="font-bold text-white/90">Spine & Vertebrae</span><span class="text-[10px] text-white/50">Cerebrospinal fluid circulation & postural alignment</span></div>
                    </div>
                </div>
            </div>
        `
    },
    ambience: {
        title: "🌌 Immersive Ambience",
        emoji: "🎧",
        content: `
            <div class="space-y-4">
                <p class="text-white/80 leading-relaxed font-sans">
                    Curated soundscapes to mask noise and deepen immersion.
                </p>
                <div class="grid grid-cols-2 gap-2 text-sm font-sans">
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">🌧️ Lofi Rain</div>
                        <div class="text-[10px] text-white/50">Chill beats with gentle rain.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">🌙 Night</div>
                        <div class="text-[10px] text-white/50">Crickets and peaceful silence.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">⚔️ Epic</div>
                        <div class="text-[10px] text-white/50">Dramatic cinematic focus.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">🌊 Ocean</div>
                        <div class="text-[10px] text-white/50">Rhythmic waves drift.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">⛈️ Storm</div>
                        <div class="text-[10px] text-white/50">Intense thunder for deep work.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">🔔 Temple</div>
                        <div class="text-[10px] text-white/50">Spiritual bowls and chants.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">🔥 Fireplace</div>
                        <div class="text-[10px] text-white/50">Warm crackling fire.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">🌲 Forest</div>
                        <div class="text-[10px] text-white/50">Birds and wind in trees.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">🌌 Cosmic</div>
                        <div class="text-[10px] text-white/50">Deep space drones.</div>
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg border border-white/5 flex flex-col gap-1">
                        <div class="font-bold text-[var(--accent)]">☀️ Morning</div>
                        <div class="text-[10px] text-white/50">Gentle sunrise vibes.</div>
                    </div>
                </div>
            </div>
        `,
    },
    atmosphere: {
        title: "Atmosphere",
        emoji: "🌫️",
        content: `
            <div class="space-y-4 text-white/80 font-sans">
                <p>
                    Immersive soundscapes designed to ground your practice. Layer these textures—rain, forest, fire, or cosmic drones—underneath binaural beats to mask distractions.
                </p>
                <div class="p-3 bg-white/5 rounded-lg border border-white/10">
                    <h4 class="font-bold text-[var(--accent)] mb-1">How to Use:</h4>
                    <ul class="list-disc list-inside text-sm space-y-1 text-white/70">
                        <li>Use the <strong>Master Slider</strong> to control overall ambience volume.</li>
                        <li>Mix multiple sounds (e.g., Rain + Fire) for a custom environment.</li>
                    </ul>
                </div>
            </div>
        `
    },
    djpads: {
        title: "DJ Studio",
        emoji: "🎧",
        content: `
            <div class="space-y-4 text-white/80 font-sans">
                <p>
                    A live performance interface for creating dynamic soundscapes. Use the pads to trigger one-shot effects, loops, and textures in real-time.
                </p>
                <div class="grid grid-cols-2 gap-3 text-sm">
                    <div class="bg-white/5 p-3 rounded-lg">
                        <span class="font-bold text-[var(--accent)] block mb-1">One-Shot Mode</span>
                        Plays the sound once. Good for hits and accents.
                    </div>
                    <div class="bg-white/5 p-3 rounded-lg">
                        <span class="font-bold text-[var(--accent)] block mb-1">Loop Mode</span>
                        Repeats the sound continuously. Good for rhythmic layers.
                    </div>
                </div>
            </div>
        `
    },
    stories: {
        title: "Sleep Stories",
        emoji: "📚",
        content: `
            <div class="space-y-4 text-white/80 font-sans">
                <p>
                    Narrated journeys designed to disengage your active mind and drift you into deep sleep. Each story is mixed with Delta waves for maximum relaxation.
                </p>
                <p class="text-sm border-l-2 border-purple-500 pl-3">
                    Select a story to begin. Use the volume slider to balance the voice against any background layers you've added.
                </p>
            </div>
        `
    },
    journeys: {
        title: "Journeys",
        emoji: "🚀",
        content: `
            <div class="space-y-4 text-white/80 font-sans">
                <p>
                    Frequency sweeps that gradually transition your state of mind.
                </p>
                <div class="space-y-2 font-sans text-sm">
                   <div class="bg-white/5 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
                        <div class="flex flex-col">
                            <span class="font-bold text-[var(--accent)]">🌅 Wake Up</span>
                            <span class="text-[10px] text-white/50">5 mins</span>
                        </div>
                        <span class="text-xs text-white/60">Theta → Beta (Energize)</span>
                   </div>
                   <div class="bg-white/5 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
                        <div class="flex flex-col">
                            <span class="font-bold text-[var(--accent)]">🌙 Wind Down</span>
                            <span class="text-[10px] text-white/50">10 mins</span>
                        </div>
                        <span class="text-xs text-white/60">Beta → Alpha (Relax)</span>
                   </div>
                   <div class="bg-white/5 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
                        <div class="flex flex-col">
                            <span class="font-bold text-[var(--accent)]">💤 Deep Sleep</span>
                            <span class="text-[10px] text-white/50">20 mins</span>
                        </div>
                        <span class="text-xs text-white/60">Alpha → Delta (Sleep)</span>
                   </div>
                   <div class="bg-white/5 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
                        <div class="flex flex-col">
                            <span class="font-bold text-[var(--accent)]">🎯 Focus Builder</span>
                            <span class="text-[10px] text-white/50">5 mins</span>
                        </div>
                        <span class="text-xs text-white/60">Alpha → Beta (Focus)</span>
                   </div>
                   <div class="bg-white/5 p-2.5 rounded-lg border border-white/5 flex justify-between items-center">
                        <div class="flex flex-col">
                            <span class="font-bold text-[var(--accent)]">🧘 Meditation</span>
                            <span class="text-[10px] text-white/50">10 mins</span>
                        </div>
                        <span class="text-xs text-white/60">Alpha → Theta (Deep Dive)</span>
                   </div>
                </div>
            </div>
        `
    },
    uploads: {
        title: "Upload Audio",
        emoji: "📤",
        content: `
            <div class="space-y-4 text-white/80 font-sans">
                <p>
                    Enhance your session by layering your own audio files. Perfect for guided meditations, audiobooks, or your favorite music playlist.
                </p>
                <div class="p-3 bg-white/5 rounded-lg border border-white/10 text-sm">
                    <span class="font-bold text-[var(--accent)]">Supported Formats:</span> MP3, WAV, OGG.<br>
                    Files are processed locally in your browser for privacy.
                </div>
            </div>
        `
    },
    classical: {
        title: "Music Library",
        emoji: "🎻",
        content: `
            <div class="space-y-4 text-white/80 font-sans">
                <p>
                    A curated collection of timeless masterpieces (Bach, Satie, Debussy) tuned to harmonize with our frequency generators.
                </p>
                <p class="text-sm">
                    These pieces are selected for their calming tempo and structure, ideal for study, focus, or relaxation.
                </p>
            </div>
        `
    }
};



window.showInfoModal = function (key) {
    const data = INFO_CONTENT[key];
    if (!data) return;

    // Check if modal already exists
    let modal = document.getElementById('infoModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'infoModal';
        modal.className = 'fixed inset-0 z-[9999] flex justify-center p-4 opacity-0 pointer-events-none transition-opacity duration-300';
        modal.innerHTML = `
            <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" onclick="closeInfoModal()"></div>
            <!-- UPDATED: balanced padding, max-h-full of safe area, max-w-md -->
            <div class="relative w-[95%] max-w-md my-auto mx-auto bg-[#0f172a] border border-white/10 rounded-2xl shadow-2xl transform scale-95 transition-all duration-300 flex flex-col overflow-hidden max-h-[85%] glass-card" id="infoModalContent">
                <!-- Header -->
                <div class="bg-white/5 border-b border-white/5 p-5 flex items-center justify-between shrink-0">
                    <div class="flex items-center gap-3">
                        <span class="text-xl" id="infoEmoji">✨</span>
                        <h3 class="text-lg font-bold text-white tracking-tight font-sans" id="infoTitle">Info</h3>
                    </div>
                    <button onclick="closeInfoModal()" class="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-all">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                <!-- Content -->
                <div class="p-6 overflow-y-auto custom-scrollbar" id="infoBody">
                    <!-- Dynamic Content -->
                </div>
                <!-- Footer -->
                <div class="p-5 border-t border-white/5 bg-black/20 shrink-0">
                    <button onclick="closeInfoModal()" class="w-full py-3 rounded-xl bg-[var(--accent)] text-[var(--bg-main)] font-bold text-base hover:opacity-90 transition-all shadow-lg">
                        Got it
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    } else {
        // ENFORCE UPDATED CLASSES IF MODAL ALREADY EXISTS
        // Use z-[9999] (high z-index) and pb-32 (bottom padding for footer)
        // ENFORCE UPDATED CLASSES IF MODAL ALREADY EXISTS
        // UPDATED: Removed pb-20 for balanced centering
        modal.className = 'fixed inset-0 z-[9999] flex justify-center p-4 opacity-0 pointer-events-none transition-opacity duration-300';

        // Ensure content container also has updated sizing
        const content = modal.querySelector('#infoModalContent');
        if (content) {
            // UPDATED: max-w-md and max-h-full (fits within safe area defined by adjustModalLayout)
            content.className = 'relative w-[95%] max-w-md my-auto mx-auto bg-[#0f172a] border border-white/10 rounded-2xl shadow-2xl transform scale-95 transition-all duration-300 flex flex-col overflow-hidden max-h-[85%] glass-card';
        }
    }

    // Populate Data
    document.getElementById('infoEmoji').textContent = data.emoji;
    document.getElementById('infoTitle').textContent = data.title;
    document.getElementById('infoBody').innerHTML = data.content;

    // Open Animation
    requestAnimationFrame(() => {
        // First Apply Layout Constraints to set size/pos
        adjustModalLayout(modal);

        // Then animate in
        modal.classList.remove('opacity-0', 'pointer-events-none');
        const content = modal.querySelector('#infoModalContent');
        content.classList.remove('scale-95');
        content.classList.add('scale-100');
    });
};

window.closeInfoModal = function () {
    const modal = document.getElementById('infoModal');
    modal.classList.add('opacity-0', 'pointer-events-none');
    // Reset layout styles to defaults to avoid glitches on next open if state changes
    setTimeout(() => {
        modal.style.top = '';
        modal.style.bottom = '';
        modal.style.left = '';
        modal.style.right = '';
    }, 300);
}


// --- LAYOUT AWARENESS HELPER ---
function getSafeArea() {
    const isMobile = window.innerWidth < 768;

    // Left Panel
    const leftPanel = document.getElementById('leftPanel');
    const leftActive = leftPanel && !leftPanel.classList.contains('-translate-x-full');
    const leftW = (!isMobile && leftActive) ? leftPanel.getBoundingClientRect().width : 0;

    // Right Panel
    const rightPanel = document.getElementById('rightPanel');
    const rightActive = rightPanel && !rightPanel.classList.contains('translate-x-full');
    const rightW = (!isMobile && rightActive) ? rightPanel.getBoundingClientRect().width : 0;

    // Header/Footer elements
    // Note: Header/Footer are fixed z-100. We want to avoid them.
    const header = document.querySelector('header');
    const footer = document.querySelector('footer');
    const topH = header ? header.offsetHeight : 0;
    const bottomH = footer ? footer.offsetHeight : 0;

    return { top: topH, right: rightW, bottom: bottomH, left: leftW };
}

function adjustModalLayout(modal) {
    if (!modal) return;
    // Profile Modal handles its own layout (bottom sheet)
    if (modal.id === 'profileModal') return;

    const safe = getSafeArea();

    // Apply safe area constraints correctly for vertical centering
    // We use top/bottom for general boundaries, but for large content, 
    // we must ensure the container height allows for flex centering.
    modal.style.top = `${safe.top}px`;

    // For large footers (e.g. 410px), we limit the safe bottom to a reasonable value 
    // for CENTERED modals to avoid pushing them too far up.
    const maxBottomCushion = 100;
    const effectiveBottom = Math.min(safe.bottom, maxBottomCushion);
    modal.style.bottom = `${effectiveBottom}px`;

    modal.style.left = `${safe.left}px`;
    modal.style.right = `${safe.right}px`;

    // Ensure we override tailwind 'inset-0' if necessary (inline styles usually win)
    // We also might want to reduce padding if the area is small, but flex center handles that.

    // Explicitly set position to absolute/fixed behavior relative to the window
    modal.style.position = 'fixed'; // Should already be fixed class, but ensure it.

    // If safe area is very small (e.g. mobile landscape), maybe force some mins?
    // For now, trust the flex centering.
}

// Global listener for window resize to adjust any open modals
window.addEventListener('resize', () => {
    // Info Modal
    const infoModal = document.getElementById('infoModal');
    if (infoModal && !infoModal.classList.contains('opacity-0')) {
        adjustModalLayout(infoModal);
    }

    // Theme/Profile Modals (contain class 'modal' and not hidden)
    document.querySelectorAll('.modal').forEach(m => {
        if (!m.classList.contains('hidden')) {
            adjustModalLayout(m);
        }
    });
});

// Hook into existing modal opens if possible, or exposing the adjuster
window.adjustActiveModal = adjustModalLayout;


// --- MATRIX SETTINGS CONTROL ---
// DELETED: Moved to unified definition above


function setupMatrixControls() {
    console.log('[Controls] setupMatrixControls (Main) CALLED');
    const closeBtn = document.getElementById('matrixCloseBtn');
    const resetBtn = document.getElementById('matrixResetBtn');

    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            state.matrixPanelOpen = false;
            const panel = document.getElementById('matrixSettingsPanel');
            if (panel) {
                panel.classList.add('hidden');
                panel.classList.remove('flex', 'items-center');
            }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const viz = getVisualizer();
            if (viz) {
                if (viz.setMatrixColor) viz.setMatrixColor('#00FF41');
                if (viz.setMatrixRainbow) viz.setMatrixRainbow(false);
                if (viz.setMatrixSpeed) viz.setMatrixSpeed(1.0);
                if (viz.setMatrixLength) viz.setMatrixLength(1.0);
                if (viz.setMatrixAngle) viz.setMatrixAngle(0);

                const colorPicker = document.getElementById('matrixColorPicker');
                if (colorPicker) colorPicker.value = '#00FF41';
                const rainbowToggle = document.getElementById('matrixRainbowToggle');
                if (rainbowToggle) rainbowToggle.checked = false;
                const speedSlider = document.getElementById('matrixSpeedSlider');
                if (speedSlider) { speedSlider.value = 1.0; document.getElementById('matrixSpeedVal').textContent = '1.0x'; }
                const lengthSlider = document.getElementById('matrixLengthSlider');
                if (lengthSlider) { lengthSlider.value = 1.0; document.getElementById('matrixLengthVal').textContent = '1.0x'; }
                const angleSlider = document.getElementById('matrixAngleSlider');
                if (angleSlider) { angleSlider.value = 0; document.getElementById('matrixAngleVal').textContent = '0°'; }
                const brightnessSlider = document.getElementById('matrixBrightnessSlider');
                if (brightnessSlider) { brightnessSlider.value = 1.0; document.getElementById('matrixBrightnessVal').textContent = '1.0'; }
            }
        });
    }

    const matrixColorPicker = document.getElementById('matrixColorPicker');
    if (matrixColorPicker) {
        matrixColorPicker.addEventListener('input', (e) => {
            const val = e.target.value;
            const viz = getVisualizer();
            if (viz && viz.setMatrixColor) {
                window._matrixPrevColor = matrixColorPicker.value;
                viz.setMatrixColor(val);
                const rainbowToggle = document.getElementById('matrixRainbowToggle');
                if (rainbowToggle && rainbowToggle.checked) {
                    rainbowToggle.checked = false;
                    if (viz.setMatrixRainbow) viz.setMatrixRainbow(false);
                }
            }
        });
    }

    // Random Color
    const matrixRandomColorBtn = document.getElementById('matrixRandomColorBtn');
    if (matrixRandomColorBtn) {
        matrixRandomColorBtn.addEventListener('click', () => {
            const randomHex = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
            const colorPicker = document.getElementById('matrixColorPicker');
            if (colorPicker) {
                window._matrixPrevColor = colorPicker.value;
                colorPicker.value = randomHex;
            }
            const viz = getVisualizer();
            if (viz && viz.setMatrixColor) viz.setMatrixColor(randomHex);
        });
    }

    // Previous Color (Back)
    const matrixPrevColorBtn = document.getElementById('matrixPrevColorBtn');
    if (matrixPrevColorBtn) {
        matrixPrevColorBtn.addEventListener('click', () => {
            if (window._matrixPrevColor) {
                const colorPicker = document.getElementById('matrixColorPicker');
                const prev = window._matrixPrevColor;
                if (colorPicker) {
                    window._matrixPrevColor = colorPicker.value;
                    colorPicker.value = prev;
                }
                const viz = getVisualizer();
                if (viz && viz.setMatrixColor) viz.setMatrixColor(prev);
            }
        });
    }

    // Vibration Toggle
    const matrixVibrationToggle = document.getElementById('matrixVibrationToggle');
    if (matrixVibrationToggle) {
        matrixVibrationToggle.addEventListener('click', () => {
            const viz = getVisualizer();
            if (viz && viz.setVibrationEnabled) {
                const newState = !viz.vibrationEnabled;
                viz.setVibrationEnabled(newState);
                matrixVibrationToggle.style.color = newState ? 'var(--accent)' : 'var(--text-muted)';
            }
        });
    }

    const rainbowToggle = document.getElementById('matrixRainbowToggle');
    if (rainbowToggle) {
        rainbowToggle.addEventListener('change', (e) => {
            const viz = getVisualizer();
            if (viz && viz.setMatrixRainbow) viz.setMatrixRainbow(e.target.checked);
        });
    }

    const sliders = [
        { id: 'matrixSpeed', method: 'setMatrixSpeed' },
        { id: 'matrixLength', method: 'setMatrixLength' },
        { id: 'matrixAngle', method: 'setMatrixAngle' },
        { id: 'matrixBrightness', method: 'setGlobalBrightness' }
    ];

    sliders.forEach(s => {
        const slider = document.getElementById(`${s.id}Slider`);
        const valDisp = document.getElementById(`${s.id}Val`);
        if (slider) {
            slider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                if (valDisp) {
                    if (s.id.includes('Angle')) valDisp.textContent = `${val}°`;
                    else if (s.id.includes('Brightness')) valDisp.textContent = val.toFixed(1);
                    else valDisp.textContent = `${val.toFixed(1)}x`;
                }
                const viz = getVisualizer();
                if (viz && viz[s.method]) viz[s.method](val);
            });
        }
    });

    const modeBtns = document.querySelectorAll('[data-matrix-mode]');
    const textInput = document.getElementById('matrixTextInput');

    if (textInput) {
        if (textInput.value.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(textInput.value.trim())) {
            textInput.value = '';
        }
        textInput.addEventListener('input', (e) => {
            if (e.target.value.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value.trim())) {
                e.target.value = '';
                return;
            }
            const viz = getVisualizer();
            if (viz && viz.setMatrixLogicMode) {
                // Find active mode from buttons
                let activeMode = 'random';
                modeBtns.forEach(b => {
                    if (b.classList.contains('bg-[var(--accent)]')) activeMode = b.dataset.matrixMode;
                });
                viz.setMatrixLogicMode(activeMode, e.target.value);
            }
        });
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const mode = btn.dataset.matrixMode;
            const viz = getVisualizer();
            if (viz && viz.setMatrixLogicMode) {
                const text = textInput ? textInput.value : '';
                viz.setMatrixLogicMode(mode, text);
                modeBtns.forEach(b => {
                    b.classList.remove('bg-[var(--accent)]', 'text-[var(--bg-main)]', 'font-bold');
                });
                btn.classList.add('bg-[var(--accent)]', 'text-[var(--bg-main)]', 'font-bold');
            }
        });
    });
}

// --- GHOST MODE (Idle UI Fade-out) ---

function setupIdleTimer() {
    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach(evt => {
        window.addEventListener(evt, resetIdleTimer, { passive: true });
    });
    resetIdleTimer();
}

function resetIdleTimer() {
    if (state.idleTimeout) clearTimeout(state.idleTimeout);
    showUI();
    if (state.uiLocked) return;
    state.idleTimeout = setTimeout(() => {
        hideUI();
    }, 8000);
}

function showUI() {
    const targets = document.querySelectorAll('.ui-fade-target, #leftPanel, #rightPanel, #topControlBar, #bottomControlBar, #visualDock');
    targets.forEach(el => {
        el.classList.remove('idle-hidden');
    });
    setVisualLogoOpacity(0.1);
}

function hideUI() {
    if (state.uiLocked) return;
    if (document.querySelector('.modal.active')) return;
    const targets = document.querySelectorAll('.ui-fade-target, #leftPanel, #rightPanel, #topControlBar, #bottomControlBar, #visualDock');
    targets.forEach(el => {
        el.classList.add('idle-hidden');
    });
    setVisualLogoOpacity(0.5);
}

function updateLockUI() {
    if (!els.lockIcon || !els.unlockIcon) return;
    if (state.uiLocked) {
        els.lockIcon.classList.remove('hidden');
        els.unlockIcon.classList.add('hidden');
        if (els.lockUIBtn) {
            els.lockUIBtn.title = "Unlock Menus (Enable auto-fade)";
            els.lockUIBtn.classList.add('toggle-active');
        }
        showUI();
    } else {
        els.lockIcon.classList.add('hidden');
        els.unlockIcon.classList.remove('hidden');
        if (els.lockUIBtn) {
            els.lockUIBtn.title = "Lock Menus (Keep visible)";
            els.lockUIBtn.classList.remove('toggle-active');
        }
        resetIdleTimer();
    }
}

function setupCyberControls() {
    console.log('[Controls] setupCyberControls CALLED');
    const panel = document.getElementById('cyberSettingsPanel');
    if (!panel) return;

    // Mode Buttons
    const modes = ['Random', 'Mindwave', 'Custom', 'Interstellar'];
    modes.forEach(m => {
        const btn = document.getElementById(`cyberMode${m}`);
        if (btn) {
            btn.addEventListener('click', () => {
                const viz = getVisualizer();
                const modeStr = btn.dataset.cyberMode;
                if (viz && viz.setCyberLogicMode) {
                    const text = document.getElementById('cyberTextInput')?.value || '';
                    viz.setCyberLogicMode(modeStr, text);
                    // Update UI state
                    modes.forEach(mx => {
                        const b = document.getElementById(`cyberMode${mx}`);
                        if (b) {
                            b.classList.remove('bg-[var(--accent)]', 'text-[var(--bg-main)]', 'font-bold');
                        }
                    });
                    btn.classList.add('bg-[var(--accent)]', 'text-[var(--bg-main)]', 'font-bold');
                }
            });
        }
    });

    // Custom Text
    const textInput = document.getElementById('cyberTextInput');
    if (textInput) {
        if (textInput.value.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(textInput.value.trim())) {
            textInput.value = '';
        }
        textInput.addEventListener('input', (e) => {
            if (e.target.value.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value.trim())) {
                e.target.value = '';
                return;
            }
            const viz = getVisualizer();
            if (viz && viz.setCyberLogicMode) {
                viz.setCyberLogicMode(viz.cyberLogicMode || 'custom', e.target.value);
            }
        });
    }

    // Color Picker
    const cyberColorPicker = document.getElementById('cyberColorPicker');
    if (cyberColorPicker) {
        cyberColorPicker.addEventListener('input', (e) => {
            const viz = getVisualizer();
            if (viz) {
                window._cyberPrevColor = cyberColorPicker.value;
                if (viz.setCyberColor) viz.setCyberColor(e.target.value);
                const rainbow = document.getElementById('cyberRainbowToggle') || document.getElementById('cyberRainbowToggleRight');
                if (rainbow) rainbow.checked = false;
            }
        });
    }

    // Random Color
    const cyberRandomColorBtn = document.getElementById('cyberRandomColorBtn');
    if (cyberRandomColorBtn) {
        cyberRandomColorBtn.addEventListener('click', () => {
            const randomHex = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
            const colorPicker = document.getElementById('cyberColorPicker');
            if (colorPicker) {
                window._cyberPrevColor = colorPicker.value;
                colorPicker.value = randomHex;
            }
            const viz = getVisualizer();
            if (viz && viz.setCyberColor) viz.setCyberColor(randomHex);
        });
    }

    // Previous Color (Back)
    const cyberPrevColorBtn = document.getElementById('cyberPrevColorBtn');
    if (cyberPrevColorBtn) {
        cyberPrevColorBtn.addEventListener('click', () => {
            if (window._cyberPrevColor) {
                const colorPicker = document.getElementById('cyberColorPicker');
                const prev = window._cyberPrevColor;
                if (colorPicker) {
                    window._cyberPrevColor = colorPicker.value;
                    colorPicker.value = prev;
                }
                const viz = getVisualizer();
                if (viz && viz.setCyberColor) viz.setCyberColor(prev);
            }
        });
    }

    // Vibration Toggle
    const cyberVibrationToggle = document.getElementById('cyberVibrationToggle');
    if (cyberVibrationToggle) {
        cyberVibrationToggle.addEventListener('click', () => {
            const viz = getVisualizer();
            if (viz && viz.setVibrationEnabled) {
                const newState = !viz.vibrationEnabled;
                viz.setVibrationEnabled(newState);
                cyberVibrationToggle.style.color = newState ? 'var(--accent)' : 'var(--text-muted)';
            }
        });
    }

    // Rainbow Toggle
    const rainbowToggle = document.getElementById('cyberRainbowToggle') || document.getElementById('cyberRainbowToggleRight');
    if (rainbowToggle) {
        rainbowToggle.addEventListener('change', (e) => {
            const viz = getVisualizer();
            if (viz && viz.setCyberRainbow) viz.setCyberRainbow(e.target.checked);
        });
    }

    // Sliders
    const sliders = [
        { id: 'cyberSpeed', method: 'setCyberSpeed' },
        { id: 'cyberLength', method: 'setCyberLength' },
        { id: 'cyberAngle', method: 'setCyberAngle' },
        { id: 'cyberBrightness', method: 'setGlobalBrightness' }
    ];

    sliders.forEach(s => {
        const slider = document.getElementById(`${s.id}Slider`);
        const valDisp = document.getElementById(`${s.id}Val`);
        if (slider) {
            slider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                if (valDisp) {
                    if (s.id.includes('Angle')) valDisp.textContent = `${val}°`;
                    else if (s.id.includes('Brightness')) valDisp.textContent = val.toFixed(1);
                    else valDisp.textContent = `${val.toFixed(1)}x`;
                }
                const viz = getVisualizer();
                if (viz && viz[s.method]) viz[s.method](val);
            });
        }
    });
}

// Ensure init calls them
setTimeout(() => {
    if (typeof setupMatrixControls === 'function') setupMatrixControls();
    if (typeof setupCyberControls === 'function') setupCyberControls();
    if (typeof setupMasterVisualControls === 'function') setupMasterVisualControls();
}, 2000);

window.addEventListener('resize', () => {
    if (typeof updateDockScaling === 'function') updateDockScaling();
    if (typeof resetIdleTimer === 'function') resetIdleTimer();
});

// --- PER-VISUAL COLOR PICKERS ---
export function initVisualColorPickers() {
    console.log('[Controls] Initializing 13 Per-Visual RGB Pickers');
    const colorInputs = document.querySelectorAll('input[data-visual-color]');
    
    colorInputs.forEach(input => {
        const mode = input.getAttribute('data-visual-color');
        
        // Load saved color or use default
        if (state.visualColors && state.visualColors[mode]) {
            input.value = state.visualColors[mode];
        }

        // Apply color instantly on change
        input.addEventListener('input', (e) => {
            const newColor = e.target.value;
            // Stop propagation so it doesn't trigger the button underneath
            e.stopPropagation(); 
            
            if (state.visualColors) {
                state.visualColors[mode] = newColor;
            }
            
            // If this is the active mode, apply it to the visualizer immediately
            const viz = getVisualizer();
            if (viz && viz.activeModes && viz.activeModes.has(mode)) {
                setVisualColor(newColor, mode);
            }
        });
        
        // Prevent click from bubbling up to the mode toggle button
        input.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    });
}

// --- MASTER VISUAL CONTROLS ---
export function setupMasterVisualControls() {
    console.log('[Controls] Initializing Master Visual Controls');
    
    const masterColorPicker = document.getElementById('masterColorPicker');
    const masterColorPreview = document.getElementById('masterColorPreview');
    const masterRandomBtn = document.getElementById('masterRandomBtn');
    const masterPrevColorBtn = document.getElementById('masterPrevColorBtn');
    const masterVibrationToggle = document.getElementById('masterVibrationToggle');
    
    // Master Color Picker
    if (masterColorPicker && masterColorPreview) {
        masterColorPicker.addEventListener('input', (e) => {
            const hex = e.target.value;
            masterColorPreview.style.backgroundColor = hex;
            
            if (state.masterVisualColor && state.masterVisualColor !== hex) {
                state.previousVisualColor = state.masterVisualColor;
            } else if (!state.masterVisualColor) {
                state.previousVisualColor = '#60a9ff';
            }

            state.masterVisualColor = hex;
            
            const viz = getVisualizer();
            if (viz && viz.setVisualColor) {
                viz.setVisualColor(hex);
            }
        });
    }

    // Master Random Color
    if (masterRandomBtn) {
        masterRandomBtn.addEventListener('click', () => {
            const randomHex = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
            
            if (masterColorPicker) masterColorPicker.value = randomHex;
            if (masterColorPreview) masterColorPreview.style.backgroundColor = randomHex;
            
            if (state.masterVisualColor) {
                state.previousVisualColor = state.masterVisualColor;
            } else if (!state.masterVisualColor) {
                state.previousVisualColor = '#60a9ff';
            }
            
            state.masterVisualColor = randomHex;

            const viz = getVisualizer();
            if (viz && viz.setVisualColor) {
                viz.setVisualColor(randomHex);
            }
        });
    }

    // Master Previous Color
    if (masterPrevColorBtn) {
        masterPrevColorBtn.addEventListener('click', () => {
            if (state.previousVisualColor) {
                const prev = state.previousVisualColor;
                
                state.previousVisualColor = state.masterVisualColor;
                state.masterVisualColor = prev;

                if (masterColorPicker) masterColorPicker.value = prev;
                if (masterColorPreview) masterColorPreview.style.backgroundColor = prev;

                const viz = getVisualizer();
                if (viz && viz.setVisualColor) {
                    viz.setVisualColor(prev);
                }
            }
        });
    }

    // Master Vibration Toggle
    if (masterVibrationToggle) {
        // Helper function for UI states (Quad Edition)
        const updateVibeUI = (isOn) => {
            const svg = masterVibrationToggle.querySelector('svg');
            
            if (isOn) {
                masterVibrationToggle.classList.add('border-[var(--accent)]/50', 'bg-[var(--accent)]/10', 'text-[var(--accent)]', 'shadow-[0_0_10px_rgba(45,212,191,0.2)]');
                masterVibrationToggle.classList.remove('border-white/5', 'text-white/40');
                if (svg) svg.classList.add('text-[var(--accent)]');
            } else {
                masterVibrationToggle.classList.remove('border-[var(--accent)]/50', 'bg-[var(--accent)]/10', 'text-[var(--accent)]', 'shadow-[0_0_10px_rgba(45,212,191,0.2)]');
                masterVibrationToggle.classList.add('border-white/5', 'text-white/40');
                if (svg) svg.classList.remove('text-[var(--accent)]');
            }
        };

        // Set initial UI state
        updateVibeUI(state.visualVibration || false);

        masterVibrationToggle.addEventListener('click', () => {
            state.visualVibration = !state.visualVibration;
            updateVibeUI(state.visualVibration);

            const viz = getVisualizer();
            if (viz && viz.setVibrationEnabled) {
                viz.setVibrationEnabled(state.visualVibration);
            }
        });
    }
}



// ==========================================
// UNIFIED FAVORITES SYSTEM
// Supports: Cymatics, Visuals, Beats, Audio, and Scenes (Combos)
// ==========================================
const DEFAULT_FAVORITES = [
    {
        id: 'starter-1',
        type: 'combo',
        title: 'Sacred Sri Yantra Flow',
        subtitle: 'Class 22 Var 8 • 10.0 Hz Alpha • Mountain River',
        badge: 'SCENE',
        icon: '🌟',
        payload: {
            baseFreq: 200,
            beatFreq: 10.0,
            vol: 0.5,
            audioMode: 'binaural',
            activeVisuals: ['cymatics'],
            cymaticClass: 22,
            cymaticVariation: 8,
            activeSoundscapes: { river: { vol: 0.25, tone: 0.5, speed: 0.5 } }
        },
        createdAt: 1710000000000
    },
    {
        id: 'starter-2',
        type: 'cymatics',
        title: 'Quantum Double Slit',
        subtitle: 'Class 25 Var 0 • Probabilistic Wave Pattern',
        badge: 'CYMATICS',
        icon: '🌊',
        payload: {
            classId: 25,
            variationId: 0,
            color1: '#60a9ff',
            color2: '#d946ef'
        },
        createdAt: 1710000001000
    },
    {
        id: 'starter-3',
        type: 'beat',
        title: '528 Hz DNA Miracle & Repair',
        subtitle: 'Solfeggio Resonance • Transformation & Healing',
        badge: 'BEAT',
        icon: '🧠',
        payload: {
            presetKey: 'heal-528',
            baseFreq: 528,
            beatFreq: 8.0,
            audioMode: 'binaural'
        },
        createdAt: 1710000002000
    },
    {
        id: 'starter-4',
        type: 'visual',
        title: 'Cyber Net 3D Matrix',
        subtitle: 'Reactive Neon Grid • Cyber Wireframe Space',
        badge: 'VISUAL',
        icon: '🎨',
        payload: {
            mode: 'cyber',
            color: '#00FF41'
        },
        createdAt: 1710000003000
    },
    {
        id: 'starter-5',
        type: 'combo',
        title: 'Cosmic Meditation & Deep Rain',
        subtitle: 'Galaxy Stars • 7.83 Hz Schumann • Heavy Rain',
        badge: 'SCENE',
        icon: '🌌',
        payload: {
            baseFreq: 136.1,
            beatFreq: 7.83,
            vol: 0.5,
            audioMode: 'binaural',
            activeVisuals: ['galaxy'],
            cymaticClass: 3,
            cymaticVariation: 1,
            activeSoundscapes: { rain: { vol: 0.35, tone: 0.5, speed: 0.5 }, bells: { vol: 0.15, tone: 0.5, speed: 0.5 } }
        },
        createdAt: 1710000004000
    }
];

let currentFavoritesFilter = 'all';

function getFavorites() {
    try {
        let favs = JSON.parse(localStorage.getItem('mindwave_favorites_v2') || 'null');
        if (!favs || !Array.isArray(favs) || favs.length === 0) {
            // Check legacy custom mixes
            const legacyMixes = JSON.parse(localStorage.getItem('mindwave_custom_mixes') || '[]');
            if (legacyMixes.length > 0) {
                favs = legacyMixes.map(m => ({
                    id: m.id || ('fav-' + Date.now()),
                    type: 'combo',
                    title: m.name || 'Custom Scene',
                    subtitle: `${m.baseFreq || 200}Hz Base • Beat: ${m.beatFreq || 10}Hz`,
                    badge: 'SCENE',
                    icon: '🌟',
                    payload: {
                        baseFreq: m.baseFreq,
                        beatFreq: m.beatFreq,
                        vol: m.vol,
                        audioMode: m.audioMode || 'binaural',
                        activeVisuals: m.activeVisuals || [],
                        cymaticClass: m.cymaticClass || 0,
                        cymaticVariation: m.cymaticVariation || 0,
                        activeSoundscapes: m.activeSoundscapes || {}
                    },
                    createdAt: Date.now()
                }));
            } else {
                favs = [...DEFAULT_FAVORITES];
            }
            localStorage.setItem('mindwave_favorites_v2', JSON.stringify(favs));
        }
        return favs;
    } catch (e) {
        return [...DEFAULT_FAVORITES];
    }
}

function saveCurrentScenePrompt() {
    const favs = getFavorites();
    const viz = window.getVisualizer && window.getVisualizer();
    const activeModes = Array.from(viz && viz.activeModes || []);
    const primaryVisual = activeModes[0] || 'Visual';
    const beatSlider = (typeof els !== 'undefined' && els.beatSlider) || document.getElementById('beatSlider');
    const baseSlider = (typeof els !== 'undefined' && els.baseSlider) || document.getElementById('baseSlider');
    const volSlider = (typeof els !== 'undefined' && els.volSlider) || document.getElementById('volSlider');

    const beatVal = beatSlider ? parseFloat(beatSlider.value) : (window.state?.beatFrequency || 10);
    
    const defaultName = prompt("Enter a name for this Favorite Scene / Combination:", `${primaryVisual.toUpperCase()} + ${beatVal}Hz Scene`);
    if (!defaultName) return;

    const baseVal = baseSlider ? parseFloat(baseSlider.value) : (window.state?.baseFrequency || 200);
    const volVal = volSlider ? parseFloat(volSlider.value) : (window.state?.volume || 0.5);
    const cClass = viz && viz.currentCymaticClass !== undefined ? viz.currentCymaticClass : 22;
    const cVar = viz && viz.currentCymaticVariation !== undefined ? viz.currentCymaticVariation : 0;
    
    const newFav = {
        id: 'fav-' + Date.now(),
        type: 'scene',
        title: defaultName,
        subtitle: `${baseVal}Hz Base • ${beatVal}Hz Beat • ${activeModes.join(', ') || 'Cymatics'}`,
        badge: 'SCENE',
        icon: '⭐',
        payload: {
            baseFreq: baseVal,
            beatFreq: beatVal,
            vol: volVal,
            audioMode: window.state?.audioMode || 'binaural',
            activeVisuals: activeModes,
            cymaticClass: cClass,
            cymaticVariation: cVar,
            activeSoundscapes: { ...(window.state?.soundscapeSettings || {}) }
        },
        createdAt: Date.now()
    };

    favs.unshift(newFav);
    localStorage.setItem('mindwave_favorites_v2', JSON.stringify(favs));
    renderFavorites(currentFavoritesFilter);
    if (window.showToast) window.showToast('Scene Saved to Favorites!', 'success');
}

function toggleQuickFavorite(type, id, metadata = {}) {
    let favs = getFavorites();
    const existingIndex = favs.findIndex(f => {
        if (f.type !== type || !f.payload) return false;
        if (type === 'cymatics') {
            return f.payload.classId === metadata.classId && f.payload.variationId === metadata.variationId;
        }
        if (type === 'visual') return f.payload.mode === (metadata.mode || id);
        if (type === 'beat') return f.payload.presetKey === (metadata.presetKey || id);
        if (type === 'audio') return f.payload.soundscapeId === (metadata.soundscapeId || id);
        return f.payload.id === id;
    });

    if (existingIndex >= 0) {
        favs.splice(existingIndex, 1);
        localStorage.setItem('mindwave_favorites_v2', JSON.stringify(favs));
        renderFavorites(currentFavoritesFilter);
        if (window.showToast) window.showToast(`Removed from Favorites: ${metadata.title || id}`, 'info');
        return false;
    } else {
        const newFav = {
            id: 'fav-' + Date.now(),
            type: type,
            title: metadata.title || id,
            subtitle: metadata.subtitle || '',
            badge: type.toUpperCase(),
            icon: metadata.icon || '⭐',
            payload: { ...metadata },
            createdAt: Date.now()
        };
        favs.unshift(newFav);
        localStorage.setItem('mindwave_favorites_v2', JSON.stringify(favs));
        renderFavorites(currentFavoritesFilter);
        if (window.showToast) window.showToast(`Added to Favorites: ${metadata.title || id}`, 'success');
        return true;
    }
}

function deleteFavorite(id) {
    if (!confirm("Are you sure you want to remove this favorite?")) return;
    let favs = getFavorites();
    favs = favs.filter(f => f.id !== id);
    localStorage.setItem('mindwave_favorites_v2', JSON.stringify(favs));
    renderFavorites(currentFavoritesFilter);
    if (window.showToast) window.showToast('Favorite removed', 'info');
}

function ensureAudioIsPlaying() {
    if (!state.isPlaying && typeof handlePlayClick === 'function') {
        handlePlayClick();
    }
}

function playFavorite(id) {
    const favs = getFavorites();
    const fav = favs.find(f => f.id === id);
    if (!fav) return;

    window._activeFavoriteId = id;

    if (fav.type === 'combo' || fav.type === 'scene') {
        const p = fav.payload;
        // 1. Audio values
        if (window.loadSettings) {
            window.loadSettings({
                settings: {
                    base: p.baseFreq,
                    beat: p.beatFreq,
                    beatsVol: p.vol !== undefined ? p.vol : 0.5,
                    audioMode: p.audioMode || 'binaural',
                    soundscapes: p.activeSoundscapes || {}
                }
            });
        }
        // 2. Visuals
        const viz = window.getVisualizer && window.getVisualizer();
        if (viz) {
            // clear current visuals
            Array.from(viz.activeModes || []).forEach(m => {
                if (viz.toggleMode) viz.toggleMode(m);
            });
            // enable saved visuals
            if (p.activeVisuals && p.activeVisuals.length > 0) {
                p.activeVisuals.forEach(mode => {
                    if (window.setVisualMode) window.setVisualMode(mode, null, true);
                });
            }
            if (p.activeVisuals && p.activeVisuals.includes('cymatics')) {
                viz.currentCymaticClass = p.cymaticClass !== undefined ? p.cymaticClass : 22;
                viz.currentCymaticVariation = p.cymaticVariation !== undefined ? p.cymaticVariation : 0;
                if (viz.updateCymaticsUniforms) viz.updateCymaticsUniforms();
            }
        }
        // 3. Ensure audio is playing
        ensureAudioIsPlaying();
        if (window.showToast) window.showToast(`Scene Activated: ${fav.title}`, 'success');

    } else if (fav.type === 'cymatics') {
        const p = fav.payload;
        if (window.setCymaticPattern) {
            window.setCymaticPattern(p.classId, p.variationId);
        }
        const viz = window.getVisualizer && window.getVisualizer();
        if (viz) {
            if (window.setVisualMode) window.setVisualMode('cymatics', null, true);
            viz.currentCymaticClass = p.classId;
            viz.currentCymaticVariation = p.variationId;
            if (viz.updateCymaticsUniforms) viz.updateCymaticsUniforms();
        }
        if (window.showToast) window.showToast(`Cymatics Plate: ${fav.title}`, 'info');

    } else if (fav.type === 'visual') {
        const p = fav.payload;
        if (p.color) {
            const viz = window.getVisualizer && window.getVisualizer();
            if (viz && viz.setColor) viz.setColor(p.color);
            if (els.colorPreview) els.colorPreview.style.backgroundColor = p.color;
            if (els.visualColorPicker) els.visualColorPicker.value = p.color;
        }
        if (p.mode && window.setVisualMode) {
            window.setVisualMode(p.mode, null, true);
        }
        if (window.showToast) window.showToast(`Visual: ${fav.title}`, 'info');

    } else if (fav.type === 'beat') {
        const p = fav.payload;
        if (p.presetKey && window.applyPreset) {
            window.applyPreset(p.presetKey, null, true, true);
        } else {
            if (els.baseSlider && p.baseFreq) {
                els.baseSlider.value = p.baseFreq;
                els.baseSlider.dispatchEvent(new Event('input'));
            }
            if (els.beatSlider && p.beatFreq) {
                els.beatSlider.value = p.beatFreq;
                els.beatSlider.dispatchEvent(new Event('input'));
            }
            if (els.volSlider && p.vol !== undefined) {
                els.volSlider.value = p.vol;
                els.volSlider.dispatchEvent(new Event('input'));
            }
            ensureAudioIsPlaying();
        }
        if (window.showToast) window.showToast(`Beat Entrainment: ${fav.title}`, 'info');

    } else if (fav.type === 'audio') {
        const p = fav.payload;
        if (p.soundscapeId) {
            const vol = p.vol !== undefined ? p.vol : 0.4;
            if (state.soundscapeSettings[p.soundscapeId]) {
                state.soundscapeSettings[p.soundscapeId].vol = vol;
            }
            if (typeof updateSoundscape === 'function') {
                updateSoundscape(p.soundscapeId, 'vol', vol);
            }
            const soundscapeContainer = document.getElementById('soundscapeContainer');
            if (soundscapeContainer) {
                const input = soundscapeContainer.querySelector(`input[data-id="${p.soundscapeId}"][data-type="vol"]`);
                if (input) {
                    input.value = vol;
                    const valSpan = input.closest('div')?.querySelector('[data-val="vol"]');
                    if (valSpan) valSpan.textContent = Math.round(vol * 200) + '%';
                }
            }
            ensureAudioIsPlaying();
        } else if (p.soundscapes) {
            Object.entries(p.soundscapes).forEach(([sid, sset]) => {
                const vol = typeof sset === 'number' ? sset : (sset.vol || 0);
                if (state.soundscapeSettings[sid]) state.soundscapeSettings[sid].vol = vol;
                if (typeof updateSoundscape === 'function') updateSoundscape(sid, 'vol', vol);
            });
            ensureAudioIsPlaying();
        }
        if (window.showToast) window.showToast(`Atmosphere: ${fav.title}`, 'info');
    }

    renderFavorites(currentFavoritesFilter);
}

function filterFavorites(cat) {
    currentFavoritesFilter = cat;
    renderFavorites(cat);
}

function renderFavorites(filter = 'all') {
    currentFavoritesFilter = filter;
    const container = document.getElementById('favoritesListContainer');
    const legacyContainer = document.getElementById('customMixesContainer');
    const countEl = document.getElementById('favoritesCountBadge') || document.getElementById('customMixCount');

    // Update filter pill UI active state
    const filterPills = document.querySelectorAll('.fav-filter-pill');
    filterPills.forEach(pill => {
        if (pill.dataset.filter === filter) {
            pill.classList.remove('bg-white/5', 'text-[var(--text-muted)]', 'border-white/10');
            pill.classList.add('bg-[var(--accent)]/20', 'text-[var(--accent)]', 'border-[var(--accent)]/50', 'active');
        } else {
            pill.classList.remove('bg-[var(--accent)]/20', 'text-[var(--accent)]', 'border-[var(--accent)]/50', 'active');
            pill.classList.add('bg-white/5', 'text-[var(--text-muted)]', 'border-white/10');
        }
    });

    const favs = getFavorites();
    if (countEl) countEl.innerText = `${favs.length}`;

    // Populate legacy container if present in Settings
    if (legacyContainer) {
        legacyContainer.innerHTML = '';
        favs.filter(f => f.type === 'combo').forEach(mix => {
            const btn = document.createElement('div');
            btn.className = "flex items-center justify-between w-full p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all";
            btn.innerHTML = `
                <div class="flex-1 cursor-pointer flex flex-col" onclick="window.playFavorite('${mix.id}')">
                    <span class="text-xs font-bold text-white mb-0.5">${mix.title}</span>
                    <span class="text-[9px] text-[var(--text-muted)]">${mix.subtitle}</span>
                </div>
                <button onclick="window.deleteFavorite('${mix.id}')" class="p-2 ml-2 hover:bg-red-500/20 rounded-md text-white/50 hover:text-red-400 transition-colors" title="Delete Mix">
                    <svg fill="none" height="14" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" width="14">
                        <line x1="18" x2="6" y1="6" y2="18"></line>
                        <line x1="6" x2="18" y1="6" y2="18"></line>
                    </svg>
                </button>
            `;
            legacyContainer.appendChild(btn);
        });
    }

    if (!container) return;

    const filtered = favs.filter(f => {
        if (filter === 'all') return true;
        if (filter === 'scenes' || filter === 'combos') return f.type === 'combo';
        if (filter === 'cymatics') return f.type === 'cymatics';
        if (filter === 'visuals') return f.type === 'visual';
        if (filter === 'beats') return f.type === 'beat';
        if (filter === 'audio') return f.type === 'audio';
        return true;
    });

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="p-6 text-center border border-dashed border-white/10 rounded-2xl bg-white/5 flex flex-col items-center justify-center gap-2">
                <span class="text-2xl opacity-60">⭐</span>
                <span class="text-xs font-bold text-white/80">No Favorites in this Category</span>
                <span class="text-[10px] text-[var(--text-muted)] max-w-[200px]">Save your favorite cymatics, beats, visuals, or click the button above to snapshot your active scene.</span>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    filtered.forEach(fav => {
        const isActive = window._activeFavoriteId === fav.id;
        const card = document.createElement('div');
        card.className = `favorite-card p-2.5 rounded-xl border transition-all duration-300 flex items-center justify-between gap-2.5 group ${
            isActive 
                ? 'bg-[var(--accent)]/15 border-[var(--accent)] shadow-[0_0_15px_rgba(45,212,191,0.2)]' 
                : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
        }`;

        let badgeColor = 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
        if (fav.type === 'cymatics') badgeColor = 'bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30';
        else if (fav.type === 'visual') badgeColor = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
        else if (fav.type === 'beat') badgeColor = 'bg-amber-500/20 text-amber-400 border-amber-500/30';
        else if (fav.type === 'audio') badgeColor = 'bg-purple-500/20 text-purple-400 border-purple-500/30';

        card.innerHTML = `
            <div class="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer" onclick="window.playFavorite('${fav.id}')">
                <div class="w-8 h-8 rounded-lg bg-black/40 border border-white/10 flex items-center justify-center text-base shrink-0 group-hover:scale-105 transition-transform">
                    ${fav.icon || '⭐'}
                </div>
                <div class="flex flex-col min-w-0 flex-1">
                    <span class="text-xs font-bold text-white truncate group-hover:text-[var(--accent)] transition-colors mb-1">${fav.title}</span>
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="text-[8px] font-mono px-1.5 py-0.5 rounded border ${badgeColor} uppercase tracking-wider shrink-0">${fav.badge || fav.type}</span>
                        <span class="text-[9px] text-[var(--text-muted)] truncate">${fav.subtitle || ''}</span>
                    </div>
                </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
                <button onclick="window.playFavorite('${fav.id}')" class="p-1.5 rounded-lg bg-white/5 hover:bg-[var(--accent)] hover:text-black text-[var(--accent)] border border-white/10 transition-all" title="Play Favorite">
                    <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                </button>
                <button onclick="window.deleteFavorite('${fav.id}')" class="p-1.5 rounded-lg hover:bg-red-500/20 text-white/40 hover:text-red-400 transition-colors" title="Delete Favorite">
                    <svg fill="none" height="12" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" width="12">
                        <line x1="18" x2="6" y1="6" y2="18"></line>
                        <line x1="6" x2="18" y1="6" y2="18"></line>
                    </svg>
                </button>
            </div>
        `;
        container.appendChild(card);
    });
}

// Window exports & backwards compatibility
window.saveCurrentScenePrompt = saveCurrentScenePrompt;
window.saveCustomMixPrompt = saveCurrentScenePrompt;
window.toggleQuickFavorite = toggleQuickFavorite;
window.playFavorite = playFavorite;
window.loadCustomMix = playFavorite;
window.deleteFavorite = deleteFavorite;
window.deleteCustomMix = deleteFavorite;
window.renderFavorites = renderFavorites;
window.renderCustomMixes = renderFavorites;
window.filterFavorites = filterFavorites;
window.getFavorites = getFavorites;
window.favoriteCurrentCymatics = function(classId) {
    const viz = window.getVisualizer && window.getVisualizer();
    const cId = classId !== undefined ? classId : (viz?.currentCymaticClass ?? 22);
    const varId = viz?.currentCymaticVariation ?? 0;
    const names = {
        0: 'Fractal Heart', 1: 'Fluid Resonance', 2: 'Particle Swarm',
        3: 'Quantum Topology', 4: 'Harmonic Petals', 5: 'Vortex Lattice'
    };
    const title = names[varId] ? `Plate ${varId}: ${names[varId]}` : `Cymatics Class ${cId} Var ${varId}`;
    toggleQuickFavorite('cymatics', `cymatic_${cId}_${varId}`, {
        classId: cId,
        variationId: varId,
        title: title,
        subtitle: `Class ${cId} Harmonic Plate`,
        icon: '🌊'
    });
};

window.favoriteActiveBeat = function() {
    const bSlider = (typeof els !== 'undefined' && els.beatSlider) || document.getElementById('beatSlider');
    const carrierSlider = (typeof els !== 'undefined' && els.baseSlider) || document.getElementById('baseSlider');
    const vSlider = (typeof els !== 'undefined' && els.volSlider) || document.getElementById('volSlider');
    const base = carrierSlider ? parseFloat(carrierSlider.value) : 200;
    const beat = bSlider ? parseFloat(bSlider.value) : 10;
    const vol = vSlider ? parseFloat(vSlider.value) : 0.5;
    const audioMode = (typeof state !== 'undefined' && state.audioMode) || 'binaural';
    const beatTxt = document.getElementById('beatValue')?.textContent || `${beat.toFixed(1)}Hz`;
    const baseTxt = document.getElementById('baseValue')?.textContent || `${base.toFixed(1)}Hz`;
    toggleQuickFavorite('beat', `beat_${beat}_${base}`, {
        baseFreq: base,
        beatFreq: beat,
        vol: vol,
        audioMode: audioMode,
        title: `${beatTxt} Entrainment (${audioMode.toUpperCase()})`,
        subtitle: `${baseTxt} Carrier Pitch`,
        icon: '🧠'
    });
};

window.favoriteVisualMode = function(mode) {
    if (!mode) return;
    const title = (mode.charAt(0).toUpperCase() + mode.slice(1)) + ' Visual';
    toggleQuickFavorite('visual', `visual_${mode}`, {
        mode: mode,
        title: title,
        subtitle: `${mode.toUpperCase()} Canvas Effect`,
        icon: '🎨'
    });
};

window.saveActiveColorFavorite = async function(color) {
    const viz = window.getVisualizer && window.getVisualizer();
    const activeColor = color || (document.getElementById('visualColorPicker')?.value) || '#60a9ff';
    const activeModes = Array.from((viz && viz.activeModes) || ['cyber']);
    const primaryMode = activeModes[0] || 'cyber';
    const uid = (typeof state !== 'undefined' && (state.currentUser?.id || state.currentUser?.uid)) || localStorage.getItem('guest_user_id');

    // 1. Persist to Supabase and localStorage (No Firebase)
    try {
        await saveFavoriteColor(activeColor, uid);
    } catch (e) {
        console.warn('[Supabase] Non-fatal save error:', e);
    }

    // 2. Add to Favorites System so it appears in the ⭐ Favs tab under Visuals & All
    const colorKey = activeColor.replace('#', '').toLowerCase();
    toggleQuickFavorite('visual', `color_${colorKey}`, {
        color: activeColor,
        mode: primaryMode,
        title: `Resonance: ${activeColor.toUpperCase()}`,
        subtitle: `${primaryMode.toUpperCase()} • Chromatic Hue`,
        icon: '🎨',
        badge: 'COLOR'
    });

    // 3. Clean user feedback toast
    if (window.showToast) {
        window.showToast(`Color ${activeColor.toUpperCase()} saved to favorites (Supabase synced)`, 'success');
    }
};

window.saveFavoriteColor = typeof saveFavoriteColor !== 'undefined' ? saveFavoriteColor : (async () => {});
window.getFavoriteColors = typeof getLocalFavoriteColors !== 'undefined' ? getLocalFavoriteColors : (() => []);

// call renderFavorites on load
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(renderFavorites, 1000);
});

// ==========================================
// DAILY USAGE TRACKER
// ==========================================
const USAGE_LIMITS = {
    'free': 15 * 60, // 15 mins in seconds
    'meditation': 60 * 60, // 1 hour in seconds
    'zen': 2 * 60 * 60, // 2 hours
    'nirvana': Infinity,
    'lifetime': Infinity
};

function initUsageTracker() {
    DailyLimitService.init();
}

document.addEventListener('DOMContentLoaded', () => {
    initUsageTracker();
});

    // --- 3D Camera Controls ---
    const cameraPitchSlider = document.getElementById('cameraPitchSlider');
    const cameraYawSlider = document.getElementById('cameraYawSlider');
    const cameraRollSlider = document.getElementById('cameraRollSlider');
    const cameraPitchValue = document.getElementById('cameraPitchValue');
    const cameraYawValue = document.getElementById('cameraYawValue');
    const cameraRollValue = document.getElementById('cameraRollValue');

    function updateCameraFromSliders() {
        if (!window.viz3D) return;
        const p = parseFloat(cameraPitchSlider.value) || 0;
        const y = parseFloat(cameraYawSlider.value) || 0;
        const r = parseFloat(cameraRollSlider.value) || 0;
        window.viz3D.setCameraRotation(p, y, r);
        if (cameraPitchValue) cameraPitchValue.innerHTML = `${p}&deg;`;
        if (cameraYawValue) cameraYawValue.innerHTML = `${y}&deg;`;
        if (cameraRollValue) cameraRollValue.innerHTML = `${r}&deg;`;
    }

    if (cameraPitchSlider) cameraPitchSlider.addEventListener('input', updateCameraFromSliders);
    if (cameraYawSlider) cameraYawSlider.addEventListener('input', updateCameraFromSliders);
    if (cameraRollSlider) cameraRollSlider.addEventListener('input', updateCameraFromSliders);

    window.resetCameraControls = function() {
        if (cameraPitchSlider) { cameraPitchSlider.value = 0; cameraPitchValue.innerHTML = '0&deg;'; }
        if (cameraYawSlider) { cameraYawSlider.value = 0; cameraYawValue.innerHTML = '0&deg;'; }
        if (cameraRollSlider) { cameraRollSlider.value = 0; cameraRollValue.innerHTML = '0&deg;'; }
        if (window.viz3D) window.viz3D.setCameraRotation(0, 0, 0);
    };

    // --- Deep Parameter Overrides ---
    const audioSensitivitySlider = document.getElementById('audioSensitivitySlider');
    const audioSensitivityValue = document.getElementById('audioSensitivityValue');
    const geoComplexitySlider = document.getElementById('geoComplexitySlider');
    const geoComplexityValue = document.getElementById('geoComplexityValue');

    if (audioSensitivitySlider) {
        audioSensitivitySlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (audioSensitivityValue) audioSensitivityValue.innerHTML = `${val.toFixed(1)}x`;
            if (window.viz3D) window.viz3D.setAudioSensitivity(val);
        });
    }

    if (geoComplexitySlider) {
        geoComplexitySlider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (geoComplexityValue) geoComplexityValue.innerHTML = `${val.toFixed(1)}x`;
            if (window.viz3D) window.viz3D.setGeoComplexity(val);
        });
    }
