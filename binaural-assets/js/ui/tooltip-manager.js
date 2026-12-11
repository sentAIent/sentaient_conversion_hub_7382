/**
 * Global Rich Hover Tooltip Manager for MindWave
 * Displays a crisp Title + Description card on hover/focus for every button across the app,
 * suppressing overlapping native browser tooltips while hovered.
 */

export const TOOLTIP_ID = 'mwRichTooltip';

export const BUTTON_TOOLTIPS = {
    // Hub & Top Menu Bar
    hubBackLink: {
        title: 'Return to sentAIent Hub',
        description: 'Exit MindWave studio and navigate back to the sentAIent ecosystem hub.'
    },
    aiCoachBtn: {
        title: 'Maya 3D AI Avatar',
        description: 'Open Maya, your live conversational 3D avatar guide, to design frequencies, breathing, and wellness routines.'
    },
    coachBtn: {
        title: 'Maya & Guided Journeys',
        description: 'Browse timed voice-guided meditations, deep sleep transitions, or launch Maya directly.'
    },
    bioBtn: {
        title: 'Biometrics & HRV HUD',
        description: 'Connect a heart rate / HRV sensor or monitor live biofeedback coherence metrics.'
    },
    solarBtn: {
        title: 'Solar Photobiology',
        description: 'Track circadian light, NIR priming, and daily safe UVB sunlight exposure windows.'
    },
    leantimeBtn: {
        title: 'Leantime Focus Tasks',
        description: 'Link Leantime tasks and start 25-minute Pomodoro sprints synced with focus frequencies.'
    },
    assessmentBtn: {
        title: 'Clinical Assessments',
        description: 'Complete pre/post wellness check-ins and review cognitive efficacy trends.'
    },
    enterpriseBtn: {
        title: 'Team Sync Rooms',
        description: 'Join synchronized enterprise focus rooms, live presence rosters, and shared soundscapes.'
    },
    snapshotBtn: {
        title: 'Capture Snapshot',
        description: 'Save a high-resolution image of the current live visualizer canvas.'
    },
    vibeBtn: {
        title: 'Export Vibe Reel',
        description: 'Capture and export a 10-second audiovisual clip of your active session.'
    },
    socialShareBtn: {
        title: 'Share Session Card',
        description: 'Create a shareable deep-link card to invite friends or teammates into your mix.'
    },
    emailMarketingBtn: {
        title: 'Community Digest',
        description: 'Preview wellness campaign templates and referral digest dispatches.'
    },
    themeBtn: {
        title: 'Studio Theme',
        description: 'Switch MindWave workspace palettes across dark, neon, and soft daylight themes.'
    },
    lockUIBtn: {
        title: 'Lock UI Overlays',
        description: 'Hide sidebars and floating chrome for distraction-free immersion, or toggle back open.'
    },
    tutorialBtn: {
        title: 'MindWave Guide',
        description: 'Reopen the interactive walkthrough of presets, soundscapes, visuals, and cloud sync.'
    },
    feedbackBtn: {
        title: 'Send Feedback',
        description: 'Share feature requests or rate your MindWave experience.'
    },
    installBtn: {
        title: 'Install MindWave App',
        description: 'Install MindWave to your home screen or desktop dock for standalone launch.'
    },
    profileBtn: {
        title: 'Account & Profile',
        description: 'Sign in, manage your Zen membership, sync saved mixes, or export your data.'
    },

    // Bottom Transport & Sidebars
    leftToggle: {
        title: 'Frequencies & Presets Drawer',
        description: 'Toggle the left panel containing Preset Combinations, Brainwaves, Solfeggio tones, Favorites, and Sleep Timer.'
    },
    audioPlayBtn: {
        title: 'Toggle Audio Only',
        description: 'Start or pause binaural beats and soundscapes independently of the visual canvas.'
    },
    playBtn: {
        title: 'Start / Pause Session',
        description: 'Begin or pause binaural entrainment audio, visuals, and the session timer together.'
    },
    visualPlayBtn: {
        title: 'Toggle Visuals Only',
        description: 'Pause or resume the 3D visualizer without stopping your audio session.'
    },
    sessionDuration: {
        title: 'Session Length',
        description: 'Choose a countdown timer duration (or ∞ Free count-up). Audio fades out gently when done.'
    },
    videoToggleBtn: {
        title: 'Video Recording Toggle',
        description: 'Enable or preview video recording mode alongside audio session capture.'
    },
    recordBtn: {
        title: 'Record Session',
        description: 'Record live binaural audio and visuals to export an offline file.'
    },
    rightToggle: {
        title: 'Mixer & Visuals Drawer',
        description: 'Toggle the right panel for 3D Visuals, Cymatics, Optics, DJ Pads, Atmosphere Layers, and Stories.'
    },

    // Left Panel & Controls
    aiGenerateBtn: {
        title: 'AI Frequency Generator',
        description: 'Translate your natural-language goal or mood into a custom carrier and binaural beat blend.'
    },
    spatialOrbitToggleBtn: {
        title: '3D Spatial Orbit',
        description: 'Orbit ambient soundscapes gently around your stereo field for 360-degree immersion.'
    },
    spatialGyroToggleBtn: {
        title: 'Head-Tracked Gyro Audio',
        description: 'Use device motion / gyroscope sensors to anchor spatial soundscapes in 3D space.'
    },
    hyperGammaBtn: {
        title: 'Hyper-Gamma Peak State (80 Hz)',
        description: 'High-frequency gamma protocol (640 Hz carrier / 80 Hz beat) for advanced cognitive focus.'
    },
    journeyBtn: {
        title: 'Guided Journeys & Challenges',
        description: 'Open structured multi-step entrainment journeys and track daily milestone streaks.'
    },
    historyBtn: {
        title: 'Session History',
        description: 'View recently played frequencies, durations, and preset logs.'
    },
    statsBtn: {
        title: 'Listening Analytics',
        description: 'Review total hours attuned, completed sessions, and weekly entrainment trends.'
    },
    downloadAppBtn: {
        title: 'Download Offline App',
        description: 'Install the standalone MindWave PWA bundle for offline desktop or mobile listening.'
    },
    shareSoundscapeBtn: {
        title: 'Copy Shareable Link',
        description: 'Copy a direct URL preloaded with your current frequencies and visual settings.'
    },
    deleteAccountBtn: {
        title: 'Delete Account & Data',
        description: 'Permanently delete your MindWave authentication account and cloud/local records.'
    },
    cancelSleepTimerBtn: {
        title: 'Cancel Sleep Timer',
        description: 'Clear the active sleep fade-out timer and continue uninterrupted playback.'
    },

    // Visual modes & optics
    cyberBtn: { title: 'Cyber Grid', description: 'Neon vector horizon reacting in real time to your beat frequency.' },
    matrixBtn: { title: 'Digital Rain', description: 'Cascading spectral glyphs synchronized with gamma and beta waves.' },
    snowflakeBtn: { title: 'Crystalline Snow', description: 'Particle snowstorm responding to harmonics and audio intensity.' },
    oceanBtn: { title: 'Ocean Waves', description: 'Flowing deep-water shader waves tuned for theta and delta calm.' },
    tsunamiBtn: { title: 'Tidal Crest & Great Wave', description: 'Dynamic ocean swell simulation with optional Kanagawa artistic shader.' },
    galaxyBtn: { title: 'Galactic Nebula', description: 'Deep-space orbital starfield and central solar corona visualizer.' },
    flowBtn: { title: 'Flow Field', description: 'Silky GPU fluid ribbons streaming to stereo entrainment modulation.' },
    rainBtn: { title: 'Ambient Raindrop', description: 'Meditative rainfall ripples across a tranquil surface canvas.' },
    zenBtn: { title: 'Zen Garden', description: 'Raked sand harmonics and gentle botanical lotus geometry.' },
    lavaBtn: { title: 'Thermal Magma', description: 'Slow convective plasma cells for grounding warmth.' },
    saveColorBtn: { title: 'Save Color & Visual Favorite', description: 'Bookmark the active color palette and visual mode to Favorites.' },
    randomColorBtn: { title: 'Randomize Palette', description: 'Pick a curated complementary glow color for the active visualizer.' },
    prevColorBtn: { title: 'Previous Palette Color', description: 'Revert to the previously active visualizer accent color.' },

    // Mobile Bottom Navigation
    mobilePresetsBtn: {
        title: 'Presets',
        description: 'Open frequency presets, ambient combos, and binaural generator sliders.'
    },
    mobilePlayBtn: {
        title: 'Start / Pause Session',
        description: 'Toggle MindWave audio and visual playback.'
    },
    mobileMixerBtn: {
        title: 'Mixer & Visuals',
        description: 'Open atmosphere layers, visualizer modes, and optics controls.'
    },

    // Modals & Compliance
    closeAuthBtn: { title: 'Close Sign In', description: 'Return to MindWave without signing in.' },
    authSubmitBtn: { title: 'Submit Account Form', description: 'Sign in or create your MindWave account.' },
    appleSignInBtn: { title: 'Continue with Apple', description: 'Sign in securely using your Apple ID.' },
    toggleAuthModeBtn: { title: 'Switch Sign In / Sign Up', description: 'Toggle between existing account login and new registration.' },
    resetPasswordBtn: { title: 'Reset Password', description: 'Send a password recovery email to reset your credentials.' },
    complianceAcceptBtn: { title: 'Accept & Enter MindWave', description: 'Confirm age 16+ and medical disclaimer to unlock MindWave studio.' },
    complianceUnderageBtn: { title: 'Under 16 Exit Notice', description: 'Indicate that you do not meet the 16+ age requirement.' },
    acceptCookiesBtn: { title: 'Accept Cookies', description: 'Allow privacy-safe session and feature usage analytics.' },
    rejectCookiesBtn: { title: 'Decline Analytics', description: 'Continue with strictly necessary local preferences only.' },
    pomodoroToggle: { title: 'Pause / Resume Pomodoro', description: 'Pause or resume your active focus work interval timer.' },
    pomodoroStop: { title: 'Stop Pomodoro', description: 'End the active Pomodoro focus sprint.' },
    leantimeCancelAuth: { title: 'Cancel Connection', description: 'Close Leantime integration setup without connecting.' },
    leantimeSaveAuth: { title: 'Connect Leantime', description: 'Authenticate with your Leantime workspace to load tasks.' },
    leantimeCloseTasks: { title: 'Close Task List', description: 'Return to MindWave audio workspace.' },
    leantimeToggleUser: { title: 'My Tasks', description: 'Filter Leantime backlog to tasks assigned to you.' },
    leantimeToggleTeam: { title: 'Team Tasks', description: 'View shared project tasks across your team.' },
    aiPlayBriefingBtn: { title: 'Play AI Morning Briefing', description: 'Hear Maya read today’s priorities and circadian sunlight briefing.' },
    aiCancelSettings: { title: 'Close AI Settings', description: 'Dismiss API settings dialog.' },
    aiSaveSettings: { title: 'Save AI Key', description: 'Store key locally and open AI Insights Coach.' },
    aiCloseInsights: { title: 'Close Insights Coach', description: 'Return to your MindWave session.' },
    aiChatSend: { title: 'Send Message', description: 'Ask the coach for productivity or frequency guidance.' },
    closeProfileBtn: { title: 'Close Profile', description: 'Return to your MindWave workspace.' },
    saveProfileBtn: { title: 'Save Profile Changes', description: 'Persist display name and preference updates.' },
    downloadDataBtn: { title: 'Export Personal Data', description: 'Download a JSON copy of your presets, assessments, and local logs.' },
    logoutBtn: { title: 'Sign Out', description: 'Sign out and clear local subscription session state.' },
    closeLibraryBtn: { title: 'Close Saved Library', description: 'Return to main controls.' },
    closeModalBtn: { title: 'Close Export Dialog', description: 'Dismiss session export dialog.' },
    modalDlBtn: { title: 'Download Recording', description: 'Export and download your captured audio/video session.' },
    quickExportBtn: { title: 'Quick Loop Export', description: 'Render a fast seamlessly looping audio file for offline listening.' },
    cancelExportBtn: { title: 'Cancel Export', description: 'Abort the current audio/video render.' },
    cancelSaveBtn: { title: 'Cancel Save', description: 'Discard unsaved preset name dialog.' },
    confirmSaveBtn: { title: 'Confirm Save Mix', description: 'Save current frequency and atmosphere mix to Favorites.' },
    hyperGammaCancelBtn: { title: 'Cancel Unlock', description: 'Keep standard frequency range.' },
    hyperGammaUnlockBtn: { title: 'Unlock Hyper-Gamma', description: 'Acknowledge intense high-frequency warning and enable 80 Hz mode.' },
    disclaimerBackBtn: { title: 'Go Back', description: 'Keep audio paused without accepting disclaimer.' },
    disclaimerContinueBtn: { title: 'Accept Safety Notice', description: 'Acknowledge binaural listening safety guidelines and continue.' },
    closeJourneyBtn: { title: 'Close Journeys', description: 'Return to studio controls.' },
    closeStatsBtn: { title: 'Close Statistics', description: 'Return to studio controls.' }
};

function cleanLabel(str) {
    return String(str || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Resolves a human-readable { title, description } tooltip for any interactive button/control.
 * @param {Element|object} el
 * @returns {{ title: string, description: string }|null}
 */
export function resolveButtonTooltip(el) {
    if (!el || typeof el.getAttribute !== 'function') return null;

    const explicitTitle = cleanLabel(el.getAttribute('data-tooltip-title'));
    const explicitDesc = cleanLabel(el.getAttribute('data-tooltip-desc'));
    if (explicitTitle && explicitDesc) {
        return { title: explicitTitle, description: explicitDesc };
    }

    const id = el.id || '';
    if (id && BUTTON_TOOLTIPS[id]) {
        return {
            title: explicitTitle || BUTTON_TOOLTIPS[id].title,
            description: explicitDesc || BUTTON_TOOLTIPS[id].description
        };
    }

    const onclick = el.getAttribute('onclick') || '';
    const nativeTitle = cleanLabel(el.getAttribute('data-mw-native-title') || el.getAttribute('title'));
    const ariaLabel = cleanLabel(el.getAttribute('aria-label'));
    const textContent = cleanLabel(el.textContent);
    const shortText = textContent.slice(0, 64);

    if (onclick.includes('applyComboPreset')) {
        const lines = (el.textContent || '').split('\n').map(cleanLabel).filter(Boolean);
        const title = explicitTitle || lines[0] || nativeTitle || 'Preset Combination';
        const sub = lines[1] ? `${lines[1]} — ` : '';
        const baseDesc = nativeTitle ? `${sub}${nativeTitle}. ` : sub;
        return {
            title,
            description: explicitDesc || `${baseDesc}Engages matched binaural waves, ambient layers, and visuals together. Click again to stop.`
        };
    }

    if (onclick.includes('applyPreset')) {
        const parts = (el.textContent || '').split('\n').map(cleanLabel).filter(Boolean);
        const title = explicitTitle || parts[0] || nativeTitle || 'Frequency Preset';
        const desc = explicitDesc || nativeTitle || (parts.slice(1).join(' — ') || 'Apply calibrated carrier and binaural beat frequencies and begin playback.');
        return { title, description: desc };
    }

    if (onclick.includes('setCymaticPattern')) {
        const title = explicitTitle || (shortText ? `Cymatic Pattern ${shortText}` : 'Cymatic Geometry Pattern');
        return {
            title,
            description: explicitDesc || nativeTitle || 'Switch the live Chladni acoustic nodal pattern synchronized with your audio.'
        };
    }

    if (onclick.includes('switchLeftTab')) {
        const tabName = shortText || 'Tab';
        return {
            title: explicitTitle || `${tabName} Tab`,
            description: explicitDesc || `Switch left control drawer to the ${tabName} section.`
        };
    }

    if (onclick.includes('switchRightTab')) {
        const tabName = shortText || 'Tab';
        return {
            title: explicitTitle || `${tabName} Tab`,
            description: explicitDesc || `Switch right mixer drawer to the ${tabName} section.`
        };
    }

    if (onclick.includes('filterFavorites')) {
        const cat = shortText || 'Favorites';
        return {
            title: explicitTitle || `Filter: ${cat}`,
            description: explicitDesc || `Show saved items matching ${cat}.`
        };
    }

    if (onclick.includes('setSleepTimerMinutes')) {
        const mins = shortText || 'Sleep Timer';
        return {
            title: explicitTitle || `Sleep Timer (${mins})`,
            description: explicitDesc || `Automatically fade out audio and stop the session after ${mins}.`
        };
    }

    if (onclick.includes('startSweepPreset')) {
        const title = explicitTitle || shortText || 'Frequency Sweep';
        return {
            title,
            description: explicitDesc || nativeTitle || 'Run a smooth progressive frequency transition ramp over the session.'
        };
    }

    if (onclick.includes('triggerDjSound')) {
        const title = explicitTitle || shortText || 'Acoustic Pad';
        return {
            title,
            description: explicitDesc || 'Trigger one-shot or looping tactile ambient synthesizer layer.'
        };
    }

    if (onclick.includes('showInfoModal')) {
        return {
            title: explicitTitle || 'Scientific & Usage Guide',
            description: explicitDesc || 'Learn the neuroscience, mechanism, and recommended usage for this section.'
        };
    }

    const modeAttr = cleanLabel(el.getAttribute('data-mode'));
    if (modeAttr) {
        return {
            title: explicitTitle || `${modeAttr.charAt(0).toUpperCase() + modeAttr.slice(1)} Entrainment`,
            description: explicitDesc || nativeTitle || `Switch audio synthesis engine to ${modeAttr} waveform delivery.`
        };
    }

    const catAttr = cleanLabel(el.getAttribute('data-category'));
    if (catAttr) {
        return {
            title: explicitTitle || `${catAttr.charAt(0).toUpperCase() + catAttr.slice(1)} Pads`,
            description: explicitDesc || `Filter ambient synth trigger pads by ${catAttr} category.`
        };
    }

    if (onclick.includes("classList.add('hidden')") || /close/i.test(id)) {
        const title = explicitTitle || nativeTitle || shortText || 'Close Panel';
        return {
            title,
            description: explicitDesc || 'Dismiss this panel and return to the studio.'
        };
    }

    const fallbackTitle = explicitTitle || nativeTitle || ariaLabel || shortText || 'Studio Control';
    let fallbackDesc = explicitDesc;
    if (!fallbackDesc) {
        if (nativeTitle && nativeTitle.toLowerCase() !== fallbackTitle.toLowerCase()) {
            fallbackDesc = nativeTitle;
        } else if (onclick.includes('save') || /save/i.test(fallbackTitle)) {
            fallbackDesc = 'Save the current MindWave configuration to your workspace.';
        } else if (onclick.includes('reset') || /reset/i.test(fallbackTitle)) {
            fallbackDesc = 'Restore default settings for this control group.';
        } else {
            fallbackDesc = `Activate ${fallbackTitle} in MindWave.`;
        }
    }

    return {
        title: fallbackTitle,
        description: fallbackDesc
    };
}

let tooltipInitialized = false;

/**
 * Mounts delegated rich tooltip listeners on document so static & dynamic buttons display Title + Description on hover/focus.
 * @param {Document|null} [doc]
 */
export function initGlobalTooltips(doc = typeof document !== 'undefined' ? document : null) {
    if (!doc || tooltipInitialized || typeof doc.createElement !== 'function') return;
    if (doc._mwTooltipsBound) return;
    tooltipInitialized = true;
    doc._mwTooltipsBound = true;

    let tooltipEl = doc.getElementById?.(TOOLTIP_ID);
    if (!tooltipEl) {
        tooltipEl = doc.createElement('div');
        tooltipEl.id = TOOLTIP_ID;
        tooltipEl.setAttribute('role', 'tooltip');
        const titleEl = doc.createElement('div');
        titleEl.className = 'mw-tooltip-title';
        const descEl = doc.createElement('div');
        descEl.className = 'mw-tooltip-desc';
        tooltipEl.appendChild(titleEl);
        tooltipEl.appendChild(descEl);
        doc.body?.appendChild?.(tooltipEl);
    }

    let activeTarget = null;
    let showTimer = null;

    const stashNativeTitle = (el) => {
        if (!el || typeof el.getAttribute !== 'function') return;
        const t = el.getAttribute('title');
        if (t) {
            el.setAttribute('data-mw-native-title', t);
            el.removeAttribute('title');
        }
    };

    const restoreNativeTitle = (el) => {
        if (!el || typeof el.getAttribute !== 'function') return;
        const stashed = el.getAttribute('data-mw-native-title');
        if (stashed) {
            el.setAttribute('title', stashed);
            el.removeAttribute('data-mw-native-title');
        }
    };

    const hideTooltip = () => {
        if (showTimer) {
            clearTimeout(showTimer);
            showTimer = null;
        }
        if (activeTarget) {
            restoreNativeTitle(activeTarget);
            activeTarget = null;
        }
        tooltipEl?.classList?.remove('mw-tooltip-visible');
    };

    const positionTooltip = (target) => {
        if (!tooltipEl || !target?.getBoundingClientRect) return;
        const rect = target.getBoundingClientRect();
        const tipRect = tooltipEl.getBoundingClientRect?.() || { width: 250, height: 64 };
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

        let left = rect.left + rect.width / 2 - tipRect.width / 2;
        left = Math.max(8, Math.min(vw - tipRect.width - 8, left));

        let top = rect.top - tipRect.height - 10;
        if (top < 8) {
            top = Math.min(vh - tipRect.height - 8, rect.bottom + 10);
        }

        tooltipEl.style.left = `${Math.round(left)}px`;
        tooltipEl.style.top = `${Math.round(top)}px`;
    };

    const showForTarget = (target) => {
        const info = resolveButtonTooltip(target);
        if (!info || !tooltipEl) return;
        const titleEl = tooltipEl.querySelector?.('.mw-tooltip-title');
        const descEl = tooltipEl.querySelector?.('.mw-tooltip-desc');
        if (titleEl) titleEl.textContent = info.title;
        if (descEl) descEl.textContent = info.description;

        positionTooltip(target);
        tooltipEl.classList?.add('mw-tooltip-visible');
        // Re-measure after text injection in case width/height shifted
        positionTooltip(target);
    };

    const findTooltipTarget = (node) => {
        if (!node || typeof node.closest !== 'function') return null;
        return node.closest('button, #hubBackLink, #sessionDuration, [data-tooltip-title]');
    };

    doc.addEventListener('pointerover', (e) => {
        const target = findTooltipTarget(e.target);
        if (!target || target === activeTarget) return;
        hideTooltip();
        activeTarget = target;
        stashNativeTitle(target);
        showTimer = setTimeout(() => {
            if (activeTarget === target) showForTarget(target);
        }, 140);
    });

    doc.addEventListener('pointerout', (e) => {
        if (!activeTarget) return;
        if (e.relatedTarget && typeof activeTarget.contains === 'function' && activeTarget.contains(e.relatedTarget)) {
            return;
        }
        hideTooltip();
    });

    doc.addEventListener('focusin', (e) => {
        const target = findTooltipTarget(e.target);
        if (!target) return;
        hideTooltip();
        activeTarget = target;
        stashNativeTitle(target);
        showForTarget(target);
    });

    doc.addEventListener('focusout', () => hideTooltip());
    doc.addEventListener('pointerdown', () => hideTooltip());
    doc.addEventListener('scroll', () => hideTooltip(), true);
    doc.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') hideTooltip();
    });
}
