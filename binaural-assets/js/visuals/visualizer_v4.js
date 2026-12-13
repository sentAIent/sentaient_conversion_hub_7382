import { state, els, THEMES } from '../state.js';
import * as THREE from '../vendor/three.module.js';
import { CymaticsCore } from './CymaticsCore_v4.js?v=fix4';

let viz3D = null;

export class Visualizer3D {

static CYMATIC_PATTERNS = [
    { classId: 22, variationId: 0, name: "Heartbeat", style: "fractal" },
    { classId: 22, variationId: 1, name: "Quantum Flower", style: "sacred" },
    { classId: 22, variationId: 2, name: "Sacred Sun Resonance", style: "complex" },
    { classId: 22, variationId: 3, name: "Ethereal Nexus", style: "geometry" },
    { classId: 22, variationId: 4, name: "Golden Ratio Spiral", style: "fractal" },
    { classId: 22, variationId: 5, name: "Obsidian Bloom", style: "sacred" },
    { classId: 22, variationId: 6, name: "Prismatic Core", style: "complex" },
    { classId: 22, variationId: 7, name: "Void Resonance", style: "geometry" },
    { classId: 22, variationId: 8, name: "Nebula Plasma", style: "fractal" },
    { classId: 22, variationId: 9, name: "Sacred Gold Obsidian", style: "sacred" },
    { classId: 22, variationId: 10, name: "Biolum Abyssal", style: "complex" },
    { classId: 22, variationId: 11, name: "Emerald Cyber Matrix", style: "geometry" },
    { classId: 22, variationId: 12, name: "Liquid Mercury Crimson", style: "fractal" },
    { classId: 22, variationId: 13, name: "Quantum Crystal Lattice", style: "sacred" },
    { classId: 22, variationId: 14, name: "Solar Flare Harmonics", style: "complex" },
    { classId: 22, variationId: 15, name: "Amethyst Hyperdimensional", style: "geometry" },
    { classId: 22, variationId: 16, name: "Neon Labyrinth", style: "fractal" },
    { classId: 22, variationId: 17, name: "Celestial Mandala", style: "sacred" },
    { classId: 22, variationId: 18, name: "Astral Lotus", style: "complex" },
    { classId: 22, variationId: 19, name: "Lunar Tides", style: "geometry" },
    { classId: 22, variationId: 20, name: "Cybernetic Lotus", style: "fractal" },
    { classId: 22, variationId: 21, name: "Bioluminescent Shroom", style: "sacred" },
    { classId: 22, variationId: 22, name: "Vortex of Time", style: "complex" },
    { classId: 22, variationId: 23, name: "Diamond Lattice", style: "geometry" },
    { classId: 22, variationId: 24, name: "Seraphim Wings", style: "fractal" },
    { classId: 22, variationId: 25, name: "Fractal Heart", style: "sacred" },
    { classId: 22, variationId: 26, name: "Particle Swarm", style: "complex" },
    { classId: 22, variationId: 27, name: "Fluid SDF", style: "geometry" },
    { classId: 22, variationId: 28, name: "Quantum Topology", style: "fractal" },
    { classId: 22, variationId: 29, name: "Ai Cymatic 15", style: "sacred" }
];
    constructor(canvas, initialState = {}) {
        this.canvas = canvas;
        this.activeModes = initialState.activeModes || new Set(['snowflake', 'matrix', 'waves', 'tsunami']); // Defaults: snow, matrix, ocean, tsunami
        this.mode = initialState.mode || 'none'; // Legacy support

        // Default settings - MUST be set before init methods
        this.mindWaveMode = initialState.mindWaveMode !== undefined ? initialState.mindWaveMode : true;
        this.galaxySunStyle = initialState.galaxySunStyle || 'sun';
        
        // Cymatics State
        this.cymaticClass = initialState.cymaticClass !== undefined ? initialState.cymaticClass : 22;
        this.cymaticVariation = initialState.cymaticVariation !== undefined ? initialState.cymaticVariation : 0;
        this.cymaticColors = initialState.cymaticColors || ['#EEA0EB', '#FFB1A3'];
        this.snowSizeOverride = initialState.snowSizeOverride !== undefined ? initialState.snowSizeOverride : 0.3;
        this.snowSpinRate = initialState.snowSpinRate !== undefined ? initialState.snowSpinRate : 1.0;
        this.snowShape = initialState.snowShape === 'logo' ? 'logo' : 'snowflake';
        this.snowGlowAmount = initialState.snowGlowAmount !== undefined ? initialState.snowGlowAmount : 0.5;
        this.snowDriftMultiplier = initialState.snowDriftMultiplier !== undefined ? initialState.snowDriftMultiplier : 1.0;
        this.snowColorOverride = initialState.snowColorOverride ? new THREE.Color(initialState.snowColorOverride) : null;
        this.currentCymaticData = { name: "Fractal Heart", n: 1, m: 1, energy: 0.2 };
        this.cymaticsHistory = [];
        this.cymaticsHistoryIndex = -1;
        this._cymaticDriftOffset = Math.random() * 1000;
        
        // Matrix (2D Overlay) Configuration
        this.matrixConfig = {
            logicMode: initialState.matrixLogicMode || 'mindwave', // Default to MindWave characters
            customText: initialState.matrixCustomText || "MINDWAVE",
            angle: initialState.matrixAngle || 0,
            speed: initialState.matrixSpeedMultiplier || 1.0,
            length: 1.0,
            color: '#00FF41',
            rainbow: true
        };

        // Cyber (3D Portal) Configuration
        this.cyberConfig = {
            logicMode: initialState.cyberLogicMode || 'interstellar', // Default to Interstellar style
            customText: initialState.cyberCustomText || "MINDWAVE",
            angle: 0,
            speed: 1.0,
            length: 1.0,
            color: '#00FF41',
            rainbow: false
        };

        this.initialized = false;
        this._rainbowEnabled = initialState.rainbowEnabled || false;
        this.isVisualizer3D = true;

        // Matrix 2D Overlay State (Matrix Mode)
        this.overlayCanvas = document.getElementById('matrixCanvas') || document.getElementById('cyberCanvas');
        this.overlayCtx = this.overlayCanvas ? this.overlayCanvas.getContext('2d', { alpha: true }) : null;
        if (this.overlayCanvas) {
            this.resizeOverlayCanvas();
            window.addEventListener('resize', () => this.resizeOverlayCanvas());
        }

        this.matrixStreams = [];
        this.matrixCyberStreams = this.matrixStreams;
        this.currentCyberAngle = initialState.cyberAngle !== undefined ? initialState.cyberAngle : 0;
        this.cyberColorCustomized = false;

        try {
            const savedHistory = localStorage.getItem('cyberThemeHistory');
            this.themeHistory = savedHistory ? JSON.parse(savedHistory) : [];
            this.lastCyberFamily = localStorage.getItem('cyberLastFamily') || '';
        } catch (e) {
            this.themeHistory = [];
            this.lastCyberFamily = '';
        }

        // Logo Opacity State (Start bright to match active UI)
        this.currentLogoOpacity = 0.8;
        this.targetLogoOpacity = 0.8;
        viz3D = this; // Ensure module-level viz3D is set immediately
        // Detect initial theme type from document if available, fallback to dark
        this.themeType = document.body.dataset.themeType || 'dark';

        // Mobile / Battery Saver Defaults
        const isMobile = /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent);
        this.batterySaver = initialState.batterySaver !== undefined ? initialState.batterySaver : isMobile;
        this.isLowPower = this.batterySaver ||
            localStorage.getItem('mindwave_battery_saver') === 'true' ||
            document.body.classList.contains('system-stability-mode');

        this.isLowPower = initialState.isLowPower || false;
        this.targetFPS = this.isLowPower ? 30 : 60;
        this.audioSensitivity = 1.0;
        this.geoComplexity = 1.0;
        this.cameraPitch = 0;
        this.cameraYaw = 0;
        this.cameraRoll = 0;
        this.vibrationEnabled = (typeof state !== 'undefined' && state.visualVibration !== undefined) ? state.visualVibration : (initialState.visualVibration !== undefined ? initialState.visualVibration : false);

        // Adaptive Level of Detail (LOD) Tracking — Ring Buffer (avoids push/shift deopt)
        this._fpsRingBuffer = new Float64Array(60);
        this._fpsRingIndex = 0;
        this._fpsRingCount = 0;
        this.lastLodDegradation = 0;
        this.currentLodLevel = 'high'; // 'high', 'medium', 'low'

        // Reusable scratch objects to avoid per-frame/per-call allocations
        this._tempColor = new THREE.Color();
        this._logoRenderCanvas = null; // Lazily created, reused


        // Core Visualization Groups - Pre-initialized BEFORE WebGL setup to prevent boot-level TypeErrors
        this.sphereGroup = new THREE.Group();
        this.particleGroup = new THREE.Group();
        this.lightspeedGroup = new THREE.Group();
        this.lavaGroup = new THREE.Group();
        this.fireplaceGroup = new THREE.Group();
        this.rainforestGroup = new THREE.Group();
        this.zenGardenGroup = new THREE.Group();
        this.oceanGroup = new THREE.Group();
        this.wavesGroup = new THREE.Group(); // Independent from oceanGroup
        this.cyberGroup = new THREE.Group();
        this.boxGroup = new THREE.Group();
        this.dragonGroup = new THREE.Group();
        this.galaxyGroup = new THREE.Group();
        this.mandalaGroup = new THREE.Group();
        this.cymaticsGroup = new THREE.Group();
        this.snowflakeGroup = new THREE.Group();
        this.tsunamiGroup = new THREE.Group();
        this._snowData = null; // {positions, phases, speeds, drifts, rotations}

        try {
            this.scene = new THREE.Scene();
            this.cymaticsCore = new CymaticsCore(this.cymaticsGroup);
            this.cymaticsCore.setPattern(this.cymaticClass, this.cymaticVariation);
            this.cymaticsCore.setColor(this.cymaticClass, 1, this.cymaticColors[0]);
            this.cymaticsCore.setColor(this.cymaticClass, 2, this.cymaticColors[1]);
            // Add groups to scene
            const groups = [
                this.sphereGroup, this.particleGroup, this.lightspeedGroup, this.lavaGroup, 
                this.fireplaceGroup, this.rainforestGroup, this.zenGardenGroup, this.oceanGroup,
                this.wavesGroup, this.cyberGroup, this.boxGroup, this.dragonGroup, this.galaxyGroup, 
                this.mandalaGroup, this.cymaticsGroup, this.snowflakeGroup, this.tsunamiGroup
            ];
            groups.forEach(g => this.scene.add(g));

            this.camera = new THREE.PerspectiveCamera(75, canvas.width / canvas.height, 0.1, 1000);
            this.renderer = new THREE.WebGLRenderer({ 
                canvas: canvas, 
                alpha: true, 
                antialias: true,
                preserveDrawingBuffer: true
            });
            this.renderer.autoClear = false; // Prevent black flash on frame drops
            this.renderer.setClearColor(0x000000, 0); // Transparent background
            this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);

            // Performance optimization: Cap pixel ratio based on stability mode
            const maxPixelRatio = this.isLowPower ? 1.0 : 2.0;
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
            
            
            // Initialize new Cymatics Engine
            // cymaticsCore handles the meshes directly now
            
            // UI hooks moved to global scope

            this.textures = {};
            this.customColors = {}; // PER-VISUAL color overrides
            this.customColor = null; // GLOBAL color override
            this._isRendering = false; // Guard flag to prevent duplicate render loops
            this._freqDataArray = null;
            this.initEnvironment();
            // REMOVED: Exhaustive initialization calls here to fix 5s loading delay.
            // Modes are now initialized lazily in updateVisibility().

            this.camera.position.z = 4.2;

            // Dynamic Layout Handling
            this.handleLayoutChange = this.handleLayoutChange.bind(this);
            window.addEventListener('resize', () => {
                this.resize();
                this.handleLayoutChange();
            });
            window.addEventListener('mindwave:layout-change', this.handleLayoutChange);

            // Memory Guard: Safe Mode listener
            this._boundSafeMode = () => {
                if (this.currentLodLevel !== 'low') {
                    console.log("[Visualizer] Safe Mode: Dropping LOD to 'low'.");
                    this.degradeLOD();
                    this.degradeLOD();
                }
            };
            window.addEventListener('mindwave:safe-mode-start', this._boundSafeMode);

            // Page Visibility API - Battery Saver
            this._boundVisibilityChange = () => {
                if (document.hidden) {
                    console.log('[Visualizer] Tab hidden, pausing render loop to save battery.');
                } else {
                    console.log('[Visualizer] Tab visible, resuming render loop.');
                    this.lastTime = performance.now() * 0.001; // Prevent time-jump glitches
                    if (this.active !== false && this.initialized) {
                        this.render((state.masterAnalyser || state.analyserLeft), state.analyserRight);
                    }
                }
            };
            document.addEventListener('visibilitychange', this._boundVisibilityChange);

            // WebGL Context Loss Recovery — avoids permanent black screen on GPU crash
            this._boundContextLost = (e) => {
                e.preventDefault();
                console.warn('[Visualizer] WebGL context LOST. Halting render loop.');
                this.active = false;
                if (state.animationId) { cancelAnimationFrame(state.animationId); state.animationId = null; }
            };
            canvas.addEventListener('webglcontextlost', this._boundContextLost);
            
            this._boundContextRestored = () => {
                console.log('[Visualizer] WebGL context RESTORED. Reinitializing...');
                try {
                    this.initialized = false;
                    this._freqDataArray = null;
                    this.initEnvironment();

                    // Reset camera rotations
                    this.cameraPitch = 0;
                    this.cameraYaw = 0;
                    this.cameraRoll = 0;
                    this.updateCameraRotation();
                    if (typeof window.resetCameraControls === 'function') window.resetCameraControls();

                    this.updateVisibility();
                    this.initialized = true;
                    this.active = true;
                    this.lastTime = performance.now() * 0.001;
                    // Ensure only one loop is active
                    if (state.animationId) cancelAnimationFrame(state.animationId);
                    this._isRendering = false; 
                    this.render((state.masterAnalyser || state.analyserLeft), state.analyserRight);
                } catch (err) {
                    console.error('[Visualizer] Failed to recover from context loss:', err);
                }
            };
            canvas.addEventListener('webglcontextrestored', this._boundContextRestored);

        // Bind pointer events for mouse sync
        this._boundCymaticPointer = (e) => {
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            this.mouseX = (clientX / window.innerWidth) * 2 - 1;
            this.mouseY = -(clientY / window.innerHeight) * 2 + 1;
        };
        window.addEventListener('mousemove', this._boundCymaticPointer);
        window.addEventListener('touchmove', this._boundCymaticPointer, { passive: true });
        
        // Force an initial resize to setup buffers correctly
        this.resize();
            setTimeout(this.handleLayoutChange, 100); // Delay slightly for DOM to settle

            // Theme Tracking for Adaptive Logo
            this._boundThemeChange = (e) => {
                if (e.detail && e.detail.type) {
                    const newType = e.detail.type;
                    if (this.themeType !== newType) {
                        this.themeType = newType;
                        console.log(`[Visualizer] Theme type changed to: ${newType}. Updating logo texture.`);
                        this.updateLogoTexture();
                    }
                }
            };
            window.addEventListener('themeChanged', this._boundThemeChange);

            this.speedMultiplier = 1.0;
            this.brightnessMultiplier = 1.0;

            // Time Simulation
            this.lastTime = performance.now() * 0.001;
            this.simTime = 0; // Accumulated simulation time

            this.targetFPS = 60;
            this.lastFrameRenderTime = 0;
            this.active = true;

            // Apply initial visibility based on activeModes defaults
            this.updateVisibility();

            this.initialized = true;

            // IMMEDIATE: Load logo first so it's visible while other assets load
            this.initOverlayLogo();
            
            // Global Fallback for UI Controls (controls_v3.js / main_vGOLD_SYNC.js)
            window.viz3D = this;
            console.log('[Viz] Visualizer3D Hard-Linked to Global Scope.');
            
            // Notify UI of initial active modes
            setTimeout(() => {
                window.dispatchEvent(new CustomEvent('mindwave:visual-mode-sync', { 
                    detail: { activeModes: Array.from(this.activeModes) } 
                }));
            }, 100);
        } catch (e) {
            console.error("Three.js Init Failed:", e);
            this.initialized = false;
        }


    }

    setCameraRotation(pitch, yaw, roll) {
        this.cameraPitch = pitch;
        this.cameraYaw = yaw;
        this.cameraRoll = roll;
        this.updateCameraRotation();
    }

    updateCameraRotation() {
        this.scene.rotation.set(this.cameraPitch, this.cameraYaw, this.cameraRoll);
    }

    setAudioSensitivity(val) {
        this.audioSensitivity = parseFloat(val);
    }

    setGeoComplexity(val) {
        this.geoComplexity = parseFloat(val);
    }

    resize() {
        if (!this.renderer || !this.canvas || !this.camera) return;

        const width = window.innerWidth;
        const height = window.innerHeight;
        this.renderer.setSize(width, height);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        if (this.postProcessor) this.postProcessor.resize(width, height);

        // Ensure layout is updated after standard resize
        this.handleLayoutChange();
    }

    handleLayoutChange() {
        if (!this.renderer || !this.camera) return;

        // Reset to full-window center (Backdrop mode)
        // This ensures visuals stay behind menus instead of "squeezing" into the gap.
        this.camera.clearViewOffset();

        console.log(`[Visualizer] Layout update: Centered background mode (Full Window)`);
    }

    resizeOverlayCanvas() {
        if (!this.overlayCanvas) return;
        this.overlayCanvas.width = window.innerWidth;
        this.overlayCanvas.height = window.innerHeight;
    }

    // --- MEDIA EXPORT METHODS ---
    
    captureSnapshot() {
        if (!this.canvas) return;
        
        // Force a synchronous render frame to ensure we have the latest visuals
        // Since we have preserveDrawingBuffer: true, this should work perfectly
        if (typeof state !== 'undefined' && this.active !== false && this.initialized) {
            this.render((state.masterAnalyser || state.analyserLeft), state.analyserRight);
        } else {
            this.renderer.render(this.scene, this.camera);
        }
        
        const dataURL = this.canvas.toDataURL('image/png', 1.0);
        
        // Create an invisible link to trigger download
        const link = document.createElement('a');
        link.download = `Mindwave-Snapshot-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
        link.href = dataURL;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        return dataURL;
    }

    startRecording() {
        if (!this.canvas) return false;
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            console.warn('[Visualizer] Already recording.');
            return false;
        }

        try {
            // Request 60 FPS stream
            const stream = this.canvas.captureStream(60);
            
            // Prefer high-quality webm codecs
            const options = { mimeType: 'video/webm; codecs=vp9' };
            if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                options.mimeType = 'video/webm; codecs=vp8';
                if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                    options.mimeType = 'video/webm';
                }
            }
            
            this.recordedChunks = [];
            this.mediaRecorder = new MediaRecorder(stream, options);
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.recordedChunks, { type: options.mimeType });
                const url = URL.createObjectURL(blob);
                
                const link = document.createElement('a');
                link.download = `Mindwave-Visuals-${new Date().toISOString().replace(/[:.]/g, '-')}.webm`;
                link.href = url;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                setTimeout(() => URL.revokeObjectURL(url), 100);
            };
            
            this.mediaRecorder.start(1000); // collect 1s chunks
            console.log('[Visualizer] Started recording video stream.');
            return true;
        } catch (e) {
            console.error('[Visualizer] Failed to start recording:', e);
            return false;
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.mediaRecorder.stop();
            console.log('[Visualizer] Stopped recording.');
            return true;
        }
        return false;
    }
    
    // --- END MEDIA EXPORT METHODS ---

    generateCyberStyle() {
        return this.generateMatrixStyle();
    }

    generateMatrixStyle() {
        const canvas = this.overlayCanvas;
        const ctx = this.overlayCtx;
        if (!canvas || !ctx) return;

        this.resizeOverlayCanvas();
        this.matrixStreams = [];
        this.matrixCyberStreams = this.matrixStreams;

        // Dynamic density based on screen size - reduced by ~20% per user request
        const fontSize = Math.max(11, Math.min(21, Math.floor(canvas.width / 50)));
        this.isLowPower = localStorage.getItem('mindwave_battery_saver') === 'true' ||
            document.body.classList.contains('system-stability-mode');

        let columns = Math.ceil(canvas.width / fontSize);
        if (!this.isLowPower) {
            columns *= 1.5; // Only boost density if system is stable/powerful
        }

        // Sync local settings with theme
        let currentTheme = window.getCurrentTheme ? window.getCurrentTheme() : { color: '#2dd4bf' };

        this.cyberColorCustomized = false;

        const themes = [
            { name: 'System Yellow', color: '#FFFF00', family: 'yellow' },
            { name: 'Neon Pink', color: '#FF1493', family: 'pink' },
            { name: 'Chrome Static', color: '#C0C0C0', family: 'mono' },
            { name: 'Royal Data', color: '#4169E1', family: 'blue' },
            { name: 'White Noise', color: '#FFFFFF', family: 'mono' },
            { name: 'Cyan Future', color: '#00FFFF', family: 'blue' },
            { name: 'Lime Access', color: '#32CD32', family: 'green' },
            { name: 'Purple Haze', color: '#800080', family: 'purple' },
            { name: 'Emerald Link', color: '#50C878', family: 'green' },
            { name: 'Ice Blue', color: '#A5F2F3', family: 'blue' },
            { name: 'sentAIent Blue', color: '#60A9FF', family: 'blue' },
            { name: 'Rainbow Surge', color: 'rainbow', family: 'rainbow' }
        ];

        const lastFamily = this.lastCyberFamily || '';
        let availableThemes = themes.filter(t => !this.themeHistory.includes(t.name));
        const familyFiltered = availableThemes.filter(t => t.family !== lastFamily);
        if (familyFiltered.length > 0) availableThemes = familyFiltered;

        let pool = availableThemes;
        if (pool.length === 0) {
            const lastTheme = this.themeHistory[this.themeHistory.length - 1];
            pool = themes.filter(t => t.name !== lastTheme);
        }

        const theme = pool[Math.floor(Math.random() * pool.length)];

        this.themeHistory.push(theme.name);
        if (this.themeHistory.length > 5) this.themeHistory.shift();
        this.lastCyberFamily = theme.family;

        try {
            localStorage.setItem('cyberThemeHistory', JSON.stringify(this.themeHistory));
            localStorage.setItem('cyberLastFamily', this.lastCyberFamily);
        } catch (e) {
            console.warn('LocalStorage failed', e);
        }

        // Ensure base multipliers exist but do not overwrite user settings
        if (this.cyberSpeedMultiplier === undefined) this.cyberSpeedMultiplier = 0.2;
        if (this.cyberLengthMultiplier === undefined) this.cyberLengthMultiplier = 0.7;

        // Sync Rainbow UI ONLY if it hasn't been manually set or if we really need to force a default
        // But crucially, don't override if the user has a preference set.
        const rainbowToggle = document.getElementById('matrixRainbowToggle') || document.getElementById('cyberRainbowToggle');
        if (rainbowToggle) {
            if (this.matrixRainbowMode === undefined) {
                this.matrixRainbowMode = true;
                this.matrixConfig.rainbow = true;
                rainbowToggle.checked = true;
            }
        }

        // Set color if NOT in rainbow mode
        if (!this.matrixRainbowMode && currentTheme.color !== 'rainbow') {
            this.matrixColor = currentTheme.color;
            const colorPicker = document.getElementById('matrixColorPicker') || document.getElementById('cyberColorPicker');
            if (colorPicker) colorPicker.value = this.matrixColor;
        }

        for (let i = 0; i < columns; i++) {
            const depth = Math.random();
            // NORMALLY 10-24px. 20% reduction target is 8-19px.
            const size = Math.floor(8 + depth * 11); 
            const speed = (2 + depth * 8 + Math.random() * 2) * this.cyberSpeedMultiplier;

            this.matrixStreams.push({
                x: i * fontSize,
                // Make streams span completely across the visible view perfectly so they appear genuinely instantly!
                y: (Math.random() * this.overlayCanvas.height * 1.5) - (this.overlayCanvas.height * 0.5),
                baseSpeed: speed,
                opacity: 0.2 + depth * 0.8,
                size: size,
                chars: [], // Will be populated by updateMatrixStrings
                color: currentTheme.color !== 'rainbow' ? currentTheme.color : '#FFFFFF'
            });
        }

        // Generate the correctly spaced and sequenced strings
        this.updateMatrixStrings();

        // PERFORMANCE (macOS): Sort exactly by size ascending to group font sizes.
        // This allows us to set `ctx.font` exponentially fewer times per frame.
        this.matrixStreams.sort((a, b) => a.size - b.size);
    }

    renderCyberCyber() {
        return this.renderMatrixOverlay();
    }

    renderMatrixOverlay() {
        // Guard: render 2D overlay for matrix mode
        const shouldRender = this.activeModes.has('matrix');
        if (!this.overlayCtx || !this.matrixStreams || !shouldRender) return;

        const ctx = this.overlayCtx;
        const canvas = this.overlayCanvas;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // DYNAMIC BACKGROUND: Dim more if alone, less if layering
        const isLayered = this.activeModes.size > 1;
        ctx.fillStyle = isLayered ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.save();
        ctx.textAlign = 'center';

        const config = this.matrixConfig;
        const speedMult = config.speed || 1.0;
        const lengthMult = config.length || 1.0;

        if (config.angle !== 0) {
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((config.angle * Math.PI) / 180);
            ctx.translate(-canvas.width / 2, -canvas.height / 2);
        }

        const baseVisibleLength = 20;
        const rainbowHueOffset = Date.now() * 0.1;

        // macOS optimization: cache font setting
        ctx.textBaseline = 'middle';
        let lastSize = -1;

        (this.matrixStreams || this.matrixCyberStreams).forEach((stream, streamIndex) => {
            stream.y += stream.baseSpeed * speedMult;
            let visibleLength = Math.max(3, Math.floor(baseVisibleLength * lengthMult));
            
            // AGGRESSIVE OPTIMIZATION: Reduce draw calls by 50% in low power or high density
            if (this.isLowPower || this.currentLodLevel === 'low') {
                visibleLength = Math.floor(visibleLength * 0.4); 
            }
            if (stream.isTextMode) {
                const wLen = stream.wordLength || 9;
                const reps = Math.max(1, Math.round(visibleLength / wLen));
                visibleLength = Math.max(wLen, reps * wLen);
            }

            if (stream.y - (visibleLength * stream.size) > canvas.height * 1.5) {
                stream.y = 0;
            }

            const alphanumericPool = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

            if (stream.size !== lastSize) {
                ctx.font = `${stream.size}px monospace`;
                lastSize = stream.size;
            }

            // Draw only every 2nd character in extreme low power to save 50% fillText calls (never skip text mode characters)
            const step = (!stream.isTextMode && this.isLowPower && this.currentLodLevel === 'low') ? 2 : 1;

            for (let i = 0; i < visibleLength && i < stream.chars.length; i += step) {
                if (!stream.isTextMode && Math.random() < 0.02) {
                    stream.chars[i] = alphanumericPool.charAt(Math.floor(Math.random() * alphanumericPool.length));
                }

                const char = stream.chars[i];
                const charY = stream.y - (i * stream.size);
                if (charY < -stream.size * 2 || charY > canvas.height * 1.5) continue;

                const relativePos = 1 - (i / visibleLength);
                const alpha = Math.pow(relativePos, 0.4) * (stream.opacity * 1.2);

                ctx.globalAlpha = Math.min(1.0, alpha);

                if (this.cyberRainbowMode) {
                    const hue = (rainbowHueOffset + streamIndex * 15 + i * 5) % 360;
                    ctx.fillStyle = `hsl(${hue}, 100%, 60%)`;
                    if (streamIndex === 0 && i === 0 && Math.random() < 0.01) console.log('[DEBUG] renderCyberCyber: drawing rainbow (hue:', hue, ')');
                } else {
                    ctx.fillStyle = stream.color || this.cyberColor;
                    if (streamIndex === 0 && i === 0 && Math.random() < 0.01) console.log('[DEBUG] renderCyberCyber: drawing solid (color:', ctx.fillStyle, ')');
                }

                ctx.fillText(char, stream.x, charY);
            }
        });

        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1.0;
        ctx.restore();
    }

    initSphere() {
        const geometry = new THREE.IcosahedronGeometry(2, 2);
        const material = new THREE.MeshBasicMaterial({
            color: 0x60a9ff, // Accent color
            wireframe: true,
            transparent: true,
            opacity: 0.5
        });
        this.sphere = new THREE.Mesh(geometry, material);

        // Inner glow
        const coreGeo = new THREE.IcosahedronGeometry(1.8, 1);
        const coreMat = new THREE.MeshBasicMaterial({
            color: 0x60a9ff,
            transparent: true,
            opacity: 0.1,
            blending: THREE.AdditiveBlending
        });
        this.core = new THREE.Mesh(coreGeo, coreMat);

        this.sphereGroup.add(this.sphere);
        this.sphereGroup.add(this.core);
        this.sphereGroup.visible = false;

        const sphInitCol = this.customColors?.["sphere"] || this.customColor;
        if (sphInitCol) {
            this.sphere.material.color.copy(sphInitCol);
            this.core.material.color.copy(sphInitCol);
        }
    }

    initLightspeed() {
        const particleCount = 2000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        for(let i=0; i<particleCount*3; i++) {
            positions[i] = (Math.random() - 0.5) * 80;
        }
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.lightspeedMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uSpeed: { value: 1.0 },
                uColor: { value: new THREE.Color(0x2dd4bf) },
                uTexture: { value: this.createCircleTexture() }
            },
            vertexShader: `
                uniform float uTime, uSpeed;
                void main() {
                    vec3 pos = position;
                    pos.z = mod(pos.z + uTime * uSpeed * 20.0 + 40.0, 80.0) - 40.0;
                    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = 15.0 / -mv.z;
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform sampler2D uTexture;
                void main() {
                    vec4 tex = texture2D(uTexture, gl_PointCoord);
                    if (tex.a < 0.1) discard;
                    gl_FragColor = vec4(uColor, tex.a * 0.8);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        this.lightspeed = new THREE.Points(geometry, this.lightspeedMaterial);
        this.lightspeedGroup.add(this.lightspeed);
    }

    initParticles() {
        // Flow mode: streaming particles through space
        const count = this.batterySaver ? 400 : 1000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            positions[i3] = (Math.random() - 0.5) * 60;
            positions[i3+1] = (Math.random() - 0.5) * 60;
            positions[i3+2] = (Math.random() - 0.5) * 80;

            const t = Math.random();
            if (t < 0.3) {
                colors[i3] = 0.4; colors[i3+1] = 0.7; colors[i3+2] = 1.0;
            } else if (t < 0.6) {
                colors[i3] = 0.3; colors[i3+1] = 0.9; colors[i3+2] = 0.95;
            } else if (t < 0.85) {
                colors[i3] = 0.6; colors[i3+1] = 0.4; colors[i3+2] = 1.0;
            } else {
                colors[i3] = 0.9; colors[i3+1] = 0.9; colors[i3+2] = 1.0;
            }
        }
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        this.particleMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uSpeed: { value: 1.0 },
                uSize: { value: 0.4 },
                uTexture: { value: this.createCircleTexture() },
                uIntensity: { value: 1.0 }
            },
            vertexShader: `
                varying vec3 vColor;
                uniform float uTime, uSpeed;
                attribute vec3 color;
                void main() {
                    vColor = color;
                    vec3 pos = position;
                    // Move in Z direction and wrap
                    pos.z = mod(pos.z + uTime * uSpeed * 20.0 + 40.0, 80.0) - 40.0;
                    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = 40.0 / -mv.z;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                uniform sampler2D uTexture;
                uniform float uIntensity;
                void main() {
                    vec4 tex = texture2D(uTexture, gl_PointCoord);
                    if (tex.a < 0.1) discard;
                    gl_FragColor = vec4(vColor, tex.a * uIntensity);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this.particles = new THREE.Points(geometry, this.particleMaterial);
        this.particleGroup.add(this.particles);
        this.particleGroup.visible = false;
    }

    initBox() {
        // Rotating glowing wireframe cube with thick lines
        this.boxOuter = new THREE.Group();

        const outerGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3, 3, 3));
        const outerMatCore = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
        const outerMatGlow = new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending });

        this.boxOuter.add(new THREE.LineSegments(outerGeo, outerMatCore));

        // Simulating thickness with slightly scaled outer layers
        for (let i = 1; i <= 3; i++) {
            const glowMesh = new THREE.LineSegments(outerGeo, outerMatGlow);
            glowMesh.scale.setScalar(1 + (i * 0.012));
            this.boxOuter.add(glowMesh);
        }

        const innerGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2, 2, 2));
        const innerMatCore = new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending });
        const innerMatGlow = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending });

        this.boxInner = new THREE.Group();
        this.boxInner.add(new THREE.LineSegments(innerGeo, innerMatCore));

        for (let i = 1; i <= 2; i++) {
            const glowMesh = new THREE.LineSegments(innerGeo, innerMatGlow);
            glowMesh.scale.setScalar(1 + (i * 0.015));
            this.boxInner.add(glowMesh);
        }

        // Edge glow
        const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.05, 3.05, 3.05));
        const edgesMat = new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending });
        this.boxEdges = new THREE.LineSegments(edgesGeo, edgesMat);

        this.boxGroup.add(this.boxOuter);
        this.boxGroup.add(this.boxInner);
        this.boxGroup.add(this.boxEdges);
        this.boxGroup.visible = false;

        const boxInitCol = this.customColors?.["box"] || this.customColor;
        if (boxInitCol) {
            this.boxOuter.children.forEach(c => c.material.color.copy(boxInitCol));
            this.boxInner.children.forEach(c => c.material.color.copy(boxInitCol));
            if (this.boxEdges && this.boxEdges.material) this.boxEdges.material.color.copy(boxInitCol);
        }
    }

    initDragon() {
        // High-Quality Chinese Dragon Visual using InstancedMesh for segmented body
        this.dragonDummy = new THREE.Object3D();
        this.dragonLength = 80; // Number of body segments

        // 1. Dragon Body Segments (InstancedMesh)
        // Icosahedron shape looks like crystalline or sharp scales 
        const segmentGeo = new THREE.IcosahedronGeometry(0.8, 1);
        const segmentMat = new THREE.MeshBasicMaterial({
            color: 0xef4444, // Crimson Red
            wireframe: true,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending
        });

        // Inner golden glow for each segment
        const innerGeo = new THREE.IcosahedronGeometry(0.5, 1);
        const innerMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b, // Gold
            wireframe: false,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });

        this.dragonBodyInstanced = new THREE.InstancedMesh(segmentGeo, segmentMat, this.dragonLength);
        this.dragonGlowInstanced = new THREE.InstancedMesh(innerGeo, innerMat, this.dragonLength);

        // 2. Dragon Head
        const headGeo = new THREE.ConeGeometry(1.5, 3.5, 5);
        headGeo.rotateX(Math.PI / 2); // Point forward along Z
        const headMat = new THREE.MeshBasicMaterial({
            color: 0xfde047, // Bright Gold
            wireframe: true,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending
        });
        this.dragonHead = new THREE.Mesh(headGeo, headMat);

        // 3. Orbiting Pearl (Dragon's Pearl)
        this.dragonPearlGroup = new THREE.Group();
        const pearlGeo = new THREE.SphereGeometry(1.0, 16, 16);
        const pearlMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: false, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
        const pearlGlowGeo = new THREE.SphereGeometry(1.3, 16, 16);
        const pearlGlowMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending });

        this.dragonPearl = new THREE.Mesh(pearlGeo, pearlMat);
        this.dragonPearlHalo = new THREE.Mesh(pearlGlowGeo, pearlGlowMat);
        this.dragonPearlGroup.add(this.dragonPearl);
        this.dragonPearlGroup.add(this.dragonPearlHalo);

        this.dragonGroup.add(this.dragonBodyInstanced);
        this.dragonGroup.add(this.dragonGlowInstanced);
        this.dragonGroup.add(this.dragonHead);
        this.dragonGroup.add(this.dragonPearlGroup);

        this.dragonGroup.visible = false;

        const dragInitCol = this.customColors?.["dragon"] || this.customColor;
        if (dragInitCol) {
            this.updateDragonColor(dragInitCol);
        }
    }

    updateGalaxyColor(color) {
        // Sun = picked color
        if (this.galaxySunMesh) {
            this.galaxySunMesh.traverse(child => {
                if (child.isMesh && child.material) {
                    child.material.color.copy(color);
                }
            });
        }
        // Stars = complementary color (180° hue shift)
        if (this.galaxyStars && this.galaxyStars.geometry) {
            const hsl = {};
            color.getHSL(hsl);
            const compHue = (hsl.h + 0.5) % 1.0;
            const colorAttr = this.galaxyStars.geometry.getAttribute('color');
            if (colorAttr) {
                const count = colorAttr.count;
                const tc = this._tempColor;
                for (let i = 0; i < count; i++) {
                    const t = i / count;
                    // Vary lightness per star position (inner brighter, outer dimmer)
                    const l = t < 0.2 ? 0.8 : (t < 0.5 ? 0.6 : 0.4 + Math.random() * 0.15);
                    const s = 0.6 + Math.random() * 0.3;
                    tc.setHSL(compHue, s, l);
                    colorAttr.setXYZ(i, tc.r, tc.g, tc.b);
                }
                colorAttr.needsUpdate = true;
            }
        }
    }

    updateDragonColor(color) {
        if (!this.dragonBodyInstanced) return;
        this.dragonBodyInstanced.material.color.copy(color);
        this.dragonHead.material.color.copy(color);

        // Inner glow = perfect complementary color (180° hue shift)
        const hsl = {};
        color.getHSL(hsl);
        const complementHue = (hsl.h + 0.5) % 1.0; // Rotate hue 180°
        const complementColor = new THREE.Color().setHSL(complementHue, hsl.s, hsl.l);
        this.dragonGlowInstanced.material.color.copy(complementColor);
    }

    initGalaxy() {
        // Swirling galaxy with star-shaped particles and central sun
        // OPTIMIZATION: Reduce galaxy particle count
        const count = this.batterySaver ? 500 : 1500;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const colors = [];
        const sizes = [];

        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 10; // tighter spiral arms
            const radius = 2.5 + (i / count) * 20 + Math.random() * 2;
            const armOffset = (i % 4) * (Math.PI * 2 / 4); // 4 spiral arms
            const scatter = Math.max(0.5, (i / count) * 4); // more scatter at edges
            const x = Math.cos(angle + armOffset) * radius + (Math.random() - 0.5) * scatter;
            const y = (Math.random() - 0.5) * 1.5; // thin disk
            const z = Math.sin(angle + armOffset) * radius + (Math.random() - 0.5) * scatter;
            positions.push(x, y, z);

            // Color: warm white in center → blue/purple at edges
            const t = i / count;
            if (t < 0.2) {
                // Inner: warm golden-white stars
                colors.push(1.0, 0.95, 0.7);
            } else if (t < 0.5) {
                // Mid: blue-white stars
                colors.push(0.7 + Math.random() * 0.3, 0.8, 1.0);
            } else {
                // Outer: blue/purple stars
                colors.push(0.4 + Math.random() * 0.2, 0.3 + Math.random() * 0.3, 0.8 + Math.random() * 0.2);
            }

            // Varying star sizes - some bright, most dim
            sizes.push(Math.random() < 0.05 ? 0.4 + Math.random() * 0.3 : 0.08 + Math.random() * 0.15);
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

        const starTexture = this.createStarTexture();
        const material = new THREE.PointsMaterial({
            size: 0.25,
            vertexColors: true,
            map: starTexture,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            sizeAttenuation: true
        });

        this.galaxyStars = new THREE.Points(geometry, material);
        this.galaxyGroup.add(this.galaxyStars);

        // Galaxy Sun — switchable between 'sun' (flat geometric) and 'sun2' (chunky tribal cones)
        this.galaxySunStyle = this.galaxySunStyle || 'sun'; // Default to clean geometric
        this.createGalaxySun(this.galaxySunStyle);

        this.galaxyGroup.visible = false;

        // Apply custom color if already set
        // This block is removed as color updates are now handled in the render loop
        // if (this.customColor) {
        //     this.updateGalaxyColor(this.customColor);
        // }
    }

    createGalaxySun(style) {
        // Remove existing sun if any
        if (this.galaxySunMesh) {
            this.galaxyGroup.remove(this.galaxySunMesh);
            this.galaxySunMesh = null;
        }

        this.galaxySunMesh = new THREE.Group();

        const sunMaterial = new THREE.MeshBasicMaterial({
            color: 0x4aa6ff,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        const sunGeometryGroup = new THREE.Group();

        if (style === 'sun2') {
            // ── SUN 2: Chunky cone-based tribal sun (original) ──
            const coneMaterial = sunMaterial.clone();
            coneMaterial.side = THREE.FrontSide; // Cones don't need double-sided

            const ringGeo = new THREE.TorusGeometry(1.5, 0.25, 16, 64);
            sunGeometryGroup.add(new THREE.Mesh(ringGeo, coneMaterial));

            const numSpikes = 8;
            const largeSpikeGeo = new THREE.ConeGeometry(0.4, 2.7, 4);
            largeSpikeGeo.translate(0, 2.7 / 2, 0);
            const smallSpikeGeo = new THREE.ConeGeometry(0.2, 1.7, 4);
            smallSpikeGeo.translate(0, 1.7 / 2, 0);

            for (let i = 0; i < numSpikes; i++) {
                const angleLarge = (i / numSpikes) * Math.PI * 2;
                const large = new THREE.Mesh(largeSpikeGeo, coneMaterial);
                large.rotation.z = -angleLarge;
                large.position.set(Math.sin(angleLarge) * 1.5, Math.cos(angleLarge) * 1.5, 0);
                sunGeometryGroup.add(large);

                const angleSmall = angleLarge + (Math.PI / numSpikes);
                const small = new THREE.Mesh(smallSpikeGeo, coneMaterial);
                small.rotation.z = -angleSmall;
                small.position.set(Math.sin(angleSmall) * 1.5, Math.cos(angleSmall) * 1.5, 0);
                sunGeometryGroup.add(small);
            }
        } else if (style === 'sun3') {
            // ── SUN 3: Volumetric Plasma Core (Premium Upgrade) ──
            const uniforms = {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uColor: { value: sunMaterial.color },
                uBassIntt: { value: 0.0 }
            };
            this.galaxySunUniforms = uniforms; // Store to update in render loop
            
            const vShader = `
                varying vec2 vUv;
                varying vec3 vNormal;
                varying vec3 vViewPosition;
                void main() {
                    vUv = uv;
                    vNormal = normalize(normalMatrix * normal);
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    vViewPosition = -mvPosition.xyz;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `;
            // Advanced 3D Simplex noise based Plasma Shader
            const fShader = `
                uniform float uTime;
                uniform vec3 uColor;
                uniform float uBassIntt;
                varying vec2 vUv;
                varying vec3 vNormal;
                varying vec3 vViewPosition;
                
                vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
                vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
                float snoise(vec3 v){ 
                  const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
                  const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
                  vec3 i  = floor(v + dot(v, C.yyy) );
                  vec3 x0 = v - i + dot(i, C.xxx) ;
                  vec3 g = step(x0.yzx, x0.xyz);
                  vec3 l = 1.0 - g;
                  vec3 i1 = min( g.xyz, l.zxy );
                  vec3 i2 = max( g.xyz, l.zxy );
                  vec3 x1 = x0 - i1 + 1.0 * C.xxx;
                  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
                  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
                  i = mod(i, 289.0 ); 
                  vec4 p = permute( permute( permute( 
                             i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                           + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) 
                           + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
                  float n_ = 1.0/7.0;
                  vec3  ns = n_ * D.wyz - D.xzx;
                  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
                  vec4 x_ = floor(j * ns.z);
                  vec4 y_ = floor(j - 7.0 * x_ );
                  vec4 x = x_ *ns.x + ns.yyyy;
                  vec4 y = y_ *ns.x + ns.yyyy;
                  vec4 h = 1.0 - abs(x) - abs(y);
                  vec4 b0 = vec4( x.xy, y.xy );
                  vec4 b1 = vec4( x.zw, y.zw );
                  vec4 s0 = floor(b0)*2.0 + 1.0;
                  vec4 s1 = floor(b1)*2.0 + 1.0;
                  vec4 sh = -step(h, vec4(0.0));
                  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
                  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
                  vec3 p0 = vec3(a0.xy,h.x);
                  vec3 p1 = vec3(a0.zw,h.y);
                  vec3 p2 = vec3(a1.xy,h.z);
                  vec3 p3 = vec3(a1.zw,h.w);
                  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
                  p0 *= norm.x;
                  p1 *= norm.y;
                  p2 *= norm.z;
                  p3 *= norm.w;
                  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), vec4(0.0));
                  m = m * m;
                  return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
                }

                void main() {
                    vec3 normal = normalize(vNormal);
                    vec3 viewDir = normalize(vViewPosition);

                    // Multi-octave 3D sphere noise
                    vec3 spherePos = vec3(vUv * 5.0, uTime * 0.3);
                    float n = snoise(spherePos);
                    n += 0.5 * snoise(spherePos * 2.0 - vec3(0.0, 0.0, uTime * 0.5));
                    n += 0.25 * snoise(spherePos * 4.0 + vec3(uBassIntt));
                    
                    n = smoothstep(0.0, 1.0, (n * 0.5 + 0.5) + uBassIntt * 0.6);

                    // Edge Rim
                    float rim = 1.0 - max(dot(viewDir, normal), 0.0);
                    rim = smoothstep(0.5 - uBassIntt * 0.2, 1.0, rim);

                    float corona = pow(rim, 2.5);

                    vec3 coreColor = mix(vec3(1.0, 1.0, 1.0), uColor, clamp(n, 0.0, 1.0));
                    vec3 finalColor = coreColor + uColor * corona * 2.5;

                    float alpha = min(max(n * 1.5, rim * 1.2), 1.0);
                    
                    gl_FragColor = vec4(finalColor, alpha);
                }
            `;
            const coreMat = new THREE.ShaderMaterial({
                vertexShader: vShader,
                fragmentShader: fShader,
                uniforms: uniforms,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide
            });

            // The main photosphere
            const geo = new THREE.SphereGeometry(2.0, 64, 64);
            const coreMesh = new THREE.Mesh(geo, coreMat);
            sunGeometryGroup.add(coreMesh);

            // A larger, softer halo for the "Bloom"
            const haloMat = new THREE.MeshBasicMaterial({
                color: sunMaterial.color,
                transparent: true,
                opacity: 0.15,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.BackSide
            });
            const haloGeo = new THREE.SphereGeometry(3.0, 32, 32);
            sunGeometryGroup.add(new THREE.Mesh(haloGeo, haloMat));

        } else {
            // ── SUN 1: Clean flat geometric sun (SVG cursor style) ──
            // Thin ring (torus with small tube = outline look)
            const ringGeo = new THREE.TorusGeometry(1.5, 0.12, 8, 64);
            sunGeometryGroup.add(new THREE.Mesh(ringGeo, sunMaterial));

            const numSpikes = 8;

            // Large spikes: flat triangles (base 0.8, length 2.7)
            for (let i = 0; i < numSpikes; i++) {
                const angle = (i / numSpikes) * Math.PI * 2;

                // Large spike — flat triangle shape
                const largeShape = new THREE.Shape();
                largeShape.moveTo(-0.4, 0);   // left base
                largeShape.lineTo(0.4, 0);    // right base
                largeShape.lineTo(0, 2.7);    // tip
                largeShape.lineTo(-0.4, 0);
                const largeGeo = new THREE.ShapeGeometry(largeShape);
                const largeMesh = new THREE.Mesh(largeGeo, sunMaterial);
                largeMesh.rotation.z = -angle;
                largeMesh.position.set(Math.sin(angle) * 1.5, Math.cos(angle) * 1.5, 0);
                sunGeometryGroup.add(largeMesh);

                // Small spike — narrow flat triangle
                const angleSmall = angle + (Math.PI / numSpikes);
                const smallShape = new THREE.Shape();
                smallShape.moveTo(-0.2, 0);
                smallShape.lineTo(0.2, 0);
                smallShape.lineTo(0, 1.7);
                smallShape.lineTo(-0.2, 0);
                const smallGeo = new THREE.ShapeGeometry(smallShape);
                const smallMesh = new THREE.Mesh(smallGeo, sunMaterial);
                smallMesh.rotation.z = -angleSmall;
                smallMesh.position.set(Math.sin(angleSmall) * 1.5, Math.cos(angleSmall) * 1.5, 0);
                sunGeometryGroup.add(smallMesh);
            }
        }

        this.galaxySunMesh.add(sunGeometryGroup);
        this.galaxySunMesh.position.set(0, 0, 0.1);
        this.galaxyGroup.add(this.galaxySunMesh);
    }

    setGalaxySunStyle(style) {
        if (style !== 'sun' && style !== 'sun2' && style !== 'sun3') return;
        this.galaxySunStyle = style;
        // Recreate if galaxy is already initialized
        if (this.galaxyGroup && this.galaxyGroup.children.length > 0) {
            this.createGalaxySun(style);
        }
    }

    setGalaxySunRotation(axis, speed) {
        if (axis === 'x') this.sunRotationSpeedX = parseFloat(speed);
        if (axis === 'y') this.sunRotationSpeedY = parseFloat(speed);
        if (axis === 'z') this.sunRotationSpeedZ = parseFloat(speed);
    }

    createStarTexture() {
        // Cache: star texture never changes, reuse GPU upload
        if (this.textures.star) return this.textures.star;

        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const cx = size / 2;
        const cy = size / 2;

        // Draw a 4-point star shape with glow
        ctx.clearRect(0, 0, size, size);

        // Outer glow
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
        gradient.addColorStop(0.1, 'rgba(255, 255, 240, 0.8)');
        gradient.addColorStop(0.25, 'rgba(255, 255, 200, 0.3)');
        gradient.addColorStop(0.5, 'rgba(200, 200, 255, 0.1)');
        gradient.addColorStop(1, 'rgba(100, 100, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);

        // Horizontal spike
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.moveTo(0, cy - 1);
        ctx.lineTo(cx, cy - 0.5);
        ctx.lineTo(size, cy - 1);
        ctx.lineTo(size, cy + 1);
        ctx.lineTo(cx, cy + 0.5);
        ctx.lineTo(0, cy + 1);
        ctx.closePath();
        ctx.fill();

        // Vertical spike
        ctx.beginPath();
        ctx.moveTo(cx - 1, 0);
        ctx.lineTo(cx - 0.5, cy);
        ctx.lineTo(cx - 1, size);
        ctx.lineTo(cx + 1, size);
        ctx.lineTo(cx + 0.5, cy);
        ctx.lineTo(cx + 1, 0);
        ctx.closePath();
        ctx.fill();

        // Bright center dot
        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 1.0)';
        ctx.fill();

        this.textures.star = new THREE.CanvasTexture(canvas);
        return this.textures.star;
    }

    initMandala() {
        // Sacred geometry: concentric rotating rings
        this.mandalaRings = [];
        const ringColors = [0x2563eb, 0xea580c, 0x3b82f6, 0xf97316, 0xbfdbfe];

        for (let i = 0; i < 5; i++) {
            const radius = 1.2 + i * 0.8;
            const segments = 6 + i * 6; // More segments for outer rings
            const ringGeo = new THREE.RingGeometry(radius - 0.05, radius + 0.05, segments);
            const ringMat = new THREE.MeshBasicMaterial({
                color: ringColors[i],
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.4 - i * 0.05,
                blending: THREE.AdditiveBlending
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.userData = { speed: (0.01 + i * 0.005) * (i % 2 === 0 ? 1 : -1), segments };
            this.mandalaRings.push(ring);
            this.mandalaGroup.add(ring);
        }

        // Center dot
        const dotGeo = new THREE.CircleGeometry(0.3, 32);
        const dotMat = new THREE.MeshBasicMaterial({
            color: 0xf97316,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending
        });
        this.mandalaCenter = new THREE.Mesh(dotGeo, dotMat);
        this.mandalaGroup.add(this.mandalaCenter);
        this.mandalaGroup.visible = false;

        const manInitCol = this.customColors?.["mandala"];
        if (manInitCol) {
            this.mandalaRings.forEach(r => r.material.color.copy(manInitCol));
            this.mandalaCenter.material.color.copy(manInitCol);
        }
    }

    // ─────────────────────────────────────────────────────────
    //  REAL SNOWFALL — 6-pointed crystal particles with drift
    // ─────────────────────────────────────────────────────────
    createSnowflakeTexture() {
        if (this.textures.snowflake) return this.textures.snowflake;
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        const cx = size / 2, cy = size / 2;

        ctx.clearRect(0, 0, size, size);

        // Soft radial glow halo behind the crystal (Removed based on user feedback)
        // const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
        // glow.addColorStop(0, 'rgba(200,230,255,0.5)');
        // glow.addColorStop(0.4, 'rgba(180,220,255,0.15)');
        // glow.addColorStop(1, 'rgba(150,200,255,0)');
        // ctx.fillStyle = glow;
        // ctx.fillRect(0, 0, size, size);

        // Draw 6 arms of the snowflake crystal
        ctx.strokeStyle = 'rgba(220,240,255,1.0)';
        ctx.lineCap = 'round';

        for (let arm = 0; arm < 6; arm++) {
            const angle = (arm / 6) * Math.PI * 2;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);

            // Main arm
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -52);
            ctx.stroke();

            // 3 pairs of branches along the arm
            const branchDefs = [
                { d: 18, len: 14, angle: Math.PI / 4 },
                { d: 32, len: 20, angle: Math.PI / 4 },
                { d: 46, len: 10, angle: Math.PI / 5 },
            ];
            ctx.lineWidth = 2.0;
            branchDefs.forEach(({ d, len, angle: ba }) => {
                [1, -1].forEach(side => {
                    ctx.beginPath();
                    ctx.moveTo(0, -d);
                    ctx.lineTo(side * len * Math.cos(Math.PI / 2 - ba), -d - len * Math.sin(Math.PI / 2 - ba));
                    ctx.stroke();
                });
            });

            ctx.restore();
        }

        // Bright center hexagon
        ctx.beginPath();
        for (let h = 0; h < 6; h++) {
            const ha = (h / 6) * Math.PI * 2 - Math.PI / 6;
            const hx = cx + Math.cos(ha) * 5.5;
            const hy = cy + Math.sin(ha) * 5.5;
            h === 0 ? ctx.moveTo(hx, hy) : ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.fill();

        const tex = new THREE.CanvasTexture(canvas);
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        this.textures.snowflake = tex;
        return this.textures.snowflake;
    }

    createSnowflakeLogoTexture() {
        if (this.textures.snowflakeLogo) return this.textures.snowflakeLogo;
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const cx = size / 2;
        const cy = size / 2;

        // Immediate fallback MindWave lotus/MW glyph while high-res PNG loads
        ctx.clearRect(0, 0, size, size);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = '#53a6ff';
        ctx.lineWidth = 8;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        // Outer lotus petals
        [-0.75, 0, 0.75].forEach((rot) => {
            ctx.save();
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(0, 42);
            ctx.quadraticCurveTo(-36, -10, 0, -82);
            ctx.quadraticCurveTo(36, -10, 0, 42);
            ctx.stroke();
            ctx.restore();
        });
        // Inner white MW accent
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-46, 36);
        ctx.lineTo(-22, -16);
        ctx.lineTo(0, 18);
        ctx.lineTo(22, -16);
        ctx.lineTo(46, 36);
        ctx.stroke();
        ctx.restore();

        const tex = new THREE.CanvasTexture(canvas);
        tex.flipY = false; // gl_PointCoord.y = 0 is top, keep logo upright
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        this.textures.snowflakeLogo = tex;

        if (typeof Image !== 'undefined') {
            let triedFallback = false;
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const maxBox = 232;
                const iw = img.naturalWidth || img.width || maxBox;
                const ih = img.naturalHeight || img.height || maxBox;
                const scale = Math.min(maxBox / iw, maxBox / ih);
                const dw = iw * scale;
                const dh = ih * scale;
                const dx = (size - dw) / 2;
                const dy = (size - dh) / 2;
                ctx.clearRect(0, 0, size, size);
                ctx.drawImage(img, dx, dy, dw, dh);
                tex.needsUpdate = true;
                this.renderSingleFrame();
            };
            img.onerror = () => {
                if (!triedFallback) {
                    triedFallback = true;
                    img.src = './mindwave-logo-clean.png';
                }
            };
            img.src = '/mindwave-logo-clean.png';
        }

        return this.textures.snowflakeLogo;
    }

    
    // --- Tsunami Controls ---
    setTsunamiKanagawa(val) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            this.tsunamiMaterial.uniforms.uKanagawa.value = val;
        }
    }
    
    setTsunamiAmplitude(val) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            this.tsunamiMaterial.uniforms.uAmplitude.value = parseFloat(val);
        }
        if (this.tsunamiAnimState && this.tsunamiAnimState.active) {
            this.tsunamiAnimState.startAmp = parseFloat(val);
            this.tsunamiAnimState.phase = 0.0; // Reset animation
        }
    }
    setTsunamiCurl(val) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            this.tsunamiMaterial.uniforms.uCurl.value = parseFloat(val);
        }
        if (this.tsunamiAnimState && this.tsunamiAnimState.active) {
            this.tsunamiAnimState.startCurl = parseFloat(val);
            this.tsunamiAnimState.phase = 0.0; // Reset animation
        }
    }
    setTsunamiMist(val) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            this.tsunamiMaterial.uniforms.uMist.value = parseFloat(val);
        }
        
        let mistVal = parseFloat(val);
        let sunOp = Math.max(Math.min(mistVal, 1.0), 0.0);
        let moonOp = Math.max(Math.min(1.0 - (mistVal * 2.0), 1.0), 0.0); // Fades completely out when mist >= 0.5
        
        if (this.tsunamiSun && this.tsunamiSun.material) {
            this.tsunamiSun.material.opacity = sunOp;
            if (this.tsunamiSun.material.uniforms && this.tsunamiSun.material.uniforms.uMist) {
                this.tsunamiSun.material.uniforms.uMist.value = mistVal;
            }
        }
        if (this.tsunamiMoon && this.tsunamiMoon.material && this.tsunamiMoon.material.uniforms) {
            this.tsunamiMoon.material.uniforms.uOpacity.value = moonOp;
        }
    }
    setTsunamiMoonPhase(val) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            if(this.tsunamiMaterial.uniforms.uMoonPhase) this.tsunamiMaterial.uniforms.uMoonPhase.value = parseFloat(val);
        }
        if (this.tsunamiMoon && this.tsunamiMoon.material && this.tsunamiMoon.material.uniforms) {
            this.tsunamiMoon.material.uniforms.uMoonPhase.value = parseFloat(val);
        }
    }
    setTsunamiStyle(val) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            this.tsunamiMaterial.uniforms.uStyle.value = parseFloat(val);
        }
    }
    setTsunamiReactivity(val) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            this.tsunamiMaterial.uniforms.uReactivity.value = parseFloat(val);
        }
    }
    setTsunamiLoop(isLooping) {
        if (this.tsunamiMaterial && this.tsunamiMaterial.uniforms) {
            this.tsunamiMaterial.uniforms.uLoopActive.value = isLooping ? 1.0 : 0.0;
        }
        
        if (!this.tsunamiAnimState) {
            this.tsunamiAnimState = { active: false, phase: 0.0, startAmp: 1.0, startCurl: 1.0 };
        }
        this.tsunamiAnimState.active = isLooping;
        if (isLooping) {
            this.tsunamiAnimState.phase = 0.0;
            this.tsunamiAnimState.startAmp = this.tsunamiMaterial ? this.tsunamiMaterial.uniforms.uAmplitude.value : 1.0;
            this.tsunamiAnimState.startCurl = this.tsunamiMaterial ? this.tsunamiMaterial.uniforms.uCurl.value : 1.0;
        }
    }
    initTsunami() {
        if (!this.tsunamiGroup) return;
        this.tsunamiGroup.clear();

        // Increased width to 4000 and shifted to the right to simulate an infinite flat ocean off-canvas.
        const geometry = new THREE.PlaneGeometry(4000, 250, 1500, 300);
        geometry.translate(1500, 0, 0); // Shift right so left side matches old layout but right side extends infinitely

        
        const uniforms = {
            uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
            uNormBass: { value: 0 },
            uColor: { value: new THREE.Color(0x0bd3d3) },
            uHasCustomColor: { value: 0.0 },
            uSecondaryColor: { value: new THREE.Color(0x006994) },
            uDeepColor: { value: new THREE.Color(0x005bb5) },
            uFoamColor: { value: new THREE.Color(0xffffff) },
            uSunColor: { value: new THREE.Color(0xffe599) },
            uAmplitude: { value: 2.2 },
            uCurl: { value: 2.4 },
            uMist: { value: 1.0 },
            uMoonPhase: { value: 0.0 },
            uStyle: { value: 1.0 },
            uReactivity: { value: 2.0 },
            uLoopActive: { value: 0.0 },
            uKanagawa: { value: 0.0 },
            uWaveOffset: { value: 0.0 }
        };
        
        const vertexShader = `
            varying vec2 vUv;
            varying float vElevation;
            varying vec3 vViewPosition;
            varying vec3 vWorldPosition;
            varying float vFoamFactor;
            varying float vStyle;
            varying float vPhaseWashout;
            varying float vWaveX;
            
            uniform float uTime;
            uniform float uNormBass;
            uniform float uAmplitude;
            uniform float uCurl;
            uniform float uReactivity;
            uniform float uLoopActive;
            uniform float uLoopTime;
            uniform float uStyle;
            uniform float uWaveOffset;
            uniform float uKanagawa;
            
            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
            float snoise(vec2 v) {
                const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
                vec2 i  = floor(v + dot(v, C.yy) );
                vec2 x0 = v -   i + dot(i, C.xx);
                vec2 i1; i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
                i = mod289(i);
                vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
                vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
                m = m*m ; m = m*m ;
                vec3 x = 2.0 * fract(p * C.www) - 1.0;
                vec3 h = abs(x) - 0.5;
                vec3 ox = floor(x + 0.5);
                vec3 a0 = x - ox;
                m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
                vec3 g; g.x  = a0.x  * x0.x  + h.x  * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                return 130.0 * dot(m, g);
            }

            void main() {
                vUv = uv;
                vStyle = uStyle;
                vec3 pos = position;
                float time = uTime * 1.5;
                vPhaseWashout = 0.0;
                
                float react = max(uNormBass * 10.0 * uReactivity, snoise(vec2(time * 0.5)) * uReactivity * 0.2); 
                
                // --- LIFECYCLE LOGIC ---
                float activeAmp = uAmplitude;
                float targetCurl = pow(uCurl / 4.0, 4.0) * 4.0; 
                float activeCurl = targetCurl;
                float phase = 0.0;
                
                // Base coordinate for the wave sweeping across.
                // We add uWaveOffset so the JS can physically pan the wave from left to right!
                // Reduced pos.y slant to 0.1 so the pipeline stays centered on the camera in the distance!
                float waveX = pos.x + (pos.y * 0.1) + 20.0 - uWaveOffset;
                vWaveX = waveX; 
                
                // --- WAVE ENVELOPE (Shape & Height) ---
                // Massive base height
                float baseHeight = 60.0 * activeAmp * (1.0 + react * 0.3);
                
                // Asymmetric bell curve to give the wave a thick back and steep front
                float envelope = 0.0;
                if (waveX < 0.0) {
                    envelope = exp(-pow(waveX * 0.012, 2.0)); // Back of wave slope
                } else {
                    envelope = exp(-pow(waveX * 0.04, 2.0)); // Front cliff
                }
                
                // Apply base height
                pos.z += baseHeight * envelope; 
                
                // Chaos (subtle surface variation)
                // RUSHING NOISE to simulate high speed surfing!
                float noiseDisp = 0.0;
                if (envelope > 0.01) {
                    float noiseSpeed1 = mix(0.5, 3.0, uLoopActive);
                    float noiseSpeed2 = mix(0.5, 4.0, uLoopActive);
                    float chaos = snoise(pos.xy * 0.1 + vec2(time * noiseSpeed1, time * noiseSpeed2));
                    noiseDisp = (chaos * 20.0 * react * envelope); 
                }
                
                // Save the original, uncurled, un-noised Z height for coloring and foam
                float originalZ = pos.z + noiseDisp;
                
                // --- TRUE SURFING BARREL CURL ---
                // Start the curl higher up so the wave has a solid, heavy base wall
                float curlStartHeight = 25.0; 
                if (pos.z > curlStartHeight) {
                    float h = pos.z - curlStartHeight; 
                    // Dynamic max height prevents the wave from breaking into a straight line at high amplitudes
                    float currentMaxH = max(10.0, baseHeight - curlStartHeight);
                    float normH = clamp(h / currentMaxH, 0.0, 1.0); 
                    
                    float normalizedCurl = clamp(activeCurl / 4.0, 0.0, 1.0);
                    
                    // The curl envelope is shifted FORWARD (positive waveX) so the front cliff curls heavily to form the lip,
                    // but the back of the wave remains a solid, mostly uncurled slope.
                    // This prevents the mesh from self-intersecting and trapping the camera in the unfilled geometry!
                    float curlEnvelope = exp(-pow((waveX - 12.0) * 0.04, 2.0)); 
                    
                    // Wrap the curl to exactly 190 degrees (1.05 PI) so the lip completes the barrel and touches the water
                    float bendAngle = pow(normH, 1.2) * 3.14159 * 1.05 * normalizedCurl * curlEnvelope; 
                    
                    // Massive forward throw, scaled to the dynamic height to prevent the huge lip from intersecting itself
                    float heightScale = currentMaxH / 35.0;
                    float forwardThrow = pow(normH, 2.0) * 40.0 * heightScale * normalizedCurl * curlEnvelope;
                    
                    // Constant radius to maintain a clean C-shape overhang and preserve wave height
                    float radius = h;
                    
                    float originalX = pos.x;
                    
                    // x shift = forward throw + circular arc
                    // z shift = circular arc
                    pos.x = originalX + forwardThrow + sin(bendAngle) * radius * 1.5;
                    pos.z = curlStartHeight + cos(bendAngle) * radius;
                }
                
                // Add the rippling noise AFTER the physics calculation so it doesn't cause vertices to slide horizontally and tear!
                pos.z += noiseDisp;
                
                // Pass the original, uncurled Z height so color and foam track the physical lip of the wave!
                vElevation = originalZ;
                
                float foamNoise = snoise(pos.xy * 0.2 - vec2(time));
                vFoamFactor = smoothstep(baseHeight * 0.5, baseHeight, originalZ) + foamNoise * 0.3;
                
                vec4 worldPos = modelMatrix * vec4(pos, 1.0);
                vWorldPosition = worldPos.xyz;
                
                vec4 mvPosition = viewMatrix * worldPos;
                vViewPosition = -mvPosition.xyz;
                
                gl_Position = projectionMatrix * mvPosition;
            }
        `;
        
        const fragmentShader = `
            varying vec2 vUv;
            varying float vElevation;
            varying vec3 vViewPosition;
            varying vec3 vWorldPosition;
            varying float vFoamFactor;
            varying float vStyle;
            varying float vPhaseWashout;
            varying float vWaveX;
            
            uniform vec3 uColor;
            uniform vec3 uSecondaryColor;
            uniform vec3 uDeepColor;
            uniform vec3 uFoamColor;
            uniform vec3 uSunColor;
            uniform float uNormBass;
            uniform float uTime;
            uniform float uMist;
            uniform float uReactivity;
            uniform float uLoopActive;
            uniform float uLoopTime;
            uniform float uKanagawa;
            uniform float uHasCustomColor;
            uniform float uWaveOffset;

            vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            float mod289(float x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            float permute(float x) { return mod289(((x*34.0)+1.0)*x); }
            vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
            vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
            
            float snoise(vec2 v) {
                const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
                vec2 i  = floor(v + dot(v, C.yy) );
                vec2 x0 = v -   i + dot(i, C.xx);
                vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                vec4 x12 = x0.xyxy + C.xxzz;
                x12.xy -= i1;
                i = mod289(i);
                vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
                vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
                m = m*m; m = m*m;
                vec3 x = 2.0 * fract(p * C.www) - 1.0;
                vec3 h = abs(x) - 0.5;
                vec3 ox = floor(x + 0.5);
                vec3 a0 = x - ox;
                m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
                vec3 g; g.x  = a0.x  * x0.x  + h.x  * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                return 130.0 * dot(m, g);
            }

            void main() {
                // Base colors
                vec3 baseColor = uColor;
                vec3 secColor = uSecondaryColor;
                vec3 deepColor = uDeepColor;
                vec3 foamColor = uFoamColor;
                
                if (uKanagawa > 0.5) {
                    if (uHasCustomColor > 0.5) {
                        // Inherit custom color directly but build depth for the Kanagawa aesthetic
                        baseColor = uColor;
                        secColor = uColor * 0.5;
                        deepColor = uColor * 0.15;
                        foamColor = mix(vec3(0.96, 0.96, 0.92), uColor, 0.2); // Mostly bone white, slightly tinted
                    } else {
                        // Default classic Kanagawa blues
                        deepColor = vec3(0.0, 0.08, 0.35); // Pure deep Navy/Prussian Blue
                        secColor = vec3(0.17, 0.42, 0.77); // Indigo/teal
                        baseColor = vec3(0.65, 0.8, 0.95); // Light blue
                        foamColor = vec3(0.96, 0.96, 0.92); // Bone white foam
                    }
                } else {
                    if (uHasCustomColor > 0.5) {
                        baseColor = uColor;
                        secColor = uColor * 0.6;
                        deepColor = uColor * 0.25;
                    }
                }

                // Color Mapping - PERMANENT Buttery Smooth Gradients
                float midWeight = smoothstep(2.0, 15.0, vElevation);
                float highWeight = smoothstep(12.0, 35.0, vElevation);
                
                vec3 waterColor = mix(deepColor, secColor, midWeight);
                waterColor = mix(waterColor, baseColor, highWeight);
                
                if (uKanagawa > 0.5) {
                    // Woodblock Striations (Hard-edged, hand-drawn contour lines)
                    float striationNoise = sin(vElevation * 1.2 + vWorldPosition.x * 0.2);
                    float breakups = snoise(vWorldPosition.xy * 0.08) * 0.8;
                    
                    // Tight step for the hard-edged woodblock print style
                    float striationMask = step(0.85, striationNoise + breakups);
                    
                    // Iconic Kanagawa light blue contour lines
                    vec3 stripeColor = vec3(0.65, 0.8, 0.95); 
                    
                    // Only apply striations on the raised wave, leave flat ocean smooth
                    float elevationMask = smoothstep(5.0, 15.0, vElevation);
                    striationMask *= elevationMask;
                    
                    waterColor = mix(waterColor, stripeColor, striationMask);
                }
                
                // Graphic Foam Claws - isolated strictly to elevation > 10.0
                float foamThr = 0.5 - (max(uNormBass, 0.05) * uReactivity * 0.5);
                float foamFac = vFoamFactor;
                
                if (uKanagawa > 0.5) {
                    // NUMBER OF FINGERS scales with reactivity
                    float numFingers = 8.0 + (uReactivity * max(0.1, uNormBass) * 45.0);
                    
                    // Elevation mapped from 25 (bottom of claws) to 50 (top crest)
                    float elevationFactor = clamp((vElevation - 25.0) / 25.0, 0.0, 1.0);
                    
                    // Curve the fingers strongly forward to mimic the Kanagawa hook
                    // As elevation goes down, the distortion increases, bending the finger into a 'C' shape
                    float hookDistortion = (50.0 - vElevation) * 0.6 + sin(vElevation * 0.4) * 2.0;
                    
                    // Base repeating wave for the distinct fingers
                    float baseFingers = sin((vWorldPosition.y + hookDistortion) * numFingers * 0.06);
                    
                    // High-frequency noise to give it the jagged, hand-drawn woodblock edge
                    float jaggedNoise = snoise(vWorldPosition.xy * 0.5 - vec2(uTime * 1.5)) * 0.6 + snoise(vWorldPosition.xy * 1.5) * 0.3;
                    
                    // Combine the shape
                    float clawShape = baseFingers + jaggedNoise;
                    
                    // The threshold dictates thickness.
                    // At the crest (elevationFactor = 1.0), threshold is low (-0.5), making it a solid block of white foam.
                    // As it reaches down (elevationFactor = 0.0), threshold is high (1.3), tapering the foam into sharp, thin claws.
                    float threshold = mix(1.3, -0.5, elevationFactor);
                    
                    // Hard step for the woodblock print aesthetic
                    float clawIntensity = step(threshold, clawShape);
                    
                    // Add the iconic Kanagawa floating foam droplets breaking off the claws
                    float dropletNoise = snoise(vWorldPosition.xy * 0.8 - vec2(uTime * 2.0));
                    float dropletMask = step(0.85, dropletNoise);
                    
                    // Combine claws and droplets, isolating them to the top half of the wave
                    float finalKanagawaFoam = clamp(clawIntensity + dropletMask, 0.0, 1.0) * step(25.0, vElevation);
                    
                    foamFac += finalKanagawaFoam * 5.0; // Force to pure foam
                }
                
                float isFoam = step(foamThr, foamFac);
                float floorMask = smoothstep(10.0, 15.0, vElevation);
                isFoam *= floorMask;
                vec3 finalColor = mix(waterColor, foamColor, isFoam);
                
                // STYLIZATION: Synthwave / Holographic Grid (Applies to ALL waves!)
                if (vStyle > 0.01) {
                    // Create a sharp geometric grid on the water surface
                    vec2 gridUV = vWorldPosition.xy * 0.3;
                    
                    // Warp the grid slightly along the elevation to make it curve with the barrel!
                    gridUV.x += sin(vElevation * 0.15) * 1.5;
                    
                    float gridX = abs(fract(gridUV.x) - 0.5) * 2.0;
                    float gridY = abs(fract(gridUV.y) - 0.5) * 2.0;
                    
                    // Grid lines become sharper and brighter as stylization increases
                    float lineThickness = mix(0.9, 0.96, vStyle);
                    float gridMask = step(lineThickness, max(gridX, gridY));
                    
                    // Fade the grid out ONLY on the thick foam, let it wrap the entire water body (barrel included!)
                    gridMask *= (1.0 - isFoam);
                    
                    // Vibrant glowing grid lines matching the secondary theme color
                    vec3 gridColor = uSecondaryColor * 1.5;
                    finalColor = mix(finalColor, gridColor, gridMask * vStyle);
                    
                    // Darken the entire water base slightly to make the grid pop!
                    finalColor = mix(finalColor, finalColor * 0.5, vStyle * 0.5 * (1.0 - isFoam));
                }
                
                // Loop Washout
                if (vPhaseWashout > 0.01) {
                    finalColor = mix(finalColor, uFoamColor, vPhaseWashout * 0.8);
                }
                
                // Sun & Glare (uMist slider repurposed as Sun Reflection)
                float alpha = 1.0;
                // GLOSS AND GLARE (SUN OR MOON)
                vec3 lightSourcePos = vec3(-50.0, 200.0, 40.0);
                vec3 lightDir = normalize(lightSourcePos - vWorldPosition);
                vec3 viewDir = normalize(vViewPosition);
                
                vec3 normal = vec3(0.0, 0.0, 1.0);
                
                float ripSpeed1 = mix(0.0, 4.0, uLoopActive);
                float ripSpeed2 = mix(2.0, 6.0, uLoopActive);
                float rippleX = (vWorldPosition.x * 0.1) - (uTime * ripSpeed1);
                float rippleY = (vWorldPosition.y * 0.1) - (uTime * ripSpeed2);
                float ripple = sin(rippleX) * cos(rippleY);
                
                normal.x += ripple * 0.2;
                normal.y += ripple * 0.2;
                normal = normalize(normal);
                
                vec3 halfVector = normalize(lightDir + viewDir);
                float spec = pow(max(dot(normal, halfVector), 0.0), 64.0); // Shininess
                
                // --- SUN GLARE ---
                vec3 visibleSunPos = vec3(100.0, 30.0, -180.0);
                float sunDist = length(vWorldPosition - visibleSunPos);
                float sunCore = 1.0 - smoothstep(32.0, 40.0, sunDist);
                float sunGlow = 1.0 - smoothstep(40.0, 160.0, sunDist);
                vec3 sunColor = uSunColor; // Dynamically colored sun
                
                float sunMixIntensity = max(sunCore, sunGlow * 0.5) * 0.33;
                float sunSpec = spec * 0.66 * smoothstep(-20.0, 10.0, vElevation);
                
                // --- MOONLIGHT SPARKLES ---
                float moonSpecAmount = pow(max(dot(normal, halfVector), 0.0), 64.0);
                float broadCone = pow(max(dot(normal, halfVector), 0.0), 4.0); // Broad illumination
                
                // Gentle, smooth noise for subtle water glints instead of chaotic white noise
                // IMPORTANT: We use .xz here so the noise maps to the flat ocean surface without stretching into "lasers"
                vec2 sparkleUV = vWorldPosition.xz * 1.5 - vec2(0.0, uTime * 0.2);
                float sparkleNoise = snoise(sparkleUV);
                
                // Only keep the absolute highest peaks for a soft, sparse glint (smaller number and size)
                float sparkles = smoothstep(0.96, 1.0, sparkleNoise);
                vec3 moonColor = vec3(0.8, 0.95, 1.0); // Bright silver/blue moon
                
                // Less intense, softer sparkles
                float moonSpec = (moonSpecAmount * 0.4 + sparkles * broadCone * 2.0) * smoothstep(-20.0, 10.0, vElevation);
                
                // Use uMist directly as a multiplier for Sun Reflection (scales 0.0 to 3.0)
                float sunWeight = uMist;
                float moonWeight = max(0.0, 1.0 - uMist * 1.5); // Fades completely as sun gets stronger
                
                // Apply ONLY sun ambient to water (leave wave base color alone for the moon per user request!)
                finalColor = mix(finalColor, sunColor, sunMixIntensity * sunWeight);
                
                float glareMix = (sunSpec * sunWeight) + (moonSpec * moonWeight);
                vec3 glareColor = mix(moonColor, sunColor, sunWeight);
                
                // Don't add glare on the foam
                glareMix *= (1.0 - isFoam);
                finalColor += glareColor * glareMix;
                
                gl_FragColor = vec4(finalColor, alpha);
            }
        `;
        
        const material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            wireframe: false
        });
        
        this.tsunamiMaterial = material;
        
        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        
        // Adjust framing so camera is looking DOWN the barrel.
        // The wave now sweeps across X dynamically.
        // We set Z = -50, so the 200-unit deep wave spans World Z from +50 to -150, enveloping the camera at Z=5.
        // We set Y = -40 to lower the floor, giving the wave towering height over the camera.
        mesh.position.y = -40;
        mesh.position.z = -50;
        mesh.position.x = 0;
        mesh.frustumCulled = false; // Prevent clipping due to massive vertex displacement
        
        this.tsunamiGroup.add(mesh);
        
        // PHYSICAL SUN (In the sky - Cursor Style SVG)
        const svgString = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">
            <g>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(0,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(45,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(90,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(135,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(180,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(225,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(270,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="#ffffff" transform="rotate(315,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(22.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(67.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(112.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(157.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(202.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(247.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(292.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="#ffffff" transform="rotate(337.5,50,50)"/>
                <circle cx="50" cy="50" r="15" fill="none" stroke="#ffffff" stroke-width="5"/>
            </g>
        </svg>`;
        
        const svgData = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString);
        const texture = new THREE.TextureLoader().load(svgData);
        
        const sunMat = new THREE.SpriteMaterial({
            map: texture,
            color: 0xffffff,
            transparent: true,
            depthWrite: false,
            fog: false // don't let THREE.js fog hide it
        });
        
        this.tsunamiSun = new THREE.Sprite(sunMat);
        this.tsunamiSun.scale.set(60, 60, 1);
        this.tsunamiSun.position.set(70, 50, -120);
        this.tsunamiSun.material.uniforms = { uMist: { value: 1.0 } };
        this.tsunamiGroup.add(this.tsunamiSun);

        // PHYSICAL MOON (Dynamic ShaderBody)
        const moonVert = `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `;
        const moonFrag = `
            varying vec2 vUv;
            uniform float uMoonPhase;
            uniform float uOpacity;
            
            float circleSDF(vec2 p, float r) {
                return length(p) - r;
            }
            
            void main() {
                if (uOpacity <= 0.0) discard;
                
                vec2 uv = vUv * 2.0 - 1.0;
                float d = circleSDF(uv, 0.5);
                
                // 3D Sphere lighting for realistic phases
                float z = sqrt(max(0.0, 0.5*0.5 - dot(uv, uv)));
                vec3 normal = normalize(vec3(uv, z));
                
                float moonAlpha = smoothstep(0.02, -0.02, d);
                
                // Light direction based on phase
                float anglePhase = uMoonPhase * 3.14159; 
                vec3 lightDir = normalize(vec3(sin(anglePhase), 0.0, -cos(anglePhase)));
                float diff = max(dot(normal, lightDir), 0.0);
                
                // Simple crater noise
                float n = fract(sin(dot(uv * 15.0, vec2(12.9898, 78.233))) * 43758.5453) * 0.15;
                vec3 moonBase = vec3(0.8, 0.85, 0.9);
                vec3 litMoon = moonBase * (diff - n) * 1.2;
                
                // Eclipse aura
                float eclipseAura = 0.0;
                if (uMoonPhase < 0.1) {
                    eclipseAura = exp(-max(0.0, d) * 8.0) * (1.0 - (uMoonPhase * 10.0));
                }
                
                vec3 finalMoon = litMoon * moonAlpha;
                finalMoon += vec3(0.8, 0.9, 1.0) * eclipseAura;
                
                gl_FragColor = vec4(finalMoon, max(moonAlpha, eclipseAura) * uOpacity);
            }
        `;
        
        const moonMat = new THREE.ShaderMaterial({
            vertexShader: moonVert,
            fragmentShader: moonFrag,
            uniforms: {
                uMoonPhase: { value: 1.0 },
                uOpacity: { value: 0.0 }
            },
            transparent: true,
            depthWrite: false
        });
        
        const moonGeo = new THREE.PlaneGeometry(100, 100);
        this.tsunamiMoon = new THREE.Mesh(moonGeo, moonMat);
        this.tsunamiMoon.position.set(70, 50, -120);
        this.tsunamiGroup.add(this.tsunamiMoon);
    }














    initSnowflake() {
        // Clear group
        while (this.snowflakeGroup.children.length > 0) {
            const c = this.snowflakeGroup.children[0];
            this.snowflakeGroup.remove(c);
            if (c.geometry) c.geometry.dispose();
            if (c.material) c.material.dispose();
        }
        this._snowData = null;

        const count = this.snowCount || 200;
        const positions  = new Float32Array(count * 3);
        const sizes      = new Float32Array(count);
        const opacities  = new Float32Array(count);
        const phases     = new Float32Array(count);
        const speeds     = new Float32Array(count);
        const drifts     = new Float32Array(count);
        const driftFreqs = new Float32Array(count);
        const spinSpeeds = new Float32Array(count);
        const spinPhases = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            // Scatter across a wide area, full depth range for parallax
            positions[i3]     = (Math.random() - 0.5) * 80;
            positions[i3 + 1] = (Math.random() - 0.5) * 60;   // start anywhere vertically
            positions[i3 + 2] = -40 + Math.random() * 35;      // Range -40 to -5 (Always in front of camera at z=5)

            // Snowflakes further back are smaller and dimmer
            const depth = (positions[i3 + 2] + 40) / 35; // 0=far, 1=near
            sizes[i]    = 3.5 + depth * 9.5;                // 3.5..13.0
            opacities[i] = 0.5 + depth * 0.5;           // 0.5..1.0

            phases[i]     = Math.random() * Math.PI * 2;
            speeds[i]     = 0.015 + Math.random() * 0.04 + depth * 0.03; // near=faster
            drifts[i]     = 0.01 + Math.random() * 0.02;
            driftFreqs[i] = 0.4 + Math.random() * 0.8;
            spinSpeeds[i] = 1.5 + Math.random() * 3.0;
            spinPhases[i] = Math.random() * Math.PI * 2;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('aSize',      new THREE.BufferAttribute(sizes, 1));
        geo.setAttribute('aOpacity',   new THREE.BufferAttribute(opacities, 1));
        geo.setAttribute('aSpinSpeed', new THREE.BufferAttribute(spinSpeeds, 1));
        geo.setAttribute('aSpinPhase', new THREE.BufferAttribute(spinPhases, 1));

        const useLogo = this.snowShape === 'logo';
        const sfTex = useLogo ? this.createSnowflakeLogoTexture() : this.createSnowflakeTexture();
        const initialSnowColor = this.snowColorOverride
            ? this.snowColorOverride.clone()
            : (this.customColor ? this.customColor.clone() : new THREE.Color(0xa5f3eb));

        const mat = new THREE.ShaderMaterial({
            uniforms: {
                uTexture:        { value: sfTex },
                uColor:          { value: initialSnowColor },
                uIntensity:      { value: 0 },
                uSizeMultiplier: { value: this.snowSizeOverride !== undefined ? this.snowSizeOverride : 0.3 },
                uSpinRate:       { value: this.snowSpinRate !== undefined ? this.snowSpinRate : 1.0 },
                uGlowAmount:     { value: this.snowGlowAmount !== undefined ? this.snowGlowAmount : 0.5 },
                uUseTextureColor:{ value: useLogo ? 1.0 : 0.0 },
                uHasCustomColor: { value: this.snowColorOverride ? 1.0 : 0.0 },
                uTime:           { value: 0 },
            },
            vertexShader: `
                attribute float aSize;
                attribute float aOpacity;
                attribute float aSpinSpeed;
                attribute float aSpinPhase;
                uniform float uSizeMultiplier;
                uniform float uSpinRate;
                uniform float uTime;
                varying float vOpacity;
                varying float vSpinAngle;
                void main() {
                    vOpacity = aOpacity;
                    vSpinAngle = uTime * aSpinSpeed * uSpinRate + aSpinPhase;
                    vec4 mv = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = max(8.0, aSize * uSizeMultiplier * (300.0 / -mv.z));
                }
            `,
            fragmentShader: `
                uniform sampler2D uTexture;
                uniform vec3 uColor;
                uniform float uIntensity;
                uniform float uGlowAmount;
                uniform float uUseTextureColor;
                uniform float uHasCustomColor;
                varying float vOpacity;
                varying float vSpinAngle;
                void main() {
                    vec2 uv = gl_PointCoord - vec2(0.5);
                    float cosY = cos(vSpinAngle);
                    if (abs(cosY) < 0.04) discard;
                    uv.x /= cosY;
                    if (abs(uv.x) > 0.5) discard;
                    vec4 tex = texture2D(uTexture, uv + vec2(0.5));
                    if (tex.a < 0.02) discard;
                    vec3 crystalCol = mix(vec3(1.0), uColor, 0.25);
                    vec3 logoTint = uHasCustomColor > 0.5
                        ? mix(tex.rgb, tex.rgb * uColor * 1.15, 0.65)
                        : mix(tex.rgb, tex.rgb * uColor, 0.12);
                    vec3 baseCol = mix(crystalCol, logoTint, uUseTextureColor);
                    float glowAlpha = tex.a * vOpacity * (0.85 + uGlowAmount * 0.4);
                    vec3 finalCol = baseCol * (1.0 + uGlowAmount * uIntensity * 0.8);
                    gl_FragColor = vec4(finalCol, clamp(glowAlpha, 0.0, 1.0));
                }
            `,
            transparent: true,
            depthWrite:  false,
            blending:    THREE.NormalBlending,
        });

        const points = new THREE.Points(geo, mat);
        points.renderOrder = 10;
        this.snowflakeGroup.renderOrder = 10;
        this.snowflakeGroup.add(points);

        // Store animation data for the render loop
        this._snowData = {
            count, positions, phases, speeds, drifts, driftFreqs,
            points, material: mat,
            spinMeshes: [], spinSpeeds: []
        };

        console.log(`[Viz] ${useLogo ? '🪷 MindWave logo' : '❄️ Real snowfall'} initialized —`, count, 'particles');
    }

    setSnowShape(shape) {
        const normalized = (shape === 'logo' || shape === 'mindwave') ? 'logo' : 'snowflake';
        this.snowShape = normalized;
        if (this._snowData?.material?.uniforms) {
            const useLogo = normalized === 'logo';
            const nextTex = useLogo ? this.createSnowflakeLogoTexture() : this.createSnowflakeTexture();
            this._snowData.material.uniforms.uTexture.value = nextTex;
            if (this._snowData.material.uniforms.uUseTextureColor) {
                this._snowData.material.uniforms.uUseTextureColor.value = useLogo ? 1.0 : 0.0;
            }
            this._snowData.material.needsUpdate = true;
            this.renderSingleFrame();
        }
        console.log('[Viz] Snow Shape Override:', this.snowShape);
    }

    getSnowShape() {
        return this.snowShape || 'snowflake';
    }

    setSnowSize(mult) {
        const parsed = Number(mult);
        this.snowSizeOverride = Number.isFinite(parsed) ? Math.max(0.1, Math.min(4.0, parsed)) : 0.3;
        if (this._snowData?.material) {
            this._snowData.material.uniforms.uSizeMultiplier.value = this.snowSizeOverride;
            console.log('[Viz] Snow Size Override:', this.snowSizeOverride);
        }
    }

    setSnowSpinRate(rate) {
        const parsed = Number(rate);
        this.snowSpinRate = Number.isFinite(parsed) ? Math.max(0.0, Math.min(10.0, parsed)) : 1.0;
        if (this._snowData?.material?.uniforms?.uSpinRate) {
            this._snowData.material.uniforms.uSpinRate.value = this.snowSpinRate;
        }
        console.log('[Viz] Snow Spin Rate Override:', this.snowSpinRate);
    }

    setSnowCount(count) {
        this.snowCount = parseInt(count, 10) || 200;
        if (this.snowflakeGroup && this.snowflakeGroup.visible) {
            this.initSnowflake();
        }
        console.log('[Viz] Snow Count Override:', this.snowCount);
    }

    setSnowDrift(mult) {
        const parsed = Number(mult);
        this.snowDriftMultiplier = Number.isFinite(parsed) ? Math.max(0.0, parsed) : 1.0;
        console.log('[Viz] Snow Drift Override:', this.snowDriftMultiplier);
    }

    setSnowGlow(amount) {
        const parsed = Number(amount);
        this.snowGlowAmount = Number.isFinite(parsed) ? Math.max(0.0, Math.min(1.0, parsed)) : 0.5;
        if (this._snowData?.material?.uniforms?.uGlowAmount) {
            this._snowData.material.uniforms.uGlowAmount.value = this.snowGlowAmount;
            console.log('[Viz] Snow Glow Override:', this.snowGlowAmount);
        }
    }

    setSnowColor(hex) {
        this.snowColorOverride = new THREE.Color(hex);
        if (this._snowData?.material?.uniforms?.uColor) {
            this._snowData.material.uniforms.uColor.value.set(hex);
            if (this._snowData.material.uniforms.uHasCustomColor) {
                this._snowData.material.uniforms.uHasCustomColor.value = 1.0;
            }
            console.log('[Viz] Snow Color Override:', hex);
        }
    }


    // ═══════════════════════════════════════════════════════════════
    // CYMATICS ENGINE — GUTTED FOR COMPLETE REBUILD
    // All old patterns, shaders, and methods have been deleted.
    // ═══════════════════════════════════════════════════════════════

















    initLava() {
        this.lavaBlobs = [];
        const blobCount = 16;
        this.lavaUniforms = {
            uBlobs: { value: [] },
            uColor: { value: new THREE.Color(state.visualColors?.lava || 0xff6600) },
            uSecondaryColor: { value: new THREE.Color(0xffaa00) },
            uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
            uIntensity: { value: 0 },
            uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
        };

        for (let i = 0; i < blobCount; i++) {
            this.lavaUniforms.uBlobs.value.push(new THREE.Vector4(0, -100, 0, 0));
        }

        const material = new THREE.ShaderMaterial({
            uniforms: this.lavaUniforms,
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                uniform vec4 uBlobs[16];
                uniform vec3 uColor;
                uniform vec3 uSecondaryColor;
                uniform float uTime;
                uniform float uIntensity;

                void main() {
                    // Center UV coordinates (-1 to 1) and extend bounds
                    // The plane is large, so vUv spans the entire background.
                    vec2 uv = (vUv - 0.5) * 50.0; // scale up to coordinate space of physics (-25 to +25)

                    float sum = 0.0;
                    vec2 grad = vec2(0.0);

                    // Compute Metaball density and gradient (pseudo-normals)
                    for(int i = 0; i < 16; i++) {
                        vec2 pos = uBlobs[i].xy;
                        float radius = uBlobs[i].w * 1.5; // Scale up impact
                        if(radius < 0.1) continue;

                        vec2 d = uv - pos;
                        float distSq = dot(d, d) + 0.1; // avoid divide by zero
                        float density = (radius * radius) / distSq;
                        sum += density;
                        
                        // Accumulate gradient for fake 3D normal
                        grad -= d * (2.0 * density / distSq);
                    }

                    // Threshold and smoothing
                    float threshold = 1.0;
                    // Outer glow / smoothing band
                    float f = smoothstep(threshold - 0.4, threshold + 0.1, sum);
                    
                    if (f <= 0.0) {
                        gl_FragColor = vec4(0.0);
                        return;
                    }

                    // Fake 3D Normal from gradient
                    vec3 normal = normalize(vec3(grad * 1.5, 1.0));
                    
                    // Height-based temperature mapping
                    float yNorm = clamp((uv.y + 15.0) / 30.0, 0.0, 1.0);
                    vec3 baseCol = mix(uSecondaryColor, uColor, yNorm);

                    // Lighting
                    vec3 lightDir = normalize(vec3(0.5, 0.8, 1.0));
                    vec3 viewDir = vec3(0.0, 0.0, 1.0);
                    vec3 halfDir = normalize(lightDir + viewDir);

                    float diff = max(dot(normal, lightDir), 0.0);
                    float spec = pow(max(dot(normal, halfDir), 0.0), 32.0);
                    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 4.0);

                    // Color combination
                    vec3 col = baseCol * (0.3 + 0.7 * diff);
                    col += vec3(1.0) * spec * (0.5 + uIntensity);
                    col += baseCol * fresnel * 2.0;

                    gl_FragColor = vec4(col, f * 0.95);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        // A large screen-aligned plane to host the Raymarching shader
        const geometry = new THREE.PlaneGeometry(100, 100);
        const lavaPlane = new THREE.Mesh(geometry, material);
        lavaPlane.position.z = -5; // Foreground depth within scene
        
        // Logical Blobs for Physics Loop
        const sizeCategories = [
            { count: 5, minSize: 1.0, maxSize: 1.5 },   // Small
            { count: 7, minSize: 1.5, maxSize: 2.2 },   // Medium
            { count: 4, minSize: 2.2, maxSize: 3.5 }    // Large
        ];

        sizeCategories.forEach(category => {
            for (let i = 0; i < category.count; i++) {
                const size = category.minSize + Math.random() * (category.maxSize - category.minSize);
                const states = ['heating', 'rising', 'cooling', 'falling'];
                const startState = states[Math.floor(Math.random() * states.length)];

                const floatMin = -18 + (Math.random() * 4); // Bottom pile
                const floatMax = 18 + (Math.random() * 4);  // Top pile

                let startY = 0;
                let startTemp = 0.5;

                if (startState === 'heating') {
                    startY = floatMin;
                    startTemp = Math.random() * 0.5;
                } else if (startState === 'rising') {
                    startY = floatMin + Math.random() * (floatMax - floatMin);
                    startTemp = 0.8 + Math.random() * 0.2;
                } else if (startState === 'cooling') {
                    startY = floatMax;
                    startTemp = 1.0 - (Math.random() * 0.3);
                } else if (startState === 'falling') {
                    startY = floatMax - Math.random() * (floatMax - floatMin);
                    startTemp = 0.2 + Math.random() * 0.3;
                }

                this.lavaBlobs.push({
                    position: new THREE.Vector3((Math.random() - 0.5) * 12, startY, (Math.random() - 0.5) * 6),
                    material: { uniforms: { uTemp: {value:0}, uIntensity: {value:0}, uTime: {value:0} } }, // Mock mesh properties for render loop compatibility
                    userData: {
                        baseSize: size,
                        state: startState,
                        temperature: startTemp,
                        floatMin: floatMin,
                        floatMax: floatMax,
                        heatRate: 0.15 + Math.random() * 0.3,
                        coolRate: 0.15 + Math.random() * 0.3,
                        riseSpeed: (0.04 + Math.random() * 0.05) / (size * 0.5),
                        fallSpeed: (0.05 + Math.random() * 0.05) / (size * 0.5),
                        driftPhase: Math.random() * Math.PI * 2,
                        driftSpeed: 0.01 + Math.random() * 0.02
                    }
                });
            }
        });

        this.lavaGroup.add(lavaPlane);
        this.lavaGroup.visible = false;
        console.log('[Visualizer] Thermal Fluid Dynamics (Lava V2) globally initialized.');
    }

    initFireplace() {
        // Hyper-Realistic Luxurious Fireplace - REDESIGNED
        // A true full-screen atmospheric backdrop without firewood

        // 1. Fire Shader (Volumetric look) - FULL SCREEN ATMOSPHERIC REDESIGN
        const fireWidth = 100; // Giant backdrop
        const fireHeight = 80;
        const fireGeo = new THREE.PlaneGeometry(fireWidth, fireHeight);

        this.fireMaterial = this.createFireShader();
        this.fireMesh = new THREE.Mesh(fireGeo, this.fireMaterial);
        this.fireMesh.position.set(0, 0, -15); // Slightly forward to clear rainforest foliage
        this.fireMesh.renderOrder = 10;

        // 2. Atmosphere (No Firewood)
        // Firewood removed as per user request.
        this.fireplaceGroup.add(this.fireMesh);

        // 3. Dynamic Lighting (Atmospheric Glow)
        this.fireLight = new THREE.PointLight(0xff6600, 5, 200);
        this.fireLight.position.set(0, 0, 30);
        this.fireplaceGroup.add(this.fireLight);

        // 4. Embers (Shader-based particles)
        // Re-use simple particles for embers rising
        const emberCount = 650; // Denser atmospheric embers
        const emberGeo = new THREE.BufferGeometry();
        const emberPos = [];
        for (let i = 0; i < emberCount; i++) {
            // Centering Z around -15 to mix with fireMesh (z=-15)
            emberPos.push((Math.random() - 0.5) * 100, -20 + Math.random() * 40, -15 + (Math.random() - 0.5) * 20);
        }
        emberGeo.setAttribute('position', new THREE.Float32BufferAttribute(emberPos, 3));
        this.emberMat = new THREE.PointsMaterial({
            color: 0xffcc00,
            size: 0.15,
            map: this.createCircleTexture(), // Ensure circular embers
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false // Allow embers to blend smoothly without sharp cutoffs
        });
        this.embers = new THREE.Points(emberGeo, this.emberMat);
        this.fireplaceGroup.add(this.embers);
        // Initialize velocities array
        this.emberVelocities = new Float32Array(emberCount);
        for (let i = 0; i < emberCount; i++) {
            this.emberVelocities[i] = 0.02 + Math.random() * 0.05;
        }

        this.fireplaceGroup.position.set(0, 0, 0); // Reset for backdrop
        this.fireplaceGroup.visible = false;
        console.log('[Visualizer] Real Fireplace initialized');
    }

    createFireShader() {
        return new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uColor: { value: new THREE.Color(0xff4400) }, // Base fire
                uSpeed: { value: 1.0 },
                uIntensity: { value: 1.0 }
            },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                uniform float uIntensity;
                uniform vec3 uColor;
                varying vec2 vUv;

                // Simplex Noise 2D (Standard GLSL noise)
                vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
                float snoise(vec2 v){
                    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
                    vec2 i  = floor(v + dot(v, C.yy) );
                    vec2 x0 = v - i + dot(i, C.xx);
                    vec2 i1;
                    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                    vec4 x12 = x0.xyxy + C.xxzz;
                    x12.xy -= i1;
                    i = mod(i, 289.0);
                    vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));
                    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
                    m = m*m ;
                    m = m*m ;
                    vec3 x = 2.0 * fract(p * C.www) - 1.0;
                    vec3 h = abs(x) - 0.5;
                    vec3 ox = floor(x + 0.5);
                    vec3 a0 = x - ox;
                    m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
                    vec3 g;
                    g.x  = a0.x  * x0.x  + h.x  * x0.y;
                    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                    return 130.0 * dot(m, g);
                }

                void main() {
                    vec2 uv = vUv;
                    
                    // ORGANIC FLOW NOISE - INCREASED DENSITY
                    float n1 = snoise(uv * 2.5 - vec2(0, uTime * 1.5));
                    float n2 = snoise(uv * 5.5 - vec2(0, uTime * 2.8));
                    
                    // Atmospheric Heat (Lower focus)
                    float shape = 1.2 - uv.y; 
                    shape = pow(shape, 1.4); 
                    
                    float fire = n1 * 0.7 + n2 * 0.5;
                    
                    // Denser thresholds
                    float alpha = smoothstep(-0.2, 0.6, fire + shape * 0.7);
                    float core = smoothstep(0.0, 0.8, fire + shape * 0.5);
                    
                    // Brighter, more intense colors
                    vec3 red = vec3(1.0, 0.1, 0.0);
                    vec3 yellow = vec3(1.0, 0.9, 0.0);
                    vec3 white = vec3(1.0, 1.0, 0.9);
                    
                    vec3 finalColor = mix(red, yellow, core);
                    finalColor = mix(finalColor, white, core * 0.4);
                    
                    // Edge fade removed - Fill edges edge-to-edge
                    gl_FragColor = vec4(finalColor * uIntensity, alpha * min(1.0, uIntensity));
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
    }

    initRainforest() {
        // Rainforest: Falling raindrops
        const count = this.batterySaver ? 400 : 1000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const randoms = new Float32Array(count * 3); // x, z, velocity

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            positions[i3]   = (Math.random() - 0.5) * 60; // Initial x
            positions[i3+1] = (Math.random() - 0.5) * 40; // Initial y
            positions[i3+2] = (Math.random() - 0.5) * 40; // Initial z

            randoms[i3]   = Math.random(); // Hash seed x
            randoms[i3+1] = Math.random(); // Hash seed z
            randoms[i3+2] = 0.08 + Math.random() * 0.12; // Base velocity
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 3));

        this.rainMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uSpeed: { value: 1.0 },
                uColor: { value: new THREE.Color(0x88ccff) },
                uIntensity: { value: 0.6 }
            },
            vertexShader: `
                attribute vec3 aRandom;
                uniform float uTime, uSpeed;
                varying float vAlpha;
                void main() {
                    vec3 pos = position;
                    float velocity = aRandom.z * uSpeed;
                    
                    // Vertical fall with wrap
                    pos.y = mod(pos.y - uTime * velocity * 100.0 + 20.0, 40.0) - 20.0;
                    
                    // Subtle drift
                    pos.x += sin(uTime * 0.5 + aRandom.x * 10.0) * 0.5;
                    
                    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = 2.0 * (300.0 / -mv.z);
                    vAlpha = 1.0;
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform float uIntensity;
                varying float vAlpha;
                void main() {
                    // Simple drop shape
                    vec2 coord = gl_PointCoord - vec2(0.5);
                    float dist = length(coord);
                    if (dist > 0.5) discard;
                    gl_FragColor = vec4(uColor, uIntensity * (1.0 - dist * 2.0));
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.raindrops = new THREE.Points(geometry, this.rainMaterial);
        this.rainforestGroup.add(this.raindrops);
        this.rainforestGroup.visible = false;
    }

    initZenGarden() {
        // Zen Garden: Falling petals
        const count = this.batterySaver ? 200 : 500;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const randoms = new Float32Array(count * 3); // x, z, phase

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            positions[i3]   = (Math.random() - 0.5) * 40;
            positions[i3+1] = (Math.random() - 0.5) * 20;
            positions[i3+2] = (Math.random() - 0.5) * 40;

            randoms[i3]   = Math.random();
            randoms[i3+1] = Math.random();
            randoms[i3+2] = Math.random() * Math.PI * 2;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 3));

        this.petalMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uSpeed: { value: 1.0 },
                uColor: { value: new THREE.Color(0xffb7c5) }, // Sakura Pink
                uIntensity: { value: 0.8 }
            },
            vertexShader: `
                attribute vec3 aRandom;
                uniform float uTime, uSpeed;
                varying float vAlpha;
                void main() {
                    vec3 pos = position;
                    float t = uTime * uSpeed;
                    
                    // Falling with drift
                    pos.y = mod(pos.y - t * 2.0 + 10.0, 20.0) - 10.0;
                    pos.x += sin(t + aRandom.z) * 2.0;
                    pos.z += cos(t * 0.8 + aRandom.x) * 2.0;
                    
                    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = 4.0 * (300.0 / -mv.z);
                    vAlpha = 1.0;
                }
            `,
            fragmentShader: `
                uniform vec3 uColor;
                uniform float uIntensity;
                void main() {
                    vec2 coord = gl_PointCoord - vec2(0.5);
                    float dist = length(coord);
                    if (dist > 0.5) discard;
                    gl_FragColor = vec4(uColor, uIntensity * (1.0 - dist * 2.0));
                }
            `,
            transparent: true,
            depthWrite: false
        });

        this.petals = new THREE.Points(geometry, this.petalMaterial);
        this.zenGardenGroup.add(this.petals);

        // Plane for water/sand ripples
        const planeGeo = new THREE.PlaneGeometry(40, 40, 32, 32);
        this.zenWaterMaterial = new THREE.MeshBasicMaterial({
            color: 0x224466,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        });
        this.zenWater = new THREE.Mesh(planeGeo, this.zenWaterMaterial);
        this.zenWater.rotation.x = -Math.PI / 2;
        this.zenWater.position.y = -5;
        this.zenGardenGroup.add(this.zenWater);

        this.zenGardenGroup.visible = false;
        console.log('[Visualizer] Zen Garden initialized (Shader Mode)');
    }

    initOcean() {
        // Ocean: High-density wireframe grid for "Infinite" digital waves
        const waveGeo = new THREE.PlaneGeometry(300, 100, 128, 64);
        this.oceanWave = new THREE.Mesh(waveGeo, new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uColor: { value: this.customColor ? this.customColor.clone() : new THREE.Color(0x00aaff) },
                uNormBass: { value: 0 },
                uBeatPulse: { value: 0 }
            },
            vertexShader: `
                varying float vDist;
                uniform float uTime, uNormBass, uBeatPulse;
                void main() {
                    vec3 pos = position;
                    float dist = length(pos.xy);
                    vDist = dist;
                    float amp = 1.0 + (uNormBass * 2.5) + (uBeatPulse * 0.8);
                    pos.z = sin(dist * 0.2 - uTime * 0.8) * amp + cos(pos.x * 0.15 + uTime * 0.6) * (amp * 0.5);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                }
            `,
            fragmentShader: `
                varying float vDist;
                uniform vec3 uColor;
                uniform float uNormBass;
                void main() {
                    float edge = 1.0 - smoothstep(100.0, 150.0, vDist);
                    gl_FragColor = vec4(uColor, 0.4 * edge);
                }
            `,
            wireframe: true,
            transparent: true,
            side: THREE.DoubleSide
        }));
        this.oceanWave.rotation.x = -Math.PI / 3;
        this.oceanWave.position.y = -2;
        this.oceanGroup.add(this.oceanWave);

        // Minimalist foam particles
        const foamCount = 300;
        const foamGeo = new THREE.BufferGeometry();
        const foamPositions = [];
        for (let i = 0; i < foamCount; i++) {
            foamPositions.push((Math.random() - 0.5) * 50);
            foamPositions.push(-2.5 + Math.random() * 0.5);
            foamPositions.push((Math.random() - 0.5) * 40);
        }
        foamGeo.setAttribute('position', new THREE.Float32BufferAttribute(foamPositions, 3));
        const foamMat = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.15,
            map: this.createCircleTexture(),
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        this.oceanFoam = new THREE.Points(foamGeo, foamMat);
        this.oceanGroup.add(this.oceanFoam);

        this.oceanGroup.visible = false;

        const oceanCol = this.customColors?.["ocean"] || this.customColor;
        if (oceanCol) {
            if (this.oceanWave) this.oceanWave.material.color.copy(oceanCol);
            if (this.oceanFoam) this.oceanFoam.material.color.copy(oceanCol);
        }
        console.log('[Visualizer] Original Ocean (Wireframe) restored');
    }




    createCyberTexture(config = this.matrixConfig) {
        const size = 1024; // Doubled for HD crispness
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Background - Transparent
        ctx.fillStyle = 'rgba(0,0,0,0)';
        ctx.fillRect(0, 0, size, size);

        const katakana = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
        const charPool = "MINDWAVE";
        const special = ":・.\"=*+<>";

        ctx.shadowBlur = 12; // Adjusted for 1024
        ctx.shadowColor = 'rgba(255, 255, 255, 0.4)';

        ctx.font = 'bold 80px "Courier New", "MS Gothic", "Hiragino Kaku Gothic ProN", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const cols = 8;
        const rows = 8;
        const cellW = size / cols;
        const cellH = size / rows;

        let textToSpell = "MINDWAVE";
        const logicMode = config.logicMode;
        const customText = config.customText;

        if ((logicMode === 'custom' || logicMode === 'txt')) {
            textToSpell = (customText && customText.length > 0 ? customText : "WELCOME TO MINDWAVE");
        } else if (logicMode === 'random' || logicMode === 'rnd' || logicMode === 'matrix' || logicMode === 'int' || logicMode === 'interstellar') {
            textToSpell = "";
        }
        
        // 3D Matrix Style: Mixture of Logo/Text and Random Rain
        const manualSequence = (logicMode === 'matrix' || logicMode === 'int' || logicMode === 'interstellar') ? [] : [
            "LOGO",
            ...([...textToSpell])
        ];
        const specialCount = manualSequence.length;

        for (let i = 0; i < 64; i++) {
            const col = i % 8;
            const row = Math.floor(i / 8);

            ctx.fillStyle = 'rgba(0,0,0,0)';
            ctx.fillRect(col * cellW, row * cellH, cellW, cellH);

            ctx.save();
            ctx.translate(col * cellW + cellW / 2, row * cellH + cellH / 2);

            let char = '';
            let isLogo = false;

            // In Cyber (3D) mode, we want a 'rain' effect.
            // We use the first few indices for our special word/logo,
            // and the rest for random Cyber characters.
            if (i < specialCount) {
                const item = manualSequence[i];
                if (item === "LOGO") {
                    isLogo = true;
                } else {
                    char = item;
                }
            } else {
                // Random Cyber Characters (Katakana mix)
                const katakana = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
                const mix = katakana + "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
                char = mix.charAt(Math.floor(Math.random() * mix.length));

                // Add some flipped characters for authenticity
                if (Math.random() > 0.5) {
                    ctx.save();
                    ctx.scale(-1, 1);
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 80px monospace';
                    ctx.fillText(char, 0, 0);
                    ctx.restore();
                    char = '';
                }
            }

            if (char || isLogo) {
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 80px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.shadowBlur = 16;
                ctx.shadowColor = 'rgba(255, 255, 255, 0.6)';

                if (isLogo) {
                    if (this.logoImage) {
                        // Base size 80 (Reduced 20% to avoid overflow and match scaling)
                        const charBaseSize = 80;
                        const logoRenderSize = 100; // Maintaining 25% larger ratio relative to 80px baseline

                        const offset = -logoRenderSize / 2;

                        // Create a temporary canvas to tint the logo
                        const tempCanvas = document.createElement('canvas');
                        tempCanvas.width = logoRenderSize;
                        tempCanvas.height = logoRenderSize;
                        const tCtx = tempCanvas.getContext('2d');

                        // Draw logo with high quality scaling
                        tCtx.imageSmoothingEnabled = true;
                        tCtx.imageSmoothingQuality = 'high';
                        tCtx.drawImage(this.logoImage, 0, 0, logoRenderSize, logoRenderSize);

                        // Preserving internal detail (M/W) by using a high-contrast brightness-to-white conversion
                        const imageData = tCtx.getImageData(0, 0, logoRenderSize, logoRenderSize);
                        const data = imageData.data;
                        for (let j = 0; j < data.length; j += 4) {
                            const avg = (data[j] + data[j + 1] + data[j + 2]) / 3;
                            // Push everything to bright white while keeping relative contrast for M/W (the darker shapes)
                            const bright = 180 + (avg / 255) * 75;
                            data[j] = bright;
                            data[j + 1] = bright;
                            data[j + 2] = bright;
                            // Alpha remains unchanged from source
                        }
                        tCtx.putImageData(imageData, 0, 0);

                        // Final crispness pass: high-quality draw onto main canvas
                        ctx.imageSmoothingEnabled = true;
                        ctx.imageSmoothingQuality = 'high';

                        ctx.drawImage(tempCanvas, offset, offset, logoRenderSize, logoRenderSize);
                    } else {
                        if (!this.logoLoading && !this.logoFailed) {
                            this.logoLoading = true;
                            const loader = new THREE.ImageLoader();
                            loader.load('./mindwave-logo-icon.png', (image) => {
                                this.logoImage = image;
                                this.logoLoading = false;
                                if (this.cyberMaterial) {
                                    const newTexture = this.createCyberTexture();
                                    this.cyberMaterial.uniforms.uTexture.value = newTexture;
                                }
                            }, undefined, (err) => {
                                this.logoFailed = true;
                                this.logoLoading = false;
                            });
                        }
                        ctx.font = 'bold 80px monospace'; // Adjusted size
                        ctx.fillStyle = '#2dd4bf'; // teal-400
                        ctx.fillText('🪷', 0, 0); // Replaced weird giant H with Lotus
                    }
                } else {
                    ctx.fillText(char, 0, 0);
                }
            }
            ctx.restore();
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        return texture;
    }

    createCyberShader(texture, config = this.matrixConfig) {
        return new THREE.ShaderMaterial({
            uniforms: {
                uTexture: { value: texture },
                uColor: { value: new THREE.Color(config.color || 0x00FF41) },
                uHeadColor: { value: new THREE.Color(0xF0FFF0) },
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uSpeed: { value: config.speed || 1.0 },
                uTailLength: { value: config.length || 1.0 },
                uRainbow: { value: config.rainbow ? 1.0 : 0.0 },
                uBrightness: { value: this.brightnessMultiplier || 1.0 }
            },
            vertexShader: `
                attribute float aCharIndex;
                attribute float aSpawnTime;
                attribute float aSpeed;
                uniform float uTime;
                uniform float uSpeed;
                uniform float uTailLength;
                varying float vBrightness;
                varying float vCharIndex;
                varying float vAlpha;
                varying vec3 vPos;
                
                void main() {
                    vCharIndex = aCharIndex;
                    vPos = position;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    // FIXED: uTime already includes multipliers, avoid squaring speed in shader
                    float columnHeadY = 80.0 - mod(uTime * 5.0 * aSpeed + aSpawnTime, 160.0);
                    // FIXED: The trail is ABOVE the head (higher Y value). So position.y > columnHeadY.
                    // To get a positive distance for the trail, we need position.y - columnHeadY.
                    float dist = position.y - columnHeadY;
                    float trailLen = 160.0 * uTailLength;
                    if (dist >= 0.0 && dist < trailLen) {
                         vAlpha = 1.0 - (dist / trailLen);
                         vBrightness = 1.0 - (dist / trailLen);
                    } else {
                         vAlpha = 0.0;
                         vBrightness = 0.0;
                    }
                    gl_Position = projectionMatrix * mvPosition;
                    gl_Position.z -= 0.01; // Avoid flickering
                    gl_PointSize = 384.0 / -mvPosition.z; // Reduced from 480.0 to match 20% shrink
                }

            `,
            fragmentShader: `
                uniform sampler2D uTexture;
                uniform vec3 uColor;
                uniform vec3 uHeadColor;
                uniform float uRainbow;
                uniform float uBrightness;
                uniform float uTime;
                varying float vAlpha;
                varying float vCharIndex;
                varying float vBrightness;
                varying vec3 vPos;
                float hue2rgb(float p, float q, float t) {
                    if(t < 0.0) t += 1.0;
                    if(t > 1.0) t -= 1.0;
                    if(t < 1.0/6.0) return p + (q - p) * 6.0 * t;
                    if(t < 1.0/2.0) return q;
                    if(t < 2.0/3.0) return p + (q - p) * (2.0/3.0 - t) * 6.0;
                    return p;
                }
                vec3 hslToRgb(float h, float s, float l) {
                    float r, g, b;
                    if(s == 0.0) { r = g = b = l; } else {
                        float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
                        float p = 2.0 * l - q;
                        r = hue2rgb(p, q, h + 1.0/3.0); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1.0/3.0);
                    }
                    return vec3(r, g, b);
                }
                void main() {
                    float rawIndex = floor(vCharIndex + 0.5);
                    if (rawIndex > 8.5) {
                        float timeStep = floor(uTime * 0.5); 
                        rawIndex = 9.0 + mod((rawIndex - 9.0) + timeStep, 55.0);
                    }
                    float index = floor(rawIndex + 0.5);
                    float col = mod(index, 8.0);
                    float row = 7.0 - floor(index / 8.0);
                    vec2 uv = gl_PointCoord;
                    uv.y = 1.0 - uv.y;
                    vec2 atlasUV = (uv + vec2(col, row)) / 8.0;
                    vec4 texColor = texture2D(uTexture, atlasUV);
                    if (texColor.a < 0.1) discard;
                    if (vAlpha < 0.05) discard;
                    vec3 finalColor;
                    if (uRainbow > 0.5) {
                        float hue = fract(vPos.x * 0.05 + uTime * 0.1);
                        finalColor = hslToRgb(hue, 1.0, 0.6);
                        if (vBrightness >= 0.95) finalColor = mix(finalColor, vec3(1.0), 0.5);
                    } else {
                        finalColor = (vBrightness >= 0.95) ? uHeadColor : uColor;
                    }
                    // Apply global brightness multiplier
                    gl_FragColor = vec4(finalColor * uBrightness, vAlpha * texColor.a * uBrightness);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        // Ensure Cyber renders behind other visuals by rendering it first
        material.sceneRenderOrder = -1; // Custom property handled by mesh later
        return material;
    }

    initEnvironment() {
        // Essential lighting for 3D visibility, keeping background transparent as per original design
        this.sunLight = new THREE.DirectionalLight(0xfff5e1, 1.2);
        this.sunLight.position.set(50, 100, 50);
        this.scene.add(this.sunLight);

        this.ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(this.ambientLight);
    }


    ensureInitialized(mode) {
        // Profiling to find the 5s bottleneck
        const tLabel = `[VizInit] ${mode}`;
        console.time(tLabel);
        
        // Safety: If group doesn't exist, we must call init to create it
        if (mode === 'sphere' && (!this.sphereGroup || this.sphereGroup.children.length === 0)) this.initSphere();
        if (mode === 'particles' && (!this.particleGroup || this.particleGroup.children.length === 0)) this.initParticles();
        if (mode === 'lightspeed' && (!this.lightspeedGroup || this.lightspeedGroup.children.length === 0)) this.initLightspeed();
        if (mode === 'waves' && (!this.wavesGroup || this.wavesGroup.children.length === 0)) this.initWaves();
        if (mode === 'lava' && (!this.lavaGroup || this.lavaGroup.children.length === 0)) this.initLava();
        if (mode === 'fireplace' && (!this.fireplaceGroup || this.fireplaceGroup.children.length === 0)) this.initFireplace();
        if (mode === 'rainforest' && (!this.rainforestGroup || this.rainforestGroup.children.length === 0)) this.initRainforest();
        if (mode === 'zengarden' && (!this.zenGardenGroup || this.zenGardenGroup.children.length === 0)) this.initZenGarden();
        if (mode === 'ocean' && (!this.oceanGroup || this.oceanGroup.children.length === 0)) this.initOcean();
        if (mode === 'tsunami' && (!this.tsunamiGroup || this.tsunamiGroup.children.length === 0)) this.initTsunami();
        if ((mode === 'cyber' || mode === 'matrix') && (!this.cyberGroup || this.cyberGroup.children.length === 0)) this.initCyber();
        if (mode === 'box' && (!this.boxGroup || this.boxGroup.children.length === 0)) this.initBox();
        if (mode === 'dragon' && (!this.dragonGroup || this.dragonGroup.children.length === 0)) this.initDragon();
        if (mode === 'galaxy' && (!this.galaxyGroup || this.galaxyGroup.children.length === 0)) this.initGalaxy();
        if (mode === 'mandala' && (!this.mandalaGroup || this.mandalaGroup.children.length === 0)) this.initMandala();
        if (mode === 'snowflake' && (!this.snowflakeGroup || this.snowflakeGroup.children.length === 0)) this.initSnowflake();
        
        console.timeEnd(tLabel);
    }

    initCyber() {
        while (this.cyberGroup.children.length > 0) {
            const child = this.cyberGroup.children[0];
            this.cyberGroup.remove(child);
            if (child.material) {
                if (child.material.map) child.material.map.dispose();
                child.material.dispose();
            }
            if (child.children) {
                child.traverse((c) => {
                    if (c.geometry) c.geometry.dispose();
                    if (c.material) {
                        if (c.material.map) c.material.map.dispose();
                        c.material.dispose();
                    }
                });
            }
        }
        this.cyberRotationGroup = null;
        this.cyberPoints = null;

        const depthLayer = 4;
        const colCount = 80;
        const rowCount = 120;
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const charIndices = [];
        const spawnTimes = [];
        const speeds = [];

        const viewWidth = 240;
        const viewHeight = 160;
        const colWidth = viewWidth / colCount;
        const rowHeight = viewHeight / rowCount;

        for (let c = 0; c < colCount; c++) {
            const x = (c * colWidth) - (viewWidth / 2) + ((Math.random() * 0.8) * colWidth);
            const z = -(depthLayer * 5) - (Math.random() * 2);
            const speed = 0.5 + Math.random() * 0.5;

            const config = this.cyberConfig;
            const isSpecial = (config.logicMode === 'mindwave' || config.logicMode === 'mw' || config.logicMode === 'custom' || config.logicMode === 'txt');
            const isCyber = (config.logicMode === 'matrix' || config.logicMode === 'int' || config.logicMode === 'interstellar');
            const specialText = ((config.logicMode === 'custom' || config.logicMode === 'txt') && config.customText) ? config.customText : "MINDWAVE";
            const specialLen = specialText.length;
            // In matrix mode, streams are less uniform
            const streamOffset = isCyber ? Math.random() * 100 : 0;
            const matrixSpeedMult = isCyber ? (0.5 + Math.random() * 1.5) : 1.0;
            const streamSpawnTime = Math.random() * 100.0 + streamOffset;

            for (let r = 0; r < rowCount; r++) {
                const y = (viewHeight / 2) - (r * rowHeight);
                positions.push(x, y, z);

                if (isSpecial) {
                    // Repeat the text characters throughout the ENTIRE stream
                    // Indices 0 = LOGO, 1-specialLen = text characters
                    // This ensures MW/TXT text is visible in ALL chars of the falling stream
                    // (shader keeps indices <= 8 static, so text won't animate away)
                    charIndices.push(r % (specialLen + 1));
                } else if (isCyber) {
                    // Cyber uses full character map randomly
                    charIndices.push(Math.floor(Math.random() * 64));
                } else {
                    // Legacy random mode
                    charIndices.push(9 + Math.floor(Math.random() * 55));
                }
                spawnTimes.push(streamSpawnTime);
                speeds.push(speed * matrixSpeedMult);
            }
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('aCharIndex', new THREE.Float32BufferAttribute(charIndices, 1));
        geometry.setAttribute('aSpawnTime', new THREE.Float32BufferAttribute(spawnTimes, 1));
        geometry.setAttribute('aSpeed', new THREE.Float32BufferAttribute(speeds, 1));

        this.cyberGeometry = geometry;
        const texture = this.createCyberTexture(this.cyberConfig);
        this.cyberMaterial = this.createCyberShader(texture, this.cyberConfig);
        this.cyberRain = new THREE.Points(geometry, this.cyberMaterial);
        this.cyberRain.frustumCulled = false;

        // CRITICAL FOR EPIC FOCUS COMBO: 
        // Ensure Cyber renders behind ocean and zen particles to prevent AdditiveBlending washout
        this.cyberRain.renderOrder = -1;

        this.cyberRotationGroup = new THREE.Group();
        this.cyberRotationGroup.add(this.cyberRain);
        this.cyberGroup.add(this.cyberRotationGroup);

        if (this.currentCyberAngle !== undefined) {
            this.cyberRotationGroup.rotation.z = THREE.MathUtils.degToRad(-this.currentCyberAngle);
        }
    }

    setCyberMode(enabled) {
        if (this.mindWaveMode === enabled) return;
        this.mindWaveMode = enabled;
        this.cyberLogicMode = enabled ? 'mindwave' : 'classic';
        if (enabled && this.cyberMaterial) {
            // Dispose old texture before creating new one to prevent GPU leak
            const oldTex = this.cyberMaterial.uniforms.uTexture.value;
            const newTexture = this.createCyberTexture();
            this.cyberMaterial.uniforms.uTexture.value = newTexture;
            this.cyberMaterial.needsUpdate = true;
            if (oldTex) oldTex.dispose();
        } else {
            // Only init if not already present or if we need a full rebuild
            this.initCyber();
        }
    }

    setMode(mode) {
        const target = this.mapMode(mode);
        this.activeModes.clear();
        this.activeModes.add(target);
        
        // Reset camera rotations
        this.cameraPitch = 0;
        this.cameraYaw = 0;
        this.cameraRoll = 0;
        this.updateCameraRotation();
        // Reset UI if it exists
        if (typeof window.resetCameraControls === 'function') window.resetCameraControls();

        this.mode = target;
        this.updateVisibility();
        this.updateLabel(target);
    }

    mapMode(mode) {
        const mapping = {
            'cube': 'box',
            'flow': 'particles',
            'zen': 'zengarden',
            'rain': 'rainforest',
            'interstellar': 'cyber',
            'ocean': 'waves'
        };
        return mapping[mode] || mode;
    }

    toggleMode(mode) {
        const target = this.mapMode(mode);
        
        // If activating Cyber (3D), ensure it starts in interstellar mode if not set
        if (target === 'cyber' && !this.activeModes.has('cyber')) {
            if (!this.cyberConfig.logicMode) this.cyberConfig.logicMode = 'interstellar';
        }
        // If activating Matrix (2D), ensure it starts in matrix logic if not set
        if (target === 'matrix' && !this.activeModes.has('matrix')) {
            if (!this.matrixConfig.logicMode) this.matrixConfig.logicMode = 'matrix';
        }

        const showMatrix2D = this.activeModes.has('matrix'); // Check before modifying activeModes

        if (this.activeModes.has(target)) {
            this.activeModes.delete(target);
        } else {
            // Let cymatics remain active as a global overlay over other 3D backgrounds
            if (target === 'cymatics') {
                console.log('[Engine] Cymatics engaged as overlay');
            }
            this.activeModes.add(target);
        }
        
        this.active = (this.activeModes.size > 0);
        this.updateVisibility();
        this.updateLabel(target);

        // Ensure dependents are initialized
        this.activeModes.forEach(m => this.ensureInitialized(m));

        // SAFE LOOP START
        if (this.initialized && this.active && !this._isRendering) {
            if (state.animationId) {
                cancelAnimationFrame(state.animationId);
                state.animationId = null;
            }
            this.render();
        }

        this.mode = target;
        this.updateVisibility();
        
        if (this.activeModes.size === 0 && !showMatrix2D) {
            this.active = false;
            // IMMEDIATELY CLEAR BUFFER to remove any frozen trailing effects from Warp/Lightspeed modes
            if (this.renderer) {
                this.renderer.autoClearColor = true;
                this.renderer.clear();
                this.renderer.render(this.scene, this.camera);
            }
        }
        
        if (this.activeModes.size === 1) {
            this.updateLabel(Array.from(this.activeModes)[0]);
        } else if (this.activeModes.size > 1) {
            this.updateLabel('multi');
        } else {
            this.updateLabel('none');
        }
        
        // Notify UI to update button states
        window.dispatchEvent(new CustomEvent('mindwave:visual-mode-sync', { 
            detail: { activeModes: Array.from(this.activeModes) } 
        }));

        // Ensure strings are regenerated if mode changed
        if (this.updateCyberStrings) this.updateCyberStrings();
    }

    toggleGalaxySunStyle() {
        const nextStyle = this.galaxySunStyle === 'sun' ? 'sun2' : (this.galaxySunStyle === 'sun2' ? 'sun3' : 'sun');
        console.log(`[Visualizer] Toggling Galaxy Sun: ${this.galaxySunStyle} -> ${nextStyle}`);
        this.setGalaxySunStyle(nextStyle);
        return nextStyle;
    }

    updateVisibility() {
        this.activeModes.forEach(mode => this.ensureInitialized(mode));

        if (this.sphereGroup) this.sphereGroup.visible = this.activeModes.has('sphere');
        if (this.particleGroup) this.particleGroup.visible = this.activeModes.has('particles');
        if (this.lightspeedGroup) this.lightspeedGroup.visible = this.activeModes.has('lightspeed');
        if (this.wavesGroup) this.wavesGroup.visible = this.activeModes.has('waves');
        if (this.oceanGroup) this.oceanGroup.visible = this.activeModes.has('ocean');
        if (this.lavaGroup) this.lavaGroup.visible = this.activeModes.has('lava');
        if (this.fireplaceGroup) this.fireplaceGroup.visible = this.activeModes.has('fireplace');
        if (this.rainforestGroup) this.rainforestGroup.visible = this.activeModes.has('rainforest');
        if (this.zenGardenGroup) this.zenGardenGroup.visible = this.activeModes.has('zengarden');
        if (this.boxGroup) this.boxGroup.visible = this.activeModes.has('box');
        if (this.dragonGroup) this.dragonGroup.visible = this.activeModes.has('dragon');
        if (this.galaxyGroup) this.galaxyGroup.visible = this.activeModes.has('galaxy');
        if (this.mandalaGroup) this.mandalaGroup.visible = this.activeModes.has('mandala');
        if (this.cymaticsGroup) this.cymaticsGroup.visible = this.activeModes.has('cymatics');
        if (this.tsunamiGroup) this.tsunamiGroup.visible = this.activeModes.has('tsunami');
        
        // Snowflake Layering Logic: Show snow particles explicitly or when layered with ICE medium
        if (this.snowflakeGroup) {
            const isIceMedium = this.cymaticMaterial?.uniforms?.uMedium?.value !== undefined && Math.abs(this.cymaticMaterial.uniforms.uMedium.value - 3.0) < 0.1;
            this.snowflakeGroup.visible = Boolean(this.activeModes.has('snowflake') || (this.activeModes.has('cymatics') && isIceMedium));
        }

        // Independently show 3D Cyber (Portal)
        if (this.cyberGroup) {
            this.cyberGroup.visible = this.activeModes.has('cyber');
        }

        // Independently show 2D Matrix (Overlay)
        if (this.overlayCanvas) {
            if (this.activeModes.has('matrix')) {
                this.overlayCanvas.classList.remove('hidden');
                // Keep 3D scene fully illuminated for layered multi-visual synthesis
                window.dispatchEvent(new CustomEvent('mindwave:set-dimmer', { detail: { value: 0.0 } }));
                this.wasAutoDimmed = false;
                if (!this.matrixStreams || this.matrixStreams.length === 0) {
                    this.generateMatrixStyle();
                }
            } else {
                this.overlayCanvas.classList.add('hidden');
                // Automatically restore full illumination when Cyber overlay closes
                // only if it was forcefully dimmed by the engine.
                if (this.wasAutoDimmed) {
                    window.dispatchEvent(new CustomEvent('mindwave:set-dimmer', { detail: { value: 0.0 } }));
                    this.wasAutoDimmed = false;
                }
            }
        }

        if (this.cymaticsGroup) {
            this.cymaticsGroup.visible = this.activeModes.has('cymatics');
            this.cymaticsGroup.position.z = 2.0; 
        }

        this.updateUIPanels();
    }

    // New helper to update HUD state (Panels are now managed by controls_v3.js)
    updateUIPanels() {
        // UI Panels are now persistent and managed by window.updateConfigPanel()
        // based on activeModes and user state. We don't hide them blindly here.
        if (typeof window.updateConfigPanel === 'function') {
            window.updateConfigPanel();
        }
        
        // Force synchronous shader compilation for the current scene to prevent in-frame FPS stutters
        if (this.renderer && this.scene && this.camera) {
            this.renderer.compile(this.scene, this.camera);
        }
    }

    updateLabel(mode) {
        const label = document.getElementById('visualLabel');
        if (label) {
            if (mode === 'sphere') label.textContent = "BIO-RESONANCE";
            else if (mode === 'particles') label.textContent = "NEURAL FLOW";
            else if (mode === 'lightspeed') label.textContent = "WARP";
            else if (mode === 'waves' || mode === 'ocean') label.textContent = "OCEAN";
            else if (mode === 'lava') label.textContent = "LAVA LAMP";
            else if (mode === 'fireplace') label.textContent = "FIREPLACE";
            else if (mode === 'rainforest') label.textContent = "RAINFOREST";
            else if (mode === 'zengarden') label.textContent = "ZEN GARDEN";
            else if (mode === 'cymatics') label.textContent = "CYMATICS";
            else if (mode === 'cyber') label.textContent = "CYBER";
            else if (mode === 'matrix') label.textContent = "MATRIX";
            else if (mode === 'snowflake') label.textContent = "SNOWFALL";
            else if (mode === 'multi') label.textContent = "";
            else label.textContent = "";
        }
    }

    initWaves() {
        if (!this.wavesGroup) {
            this.wavesGroup = new THREE.Group();
            this.scene.add(this.wavesGroup);
        }
        // Clear any existing children
        while (this.wavesGroup.children.length > 0) {
            const child = this.wavesGroup.children[0];
            this.wavesGroup.remove(child);
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
        }

        // High-precision ocean plane for 'Kinematic Bioluminescence'
        const geometry = new THREE.PlaneGeometry(80, 80, 160, 160);
        this.wavesMaterial = new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
            uLoopTime: { value: 0.0 },
                uColor: { value: this.customColor ? new THREE.Color(this.customColor) : new THREE.Color(0x0066FF) },
                uSecondaryColor: { value: new THREE.Color(0x00F2FF) },
                uIntensity: { value: 1.0 },
                uNormBass: { value: 0 },
                uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
            },
            vertexShader: `
                varying vec2 vUv;
                varying float vElevation;
                varying vec3 vViewPosition;
                uniform float uTime, uNormBass;
                
                float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
                float noise(vec2 p) {
                    vec2 i = floor(p); vec2 f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
                }

                // Gerstner Wave implementation for sharp crests
                vec3 gWave(vec2 p, float t, float a, float s, float w, vec2 d) {
                    float f = w * dot(d, p) + t * s;
                    return vec3(d.x * a * cos(f), d.y * a * cos(f), a * sin(f));
                }

                void main() {
                    vUv = uv;
                    vec3 pos = position;
                    
                    // Layer 1: Fundamental Tides
                    pos += gWave(pos.xy, uTime * 1.2, 1.2, 1.5, 0.25, vec2(1, 0));
                    pos += gWave(pos.xy, uTime * 0.8, 1.0, 1.2, 0.18, vec2(0, 1));
                    
                    // Layer 2: Audio-Reactive Ripples
                    float audioDisp = noise(pos.xy * 0.4 + uTime) * (1.5 + uNormBass * 3.5);
                    pos.z += audioDisp;

                    vElevation = pos.z;
                    
                    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                    vViewPosition = -mvPosition.xyz;
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying float vElevation;
                varying vec3 vViewPosition;
                uniform vec3 uColor, uSecondaryColor;
                uniform float uNormBass, uTime;

                void main() {
                    // Derive normal from view position derivatives
                    vec3 fNormal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
                    
                    // Deep sea gradient
                    float depth = smoothstep(-2.0, 4.0, vElevation);
                    vec3 deepCol = mix(uColor * 0.2, uColor, depth);
                    vec3 shallowCol = mix(uSecondaryColor, vec3(1.0), uNormBass * 0.4);
                    
                    vec3 col = mix(deepCol, shallowCol, depth);
                    
                    // Specular Highlights (Bioluminescent cresting)
                    float spec = pow(max(fNormal.z, 0.0), 32.0);
                    col += spec * (0.4 + uNormBass * 0.8) * uSecondaryColor;
                    
                    // Dynamic Foam / Bioluminescence
                    float foam = smoothstep(2.5, 4.5, vElevation + uNormBass * 2.0);
                    col = mix(col, vec3(0.8, 1.0, 1.0), foam);
                    
                    // Cinematic Vignette
                    float vig = 1.0 - length(vUv - 0.5) * 1.2;

                    gl_FragColor = vec4(col * vig, 0.75 + uNormBass * 0.2);
                }
            `,
            transparent: true,
            depthWrite: false,
            wireframe: false,
            side: THREE.DoubleSide,
            extensions: { derivatives: true }
        });

        this.wavesMesh = new THREE.Mesh(geometry, this.wavesMaterial);
        this.wavesMesh.rotation.x = -Math.PI / 2.2; // Tilted more towards camera
        this.wavesMesh.position.y = -5;
        this.wavesMesh.position.z = -10; // Brought closer
        this.wavesGroup.add(this.wavesMesh);
    }

    setSpeed(speed) {
        this.speedMultiplier = speed;
    }

    setIntent(intent) {
        this.currentIntent = intent;
        if (intent === 'delta' || intent === 'theta') {
            // Calm, slow, gentle. Increase particle size for a soft focus effect.
            if (this.particles && this.particles.material) {
                this.particles.material.size = 0.3;
                this.particles.material.opacity = 0.5;
            }
        } else if (intent === 'gamma' || intent === 'hyper-gamma') {
            // Sharp, fast, intense. Decrease size for sharp focus.
            if (this.particles && this.particles.material) {
                this.particles.material.size = 0.08;
                this.particles.material.opacity = 0.9;
            }
            if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uTailLength) {
                this.cyberMaterial.uniforms.uHeadColor.value.setHex(0xffffff);
                this.cyberMaterial.uniforms.uTailLength.value = 0.4; // Short, fast tails
            }
        } else {
            // Normal (Alpha, Beta)
            if (this.particles && this.particles.material) {
                this.particles.material.size = 0.15;
                this.particles.material.opacity = 0.8;
            }
            if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uTailLength) {
                this.cyberMaterial.uniforms.uHeadColor.value.setHex(0xF0FFF0);
                this.cyberMaterial.uniforms.uTailLength.value = 1.0;
            }
        }
        this.renderSingleFrame();
    }

    setColor(hex, mode = null) {
        if (!this.customColors) this.customColors = {};
        if (!mode || mode === "all") {
            this.customColors = {};
            this.customColor = new THREE.Color(hex);
        } else {
            this.customColors[mode] = new THREE.Color(hex);
        }

        try {
            const baseColor = new THREE.Color(hex);
            const hsl = {};
            baseColor.getHSL(hsl);

            const secondaryColor = new THREE.Color().setHSL(hsl.h, hsl.s, Math.max(0.1, hsl.l * 0.5));
            const deepColor = new THREE.Color().setHSL(hsl.h, hsl.s, Math.max(0.02, hsl.l * 0.15));
            const sunColor = new THREE.Color().setHSL(hsl.h, Math.min(1.0, hsl.s * 0.8), 0.9);

            const setMatColor = (mat) => {
                if (!mat) return;
                if (mat.color && typeof mat.color.set === 'function') {
                    mat.color.set(hex);
                } else if (mat.uniforms && mat.uniforms.uColor) {
                    mat.uniforms.uColor.value.set(hex);
                }
                
                // Proportionally tint the deep water and sun to match the new resonance hue
                if (mat.uniforms && mat.uniforms.uSecondaryColor) {
                    mat.uniforms.uSecondaryColor.value.copy(secondaryColor);
                }
                if (mat.uniforms && mat.uniforms.uDeepColor) {
                    mat.uniforms.uDeepColor.value.copy(deepColor);
                }
                if (mat.uniforms && mat.uniforms.uSunColor) {
                    mat.uniforms.uSunColor.value.copy(sunColor);
                }
            };

            if (this.particles && this.particles.material) setMatColor(this.particles.material);
            if (this.lightspeed && this.lightspeed.material) setMatColor(this.lightspeed.material);
            if (this.sphere && this.sphere.material) {
                setMatColor(this.sphere.material);
                if (this.core && this.core.material) setMatColor(this.core.material);
            }
            if (mode === 'box' || !mode || mode === 'all') {
                if (this.boxOuter) this.boxOuter.children.forEach(c => setMatColor(c.material));
                if (this.boxInner) this.boxInner.children.forEach(c => setMatColor(c.material));
                if (this.boxEdges && this.boxEdges.material) setMatColor(this.boxEdges.material);
            }
            if (mode === 'mandala') {
                if (this.mandalaRings) this.mandalaRings.forEach(r => setMatColor(r.material));
                if (this.mandalaCenter && this.mandalaCenter.material) setMatColor(this.mandalaCenter.material);
            }
            
            if (this.wavesMesh && this.wavesMesh.material) setMatColor(this.wavesMesh.material);
            if (this.lavaBlobs) this.lavaBlobs.forEach(blob => setMatColor(blob.material));
            if (this.lavaGlow && this.lavaGlow.material) setMatColor(this.lavaGlow.material);
            if (this.flames && this.flames.material) setMatColor(this.flames.material);
            if (this.raindrops && this.raindrops.material) setMatColor(this.raindrops.material);
            if (this.petals && this.petals.material) setMatColor(this.petals.material);
            if (this.zenWater && this.zenWater.material) setMatColor(this.zenWater.material);
            if (this.oceanWave && this.oceanWave.material) setMatColor(this.oceanWave.material);
            if (this.oceanFoam && this.oceanFoam.material) setMatColor(this.oceanFoam.material);
            
            if (this.cyberRain && this.cyberRain.material) {
                if (this.cyberRain.material.uniforms && this.cyberRain.material.uniforms.uColor) {
                    this.cyberRain.material.uniforms.uColor.value.set(hex);
                }
            }
            if (this.logoMesh && this.originalLogoImg) {
                this.updateLogoTexture();
            }
            if (this.dragonGroup && this.updateDragonColor) {
                this.updateDragonColor(new THREE.Color(hex));
            }
            if (this.galaxyStars || this.galaxySunMesh) {
                this.updateGalaxyColor(new THREE.Color(hex));
            }
            if (this.cymaticMaterial && this.cymaticMaterial.uniforms?.uColor) {
                this.cymaticMaterial.uniforms.uColor.value.set(hex);
            }
            if (this.cymaticsCore) {
                const classId = this.cymaticsCore.activeClassId || 22;
                this.cymaticsCore.setColor(classId, 1, hex);
                this.cymaticsCore.setColor(classId, 2, secondaryColor);
            }
            if (mode === 'snowflake' || !mode || mode === 'all') {
                if (typeof this.setSnowColor === 'function') {
                    this.setSnowColor(hex);
                }
            }
            if (this._snowData?.material?.uniforms?.uColor) {
                this._snowData.material.uniforms.uColor.value.set(hex);
            }
        } catch (err) {
            console.warn("[Visualizer] setColor encountered a safe-skip error:", err);
        }

        this.renderSingleFrame();
    }

    renderSingleFrame() {
        if (!this.renderer || !this.scene || !this.camera) return;
        this.renderer.clear();
        this.renderer.render(this.scene, this.camera);
    }

    createCircleTexture() {
        // Cache: circle texture never changes, reuse GPU upload
        if (this.textures.circle) return this.textures.circle;

        const size = 32;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        this.textures.circle = new THREE.CanvasTexture(canvas);
        return this.textures.circle;
    }

    render(analyserL, analyserR) {
        if (!this.initialized || !this.renderer || document.hidden || !this.active) {
            this._isRendering = false;
            return;
        }

        // Hardened mutex: prevent multiple concurrent loops
        if (this._isRendering && typeof analyserL === 'number') return;
        this._isRendering = true;

        try {
            if (typeof analyserL === 'number' || (!analyserL && (state.masterAnalyser || state.analyserLeft))) {
                analyserL = (state.masterAnalyser || state.analyserLeft);
                analyserR = state.analyserRight;
            }

            let normBass = 0, normMids = 0, normHighs = 0;
            if (analyserL) {
                const binCount = analyserL.frequencyBinCount;
                if (!this._freqDataArray || this._freqDataArray.length !== binCount) {
                    this._freqDataArray = new Uint8Array(binCount);
                }
                analyserL.getByteFrequencyData(this._freqDataArray);
                
                const sens = typeof this.audioSensitivity === 'number' ? this.audioSensitivity : 1.0;
                let bass = 0; for (let i = 0; i < 15; i++) bass += this._freqDataArray[i];
                normBass = Math.pow((bass / 15) / 255, 0.8) * sens; // Apply power curve for better sensitivity
                let mids = 0; for (let i = 10; i < 100; i++) mids += this._freqDataArray[i];
                normMids = ((mids / 90) / 255) * sens;
                let highs = 0; for (let i = 100; i < 300; i++) highs += this._freqDataArray[i];
                normHighs = ((highs / 200) / 255) * sens;
            }

            const multiplier = Math.max(0.001, this.speedMultiplier || 1.0);
            const now = performance.now() * 0.001;
            if (this.activeModes.has('cymatics') && this.cymaticsCore) {
                const audioData = (window.visualsBeatSync !== false && window.cymaticsAudioSync !== false) ? {
                    bass: normBass || 0,
                    mids: normMids || 0,
                    highs: normHighs || 0
                } : { bass: 0, mids: 0, highs: 0 };
                
                const mouseData = window.cymaticsMouseSync !== false ? {
                    x: this.mouseX || 0,
                    y: this.mouseY || 0
                } : null;
                
                this.cymaticsCore.update(now * multiplier, audioData, mouseData);
            }
            if (!this.lastTime) this.lastTime = now;
            const dt = Math.min(0.1, now - this.lastTime);
            this.lastTime = now;
            
            const visualBeatFreq = state.visualSpeedAuto ? (state.beatFrequency || 10) : (multiplier * 10);
            const beatPulse = (Math.sin(now * Math.PI * 2 * visualBeatFreq) * 0.5) + 0.5;
            
            // Check global beat sync toggle
            const isBeatSyncEnabled = window.visualsBeatSync !== false;
            const vFactor = (this.vibrationEnabled && isBeatSyncEnabled) ? 1.0 : 0.0;
            
            const vBeatPulse = (beatPulse || 0) * vFactor;
            const vNormBass = (normBass || 0) * vFactor;
            const vNormMid = (normMids || 0) * vFactor;
            const vNormTreble = (normHighs || 0) * vFactor;

            // ── Universal Vibration Shake ──────────────────────────────────
            const shakeIntensity = vFactor * (0.02 + vNormBass * 0.15 + vBeatPulse * 0.08);
            const shakeX = (Math.sin(now * 47.3) * Math.cos(now * 31.7)) * shakeIntensity;
            const shakeY = (Math.cos(now * 53.1) * Math.sin(now * 29.3)) * shakeIntensity;
            const shakeZ = (Math.sin(now * 37.9) * Math.cos(now * 43.1)) * shakeIntensity;

            const shakeTargets = [
                this.sphereGroup, this.particleGroup, this.lightspeedGroup, this.lavaGroup,
                this.fireplaceGroup, this.rainforestGroup, this.zenGardenGroup, this.oceanGroup,
                this.wavesGroup, this.cyberGroup, this.boxGroup, this.dragonGroup, this.galaxyGroup, 
                this.mandalaGroup, this.cymaticsGroup, this.snowflakeGroup, this.tsunamiGroup
            ];
            for (const target of shakeTargets) {
                if (target) target.position.set(shakeX, shakeY, shakeZ);
            }

            // ── Update Logic for all active modes ──────────────────────────
            if (this.activeModes.has('galaxy') && this.galaxyGroup) {
                const baseRotY = this.sunRotationSpeedY || 0.002;
                const baseRotZ = this.sunRotationSpeedZ || 0.0005;

                if (this.galaxyStars) {
                    this.galaxyStars.rotation.y += baseRotY * multiplier * 0.5;
                    this.galaxyStars.rotation.z += baseRotZ * multiplier * 0.5;
                }
                
                if (this.galaxySunMesh) {
                    this.galaxySunMesh.rotation.z -= baseRotZ * multiplier * 1.5;
                    this.galaxySunMesh.rotation.y += baseRotY * multiplier * 2.0;

                    const scaleBoost = 1.0 + (vNormBass * 0.15 * (this.galaxySunStyle === 'sun3' ? 2.5 : 1.0));
                    this.galaxySunMesh.scale.setScalar(scaleBoost);
                }
                
                if (this.galaxySunUniforms) {
                    this.galaxySunUniforms.uTime.value = now * multiplier;
                    this.galaxySunUniforms.uBassIntt.value = vNormBass;
                }
            }

            if (this.activeModes.has('sphere') && this.sphere) {
                this.sphere.scale.setScalar(1.0 + (vNormBass * 0.15));
                this.sphere.rotation.y += 0.005 * multiplier;
            }
            if (this.activeModes.has('particles') && this.particleMaterial) {
                const envFlow = window.MindWaveState?.envIntensities?.flow ?? 1.0;
                const flowSpeed = ((0.015 * multiplier) + (vNormBass * 0.08) + (vBeatPulse * 0.05)) * envFlow;
                this.particleMaterial.uniforms.uTime.value = now;
                this.particleMaterial.uniforms.uSpeed.value = flowSpeed * 10;
                this.particleGroup.rotation.z += ((0.001 * multiplier) + (vNormBass * 0.005)) * envFlow;
            }
            if (this.activeModes.has('lightspeed') && this.lightspeedMaterial) {
                this.lightspeedMaterial.uniforms.uTime.value = now;
                this.lightspeedMaterial.uniforms.uSpeed.value = multiplier;
            }
            if (this.activeModes.has('cyber') && this.cyberMaterial) {
                this.cyberMaterial.uniforms.uTime.value = now * multiplier;
            }
            if (this.activeModes.has('waves') && this.wavesMaterial) {
                const envOcean = window.MindWaveState?.envIntensities?.ocean ?? 1.0;
                this.wavesMaterial.uniforms.uTime.value = now * multiplier * 0.5;
                this.wavesMaterial.uniforms.uNormBass.value = vNormBass * envOcean;
                if (this.wavesMaterial.uniforms.uIntensity) {
                    this.wavesMaterial.uniforms.uIntensity.value = envOcean;
                }
            }


            // ── OCEAN / FREQUENCY SWELLS ──────────────────────────────────
            if (this.activeModes.has('ocean') && this.oceanWave && this.oceanWave.material.uniforms) {
                const envOcean = window.MindWaveState?.envIntensities?.ocean ?? 1.0;
                this.oceanWave.material.uniforms.uTime.value = now * multiplier;
                this.oceanWave.material.uniforms.uNormBass.value = vNormBass * envOcean;
                this.oceanWave.material.uniforms.uBeatPulse.value = vBeatPulse * envOcean;

                if (this.oceanFoam) {
                    this.oceanFoam.material.opacity = (0.4 + (vNormBass * 0.3) + (vBeatPulse * 0.2)) * (this.brightnessMultiplier || 1.0) * envOcean;
                }
            }

            // ── BOX / GEOMETRIC PULSE ─────────────────────────────────────
            if (this.activeModes.has('box') && this.boxOuter) {
                this.boxOuter.rotation.x += 0.008 * multiplier + vNormBass * 0.02;
                this.boxOuter.rotation.y += 0.012 * multiplier;
                if (this.boxInner) {
                    this.boxInner.rotation.x -= 0.015 * multiplier;
                    this.boxInner.rotation.y -= 0.01 * multiplier;
                    this.boxInner.scale.setScalar(0.95 + vNormBass * 0.2);
                }
                this.boxOuter.scale.setScalar(1.0 + vNormBass * 0.2);
                if (this.boxEdges) this.boxEdges.rotation.copy(this.boxOuter.rotation);
            }

            // ── DRAGON / SERPENTINE FLIGHT ────────────────────────────────
            if (this.activeModes.has('dragon') && this.dragonBodyInstanced && this.dragonDummy) {
                this.dragonGroup.rotation.y += 0.005 * multiplier;
                const dTime = now * multiplier * 2.0;
                const globalScale = 1.0 + vNormBass * 0.2;

                for (let i = 0; i < this.dragonLength; i++) {
                    const phase = dTime - i * 0.12;
                    const x = Math.sin(phase) * 8;
                    const y = Math.cos(phase * 1.5) * 4 + Math.sin(phase * 0.5) * 3;
                    const z = Math.cos(phase * 0.8) * 8;
                    this.dragonDummy.position.set(x, y, z);

                    const nextPhase = phase + 0.1;
                    const nx = Math.sin(nextPhase) * 8;
                    const ny = Math.cos(nextPhase * 1.5) * 4 + Math.sin(nextPhase * 0.5) * 3;
                    const nz = Math.cos(nextPhase * 0.8) * 8;
                    this.dragonDummy.lookAt(nx, ny, nz);

                    const taper = 1.0 - (i / this.dragonLength) * 0.8;
                    const breath = 1.0 + Math.sin(phase * 4) * 0.15 * (0.5 + vNormBass);
                    this.dragonDummy.scale.setScalar(taper * breath * globalScale);
                    this.dragonDummy.updateMatrix();

                    this.dragonBodyInstanced.setMatrixAt(i, this.dragonDummy.matrix);
                    if (this.dragonGlowInstanced) this.dragonGlowInstanced.setMatrixAt(i, this.dragonDummy.matrix);

                    if (i === 0 && this.dragonHead) {
                        this.dragonHead.position.copy(this.dragonDummy.position);
                        this.dragonHead.quaternion.copy(this.dragonDummy.quaternion);
                        this.dragonHead.scale.copy(this.dragonDummy.scale).multiplyScalar(1.4);
                    }
                }
                this.dragonBodyInstanced.instanceMatrix.needsUpdate = true;
                if (this.dragonGlowInstanced) this.dragonGlowInstanced.instanceMatrix.needsUpdate = true;

                if (this.dragonPearlGroup) {
                    const pearlPhase = dTime + 0.5;
                    this.dragonPearlGroup.position.set(Math.sin(pearlPhase) * 9, Math.cos(pearlPhase * 1.5) * 5 + Math.sin(pearlPhase * 0.5) * 4, Math.cos(pearlPhase * 0.8) * 9);
                    this.dragonPearlGroup.rotation.x += 0.08 * multiplier;
                    this.dragonPearlGroup.rotation.y += 0.12 * multiplier;
                }
            }

            // ── MANDALA / HARMONIC RINGS ──────────────────────────────────
            if (this.activeModes.has('mandala') && this.mandalaRings) {
                this.mandalaRings.forEach((ring, i) => {
                    if (ring.userData && ring.userData.speed) {
                        ring.rotation.z += ring.userData.speed * multiplier + vNormBass * 0.005;
                    }
                    const p = 1.0 + vBeatPulse * 0.1 * (i + 1) * 0.3;
                    ring.scale.setScalar(p);
                });
                if (this.mandalaCenter) {
                    this.mandalaCenter.rotation.z -= 0.01 * multiplier;
                    this.mandalaCenter.scale.setScalar(1.0 + vNormBass * 0.3);
                }
            }

            if (this.activeModes.has('tsunami') && this.tsunamiMaterial) {
                const spd = multiplier * 0.5 * (1.0 + vBeatPulse * 0.2);
                const loopActive = this.tsunamiMaterial.uniforms.uLoopActive.value;
                const amp = this.tsunamiMaterial.uniforms.uAmplitude.value;
                
                // Always increment time so foam/mist keep moving
                this.tsunamiMaterial.uniforms.uTime.value += dt * spd;
                
                // JS-based Slider Animation Loop
                if (this.tsunamiAnimState && this.tsunamiAnimState.active) {
                    this.tsunamiAnimState.phase += dt; // phase is now strictly in seconds
                    if (this.tsunamiAnimState.phase > 10.0) {
                        this.tsunamiAnimState.phase = 0.0;
                    }
                    
                    let time = this.tsunamiAnimState.phase;
                    let newAmp = this.tsunamiAnimState.startAmp;
                    let newCurl = this.tsunamiAnimState.startCurl;
                    let newOffset = 0.0;
                    
                    // PHASE 1 (0-2s): Swell moves in from left to center
                    if (time < 2.0) {
                        let p = time / 2.0;
                        let ease = 1.0 - Math.pow(1.0 - p, 3.0);
                        newOffset = -300.0 + (300.0 * ease);
                    } 
                    // PHASE 2 (2-4s): Wave holds center, curl builds into a massive barrel
                    else if (time < 4.0) {
                        newOffset = 0.0;
                        let p = (time - 2.0) / 2.0;
                        let ease = 1.0 - Math.pow(1.0 - p, 3.0);
                        newCurl = this.tsunamiAnimState.startCurl + (4.0 - this.tsunamiAnimState.startCurl) * ease;
                    } 
                    // PHASE 3 (4-9s): PAUSE for 5 seconds surfing the barrel
                    else if (time < 9.0) {
                        newOffset = 0.0;
                        newCurl = 4.0;
                    }
                    // PHASE 4 (9-10s): CRASH! Wave collapses into the ocean
                    else {
                        newOffset = 0.0;
                        newCurl = 4.0; 
                        let p = (time - 9.0) / 1.0;
                        let ease = p * p; // Accelerate downward
                        newAmp = this.tsunamiAnimState.startAmp * (1.0 - ease); // Collapse amplitude to 0
                    }
                    
                    this.tsunamiMaterial.uniforms.uAmplitude.value = newAmp;
                    this.tsunamiMaterial.uniforms.uCurl.value = newCurl;
                    if (this.tsunamiMaterial.uniforms.uWaveOffset) {
                        this.tsunamiMaterial.uniforms.uWaveOffset.value = newOffset;
                    }
                    
                    // Safely update the HTML sliders if present
                    if (typeof window !== 'undefined' && window.document) {
                        const curlSlider = document.getElementById('tsunamiCurlSlider');
                        const curlVal = document.getElementById('tsunamiCurlVal');
                        if (curlSlider && curlVal) {
                            curlSlider.value = newCurl;
                            curlVal.textContent = newCurl.toFixed(1);
                        }
                    }
                } else {
                    // Loop is off, reset offset to center
                    if (this.tsunamiMaterial.uniforms.uWaveOffset) {
                        this.tsunamiMaterial.uniforms.uWaveOffset.value = 0.0;
                    }
                }

                const t = this.tsunamiMaterial.uniforms.uTime.value;
                if (this.customColor) {
                    this.tsunamiMaterial.uniforms.uColor.value.copy(this.customColor);
                    this.tsunamiMaterial.uniforms.uHasCustomColor.value = 1.0;
                    if (this.tsunamiSun && this.tsunamiSun.material) {
                        this.tsunamiSun.material.color.copy(this.customColor);
                    }
                } else if (this.rainbowMode && this.currentColorHsl) {
                    this.tsunamiMaterial.uniforms.uColor.value.setHSL(this.currentColorHsl.h, this.currentColorHsl.s, this.currentColorHsl.l);
                    this.tsunamiMaterial.uniforms.uHasCustomColor.value = 1.0; // Rainbow is also custom color
                    if (this.tsunamiSun && this.tsunamiSun.material) {
                        this.tsunamiSun.material.color.setHSL(this.currentColorHsl.h, this.currentColorHsl.s, this.currentColorHsl.l);
                    }
                } else {
                    this.tsunamiMaterial.uniforms.uHasCustomColor.value = 0.0;
                    if (this.tsunamiSun && this.tsunamiSun.material) {
                        // Default yellow sun for default ocean
                        this.tsunamiSun.material.color.setHex(0xffcc00);
                    }
                }
                
                // CINEMATIC SURFING CAMERA
                if (this.tsunamiGroup && this.tsunamiGroup.children.length > 0) {
                    const mesh = this.tsunamiGroup.children[0];
                    const t = this.tsunamiMaterial.uniforms.uTime.value;
                    const amp = this.tsunamiMaterial.uniforms.uAmplitude.value;
                    const targetX = -30.0 - (amp - 1.0) * 15.0; // Push further back if wave is bigger
                    const targetY = -20.0; // Keep flat ocean surface at constant height

                    if (loopActive > 0.5) {
                        const progress = Math.min(t / 12.0, 1.0);
                        const ease = 1.0 - Math.pow(1.0 - progress, 3.0);
                        
                        // Start far outside, then slide into the barrel
                        mesh.position.x = -110.0 + ((110.0 + targetX) * ease);
                        mesh.position.y = targetY + Math.sin(t * 3.0) * 1.5;
                    } else {
                        // Static inside the barrel perfectly centered relative to amplitude
                        mesh.position.x = targetX;
                        mesh.position.y = targetY + Math.sin(t * 3.0) * 1.5; // keep surfing motion
                    }
                }
            }

            // ── Global Scene Dimmer ──────────────────────────────────────
            if (this.dimmerPlane) {
                const dimmerVal = (state && state.screenDimmer !== undefined) ? state.screenDimmer : 0;
                this.dimmerPlane.material.opacity = dimmerVal;
            }

            // ── Lotus / Logo ──────────────────────────────────────────────
            if (this.logoMesh) {
                const lotusMode = state.lotusState || 'auto';
                
                let lotusBeatPulse = beatPulse;
                if (lotusMode === 'heartbeat') {
                    if (state.lotusHeartbeatSync) {
                        // Blend the smooth auto-synced beatPulse with actual raw bass hits
                        lotusBeatPulse = Math.min(1.0, beatPulse * 0.7 + vNormBass * 0.8);
                    } else {
                        const hbFreq = (state.lotusHeartbeatBpm || 11) / 60.0;
                        lotusBeatPulse = (Math.sin(now * Math.PI * 2 * hbFreq) * 0.5) + 0.5;
                    }
                }
                
                let lotusAlpha = 0.8;
                if (lotusMode === 'faded') lotusAlpha = 0.15;
                else if (lotusMode === 'full') lotusAlpha = 1.0;
                else if (lotusMode === 'heartbeat') lotusAlpha = 0.2 + 0.8 * lotusBeatPulse;
                else if (lotusMode === 'manual') lotusAlpha = state.lotusOpacity !== undefined ? state.lotusOpacity : 0.8;
                else lotusAlpha = 0.4 + (vNormBass * 0.6);

                if (this._lotusCurrentOpacity === undefined) this._lotusCurrentOpacity = 0.8;
                this._lotusCurrentOpacity += (lotusAlpha - this._lotusCurrentOpacity) * 0.1;
                this.logoMesh.material.opacity = this._lotusCurrentOpacity;
                
                if (lotusMode === 'heartbeat') {
                    this.logoMesh.scale.setScalar(1.0 + (lotusBeatPulse * 0.15));
                } else {
                    this.logoMesh.scale.setScalar(1.0 + vNormBass * 0.05 + vBeatPulse * 0.02);
                }
            }

            // ── LAVA BLOBS / THERMAL FLUIDS ──────────────────────────────
            if (this.activeModes.has('lava') && this.lavaBlobs && this.lavaUniforms) {
                const envLava = window.MindWaveState?.envIntensities?.lava ?? 1.0;
                this.lavaUniforms.uTime.value = now * multiplier;
                this.lavaUniforms.uIntensity.value = vNormBass * envLava;

                this.lavaBlobs.forEach((blob, i) => {
                    const d = blob.userData;
                    const spdMult = multiplier * (1.0 + vNormBass * 0.8);
                    
                    if (d.state === 'heating') {
                        d.temperature += d.heatRate * dt * spdMult;
                        if (d.temperature >= 1.0) { d.temperature = 1.0; d.state = 'rising'; }
                    } else if (d.state === 'rising') {
                        blob.position.y += d.riseSpeed * spdMult;
                        if (blob.position.y >= d.floatMax) d.state = 'cooling';
                    } else if (d.state === 'cooling') {
                        d.temperature -= d.coolRate * dt * spdMult;
                        if (d.temperature <= 0.0) { d.temperature = 0.0; d.state = 'falling'; }
                    } else if (d.state === 'falling') {
                        blob.position.y -= d.fallSpeed * spdMult;
                        if (blob.position.y <= d.floatMin) d.state = 'heating';
                    }
                    
                    // Horizontal Thermal Drift
                    blob.position.x += Math.sin(now * d.driftSpeed + d.driftPhase) * 0.02 * spdMult;

                    // Push unified shader vector (x, y, z, size*temp)
                    if (this.lavaUniforms.uBlobs.value[i]) {
                        const effectiveRadius = d.baseSize * (0.8 + 0.5 * d.temperature);
                        this.lavaUniforms.uBlobs.value[i].set(blob.position.x, blob.position.y, blob.position.z, effectiveRadius);
                    }
                });
            }

            // ── SNOWFALL / CRYSTAL DRIFT ──────────────────────────────────
            if (this.snowflakeGroup && this.snowflakeGroup.visible && this._snowData) {
                const s = this._snowData;
                const pos = s.points.geometry.attributes.position.array;
                const spdMult = multiplier * 2.0;

                for (let i = 0; i < s.count; i++) {
                    const i3 = i * 3;
                    
                    // Vertical Fall
                    pos[i3 + 1] -= s.speeds[i] * spdMult;

                    // Horizontal Drift (Sinusoidal)
                    let dx = Math.sin(now * s.driftFreqs[i] + s.phases[i]) * s.drifts[i] * spdMult * (this.snowDriftMultiplier !== undefined ? this.snowDriftMultiplier : 1.0);
                    pos[i3] += dx;

                    // Wrap positions
                    if (pos[i3 + 1] < -32) pos[i3 + 1] = 32;
                    if (pos[i3] > 45) pos[i3] = -45;
                    if (pos[i3] < -45) pos[i3] = 45;
                }
                s.points.geometry.attributes.position.needsUpdate = true;

                // Animate Hero Snowflakes
                if (s.spinMeshes) {
                    const heroPulse = 1.0 + (vNormBass || 0) * 0.15;
                    const spinRate = this.snowSpinRate !== undefined ? this.snowSpinRate : 1.0;
                    s.spinMeshes.forEach((mesh, idx) => {
                        mesh.rotation.z += s.spinSpeeds[idx] * spdMult * spinRate;
                        mesh.rotation.y += s.spinSpeeds[idx] * 0.8 * spdMult * spinRate;
                        mesh.position.y -= (s.spinSpeeds[idx] * 0.1) * spdMult;
                        mesh.scale.setScalar(heroPulse);
                        if (mesh.position.y < -25) mesh.position.y = 25;
                    });
                }
                
                // Sync Intensity with Audio & Drive 3D Y-Axis Spin
                if (s.material && s.material.uniforms) {
                    if (s.material.uniforms.uIntensity) s.material.uniforms.uIntensity.value = 0.2 + vNormBass * 0.8;
                    if (s.material.uniforms.uTime) s.material.uniforms.uTime.value = now;
                }
                // Keep group stationary in forward frustum; individual crystals tumble in shader
            }

            // ── RAINFOREST / ZEN GARDEN ───────────────────────────────────
            if (this.activeModes.has('rainforest') && this.rainMaterial) {
                const spd = multiplier * 0.8 * (1.0 + vBeatPulse * 0.3);
                this.rainMaterial.uniforms.uTime.value = now;
                this.rainMaterial.uniforms.uSpeed.value = spd;
                this.rainMaterial.uniforms.uIntensity.value = (0.5 + (vNormBass * 0.2) + (vBeatPulse * 0.2)) * (this.brightnessMultiplier || 1.0);
            }

            if (this.activeModes.has('zengarden') && this.petalMaterial) {
                const spd = multiplier * 0.3 * (1.0 + vBeatPulse * 0.5);
                this.petalMaterial.uniforms.uTime.value = now;
                this.petalMaterial.uniforms.uSpeed.value = spd;
                if (this.zenWater) this.zenWater.material.opacity = (0.3 + (vBeatPulse * 0.2)) * (this.brightnessMultiplier || 1.0);
            }

            // ── FIREPLACE / RADIANT ENERGY ───────────────────────────────
            if (this.activeModes.has('fireplace') && this.fireMesh && this.fireMesh.material && this.fireMesh.material.uniforms) {
                const flicker = 0.8 + 0.2 * Math.sin(now * 15.0) * Math.sin(now * 7.0);
                const fireUniforms = this.fireMesh.material.uniforms;
                
                if (fireUniforms.uTime) fireUniforms.uTime.value = now * 1.5 * multiplier;
                if (fireUniforms.uIntensity) fireUniforms.uIntensity.value = flicker + vNormBass * 0.5;
                
                if (this.fireLight) {
                    this.fireLight.intensity = (2.0 + vNormBass * 5.0) * flicker;
                }
            }

            // ── Frame Limiter & Adaptive LOD ──────────────────────────────
            const nowTime = performance.now();
            const frameTime = nowTime - (this._lastFrameStartTime || nowTime);
            this._lastFrameStartTime = nowTime;

            // Track FPS for adaptive degradation
            if (this._fpsRingBuffer) {
                this._fpsRingBuffer[this._fpsRingIndex] = frameTime;
                this._fpsRingIndex = (this._fpsRingIndex + 1) % 60;
                this._fpsRingCount = Math.min(60, this._fpsRingCount + 1);

                if (this._fpsRingCount === 60) {
                    let avgFrameTime = 0;
                    for (let i = 0; i < 60; i++) avgFrameTime += this._fpsRingBuffer[i];
                    avgFrameTime /= 60;

                    const currentFPS = 1000 / avgFrameTime;
                    // Add 8 second grace period after boot to ignore shader compilation frame drops
                    if (!this._appStartTime) this._appStartTime = performance.now();
                    if (currentFPS < 35 && (nowTime - (this._lastLodDegradation || 0) > 3000) && (nowTime - this._appStartTime > 8000)) {
                        this.degradeLOD();
                        this._lastLodDegradation = nowTime;
                        // Reset buffer to avoid rapid double-degradation
                        this._fpsRingCount = 0;
                    }
                }
            }

            const targetFrameInterval = 1000 / (this.targetFPS || 60);
            if (nowTime - this.lastFrameRenderTime >= targetFrameInterval) {
                this.renderer.autoClear = !this.activeModes.has('lightspeed');
                if (this.renderer.autoClear) this.renderer.clear();
                
                // Audio level for PostProcessing and Swarms
                const audioLevel = (vNormBass + ((normMids || 0) * vFactor) + vNormTreble) / 3.0;
                const dt = nowTime - this.lastFrameRenderTime;

                // Update Swarm
                if (this.particleSwarm && this.activeModes.has('cymatics')) {
                    this.particleSwarm.update(Math.min(dt * 0.001, 0.1), audioLevel);
                }

                // Draw 3D Scene
                if (this.postProcessor && this.currentLodLevel !== 'low') {
                    this.postProcessor.render(this.scene, this.camera, Math.min(dt * 0.001, 0.1), audioLevel);
                } else {
                    this.renderer.render(this.scene, this.camera);
                }

                // DRAW 2D OVERLAYS
                if (this.activeModes.has('matrix')) {
                    this.renderMatrixOverlay();
                }

                this.lastFrameRenderTime = nowTime;
            }

        } catch (err) {
            console.error("[Visualizer] Render Loop Error:", err);
            // On severe error, we might want to deactivate visuals to prevent system freeze
            if (err.name === 'TypeError' && err.message.includes('uniforms')) {
                 console.warn("[Visualizer] Shader not ready, skipping frame...");
            }
        } finally {
            this._isRendering = false;
        }

        // Always queue next frame
        if (this.active && !document.hidden) {
            state.animationId = requestAnimationFrame(() => this.render((state.masterAnalyser || state.analyserLeft), state.analyserRight));
        } else {
            state.animationId = null;
        }
    }

    setCyberColor(hexColor) {
        this.cyberConfig.color = hexColor;
        this.cyberConfig.rainbow = false;
        this.cyberColorCustomized = true;
        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uColor) {
            this.cyberMaterial.uniforms.uColor.value.set(hexColor);
            this._tempColor.set(hexColor);
            this._tempColor.r += (1 - this._tempColor.r) * 0.8;
            this._tempColor.g += (1 - this._tempColor.g) * 0.8;
            this._tempColor.b += (1 - this._tempColor.b) * 0.8;
            if (this.cyberMaterial.uniforms.uHeadColor) {
                this.cyberMaterial.uniforms.uHeadColor.value.copy(this._tempColor);
            }
            if (this.cyberMaterial.uniforms.uRainbow) this.cyberMaterial.uniforms.uRainbow.value = 0.0;
        }
    }

    setMatrixColor(hexColor) {
        this.matrixConfig.color = hexColor;
        this.matrixConfig.rainbow = false;
        this.matrixColor = hexColor;
        this.matrixRainbowMode = false;
        const streams = this.matrixStreams || this.matrixCyberStreams;
        if (streams) {
            streams.forEach(stream => { stream.color = hexColor; });
        }
    }

    getAverageFrequency(startIndex, endIndex) {
        let analyser = state.masterAnalyser || state.analyserLeft || state.analyserRight;
        if (!analyser) return 0;
        // Reuse cached buffer instead of allocating new Uint8Array every call
        const binCount = analyser.frequencyBinCount;
        if (!this._freqDataArray || this._freqDataArray.length !== binCount) {
            this._freqDataArray = new Uint8Array(binCount);
        }
        const dataArray = this._freqDataArray;
        analyser.getByteFrequencyData(dataArray);
        if (startIndex === undefined) startIndex = 0;
        if (endIndex === undefined) endIndex = dataArray.length;
        let sum = 0, count = 0;
        for (let i = startIndex; i < endIndex && i < dataArray.length; i++) { sum += dataArray[i]; count++; }
        return count > 0 ? sum / count : 0;
    }

    setMouseInfluence(val) {
        this.mouseInfluence = val;
    }

    setGlobalSpeed(speed) {
        this.speedMultiplier = speed;
        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uSpeed) {
            this.cyberMaterial.uniforms.uSpeed.value = 1.0 + (speed - 1.0) * 0.5;
        }
    }

    setGlobalBrightness(brightness) {
        this.brightnessMultiplier = brightness;
        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uBrightness) {
            this.cyberMaterial.uniforms.uBrightness.value = brightness;
        }
        if (this.particleMaterial && this.particleMaterial.uniforms && this.particleMaterial.uniforms.uIntensity) {
            this.particleMaterial.uniforms.uIntensity.value = brightness;
        }
        if (this.petalMaterial && this.petalMaterial.uniforms && this.petalMaterial.uniforms.uIntensity) {
            this.petalMaterial.uniforms.uIntensity.value = brightness * 0.8; // Maintain original base opacity ratio
        }
    }

    setCyberBrightness(brightness) {
        this.cyberConfig.brightness = brightness;
        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uBrightness) {
            this.cyberMaterial.uniforms.uBrightness.value = brightness;
        }
    }

    setMatrixBrightness(brightness) {
        this.matrixConfig.brightness = brightness;
    }

    // --- CYBER (UI) -> Internal Cyber (2D Overlay) ---
    setCyberSpeed(speed) {
        this.cyberConfig.speed = speed;
        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uSpeed) {
            this.cyberMaterial.uniforms.uSpeed.value = speed;
        }
    }
    setCyberLength(length) {
        this.cyberConfig.length = length;
        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uTailLength) {
            this.cyberMaterial.uniforms.uTailLength.value = length;
        }
    }

    // --- MATRIX (UI) -> Internal Matrix (2D Overlay) ---
    setMatrixSpeed(speed) {
        this.matrixConfig.speed = speed;
    }
    setMatrixLength(length) {
        this.matrixConfig.length = length;
    }
    setCyberRainbow(isRainbow) {
        this.cyberConfig.rainbow = isRainbow;
        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uRainbow) {
            this.cyberMaterial.uniforms.uRainbow.value = isRainbow ? 1.0 : 0.0;
        }
    }
    setMatrixRainbow(isRainbow) {
        this.matrixConfig.rainbow = isRainbow;
        this.matrixRainbowMode = isRainbow;
        if (!isRainbow) {
            const hex = this.matrixConfig.color || '#00FF41';
            const streams = this.matrixStreams || this.matrixCyberStreams;
            if (streams) {
                streams.forEach(stream => { stream.color = hex; });
            }
        }
    }

    setCymaticsRainbow(isRainbow) {
        console.log('[DEBUG] setCymaticsRainbow called:', isRainbow);
        if (this.cymaticsCore) {
            this.cymaticsCore.setRainbow(isRainbow);
        }
    }

    setCameraRotation(pitch, yaw, roll) {
        this.cameraPitch = pitch * Math.PI / 180;
        this.cameraYaw = yaw * Math.PI / 180;
        this.cameraRoll = roll * Math.PI / 180;
        this.updateCameraRotation();
    }

    updateCameraRotation() {
        if (!this.scene) return;
        // Apply rotation to the scene to orbit the camera effectively, since Cymatics bypasses scene matrices
        this.scene.rotation.set(this.cameraPitch, this.cameraYaw, this.cameraRoll);
    }

    setAudioSensitivity(val) {
        this.audioSensitivity = val;
    }

    setGeoComplexity(val) {
        this.geoComplexity = val;
        // Optionally pass to specific engines here
    }

    setBatterySaver(enabled) {
        this.batterySaver = enabled;
        this.targetFPS = enabled ? 30 : 60;
        const maxPixelRatio = enabled ? 1.0 : 2.0;
        if (this.renderer) {
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
            this.resize(); // Trigger resize to apply new pixel ratio
        }
        console.log(`[Visualizer] Battery Saver ${enabled ? 'ENABLED (30fps/1x)' : 'DISABLED (60fps/2x)'}`);
    }

    degradeLOD() {
        if (!this.renderer) return;

        if (this.currentLodLevel === 'high') {
            console.log('[Visualizer] FPS dropping. Degrading LOD to Medium (Pixel Ratio: 1.0)');
            this.renderer.setPixelRatio(1.0);
            this.currentLodLevel = 'medium';
            this.resize();
        } else if (this.currentLodLevel === 'medium') {
            console.log('[Visualizer] FPS dropping. Degrading LOD to Low (Pixel Ratio: 0.75)');
            this.renderer.setPixelRatio(0.75); // Extreme cut for weak GPUs
            this.currentLodLevel = 'low';
            this.resize();
        }
    }

    updateCyberStrings() {
        return this.updateMatrixStrings();
    }

    updateMatrixStrings() {
        const streams = this.matrixStreams || this.matrixCyberStreams;
        if (!streams) return;

        let isTextMode = false;
        let textToSpell = "MINDWAVE🪷";
        const config = this.matrixConfig;

        if (config.logicMode === 'custom' || config.logicMode === 'txt') {
            isTextMode = true;
            textToSpell = "🪷" + (config.customText || "WELCOME TO MINDWAVE");
        } else if (config.logicMode === 'mindwave' || config.logicMode === 'mw') {
            isTextMode = true;
            textToSpell = "MINDWAVE🪷";
        }

        const cyberStrict = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
        const alphaNumericMix = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const matrixDataMix = "0123456789·:.-+x[]<>/\\∆ΣΩ∞";

        // Generate a huge enough buffer so even the longest UI slider settings never clip!
        const MAX_BUFFER = 100;

        // Clear chars and replace without disrupting their position
        streams.forEach(stream => {
            stream.chars = []; // Explicitly reset buffer
            stream.isTextMode = isTextMode; // Used for render-time flicker logic

            if (isTextMode && textToSpell.length > 0) {
                // To spell Normal (Top-to-Bottom) where chars[0] leads at the bottom:
                const wordChars = [...textToSpell].reverse();
                stream.wordLength = wordChars.length;
                for (let c = 0; c < MAX_BUFFER; c++) {
                    stream.chars.push(wordChars[c % wordChars.length]);
                }
            } else if (config.logicMode === 'matrix' || config.logicMode === 'interstellar' || config.logicMode === 'int') {
                for (let c = 0; c < MAX_BUFFER; c++) {
                    stream.chars.push(matrixDataMix.charAt(Math.floor(Math.random() * matrixDataMix.length)));
                }
            } else { // RND / Random -> Cyber style
                for (let c = 0; c < MAX_BUFFER; c++) {
                    stream.chars.push(cyberStrict.charAt(Math.floor(Math.random() * cyberStrict.length)));
                }
            }
        });
    }

    setCyberLogicMode(mode, text) {
        this.cyberConfig.logicMode = mode;
        if (text !== undefined) this.cyberConfig.customText = text;

        if (this.cyberMaterial && this.cyberMaterial.uniforms && this.cyberMaterial.uniforms.uTexture) {
            const oldTex = this.cyberMaterial.uniforms.uTexture.value;
            const newTexture = this.createCyberTexture(this.cyberConfig);
            this.cyberMaterial.uniforms.uTexture.value = newTexture;
            this.cyberMaterial.needsUpdate = true;
            if (oldTex) oldTex.dispose();
        }
        this.initCyber();
    }

    setMatrixLogicMode(mode, text) {
        this.matrixConfig.logicMode = mode;
        if (text !== undefined) this.matrixConfig.customText = text;
        this.updateMatrixStrings();
    }

    setCyberAngle(degrees) {
        this.cyberConfig.angle = degrees;
        this.currentCyberAngle = degrees;
        if (this.cyberRotationGroup) {
            this.cyberRotationGroup.rotation.z = THREE.MathUtils.degToRad(-degrees);
        }
    }

    setMatrixAngle(degrees) {
        this.matrixConfig.angle = degrees;
    }

    setVibrationEnabled(enabled) {
        this.vibrationEnabled = enabled;
    }

    updateLogoTexture() {
        if (!this.originalLogoImg) return;
        const renderSize = 512;
        // Reuse offscreen canvas instead of creating a new one each time
        if (!this._logoRenderCanvas) {
            this._logoRenderCanvas = document.createElement("canvas");
            this._logoRenderCanvas.width = renderSize;
            this._logoRenderCanvas.height = renderSize;
        }
        const canvas = this._logoRenderCanvas;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.clearRect(0, 0, renderSize, renderSize);

        ctx.drawImage(this.originalLogoImg, 0, 0, renderSize, renderSize);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        const themeName = document.body.dataset.theme || 'default';
        const currentTheme = THEMES[themeName] || THEMES.default;
        const secondaryHex = currentTheme.secondary || currentTheme.accent || '#ffffff';

        const manColor = (this.customColors && this.customColors['mandala']) ? this.customColors['mandala'] : this.customColor;
        const accentHex = manColor ? manColor.getHex() : parseInt(currentTheme.accent.replace('#', ''), 16);
        const secondaryInt = parseInt(secondaryHex.replace('#', ''), 16);

        const accentR = (accentHex >> 16) & 255;
        const accentG = (accentHex >> 8) & 255;
        const accentB = accentHex & 255;

        const secondaryR = (secondaryInt >> 16) & 255;
        const secondaryG = (secondaryInt >> 8) & 255;
        const secondaryB = secondaryInt & 255;

        this.themeType = document.body.dataset.themeType || "dark";
        const isLight = (this.themeType === "light");

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
            
            // Discard low alpha to remove the drop shadow, but smoothly map the rest to keep anti-aliasing perfectly crisp
            if (a < 60) {
                data[i + 3] = 0;
                continue;
            } else {
                // Map 60-255 back to 0-255 for smooth anti-aliased edges
                data[i + 3] = (a - 60) * 1.307;
            }

            // Detect M and W (brightest parts of original logo)
            if (r > 200 && g > 200 && b > 200) {
                // PRIMARY ACCENT for M/W
                data[i] = accentR;
                data[i + 1] = accentG;
                data[i + 2] = accentB;
            } else {
                // CURATED SECONDARY for petals/outlines
                data[i] = secondaryR;
                data[i + 1] = secondaryG;
                data[i + 2] = secondaryB;
            }
        }
        ctx.putImageData(imageData, 0, 0);

        const texture = new THREE.CanvasTexture(canvas);
        texture.minFilter = THREE.LinearMipMapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        // Ensure single triangle texture mapping doesn't tile visible edges
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        
        if (this.renderer) {
            texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        }

        if (!this.logoMesh) {
            const geometry = new THREE.BufferGeometry();
            const w = 5.625;
            const h = 4.78;
            const vertices = new Float32Array([
                -w/2, -h/2, 0.0,
                 w * 1.5, -h/2, 0.0,
                -w/2,  h * 1.5, 0.0
            ]);
            const uvs = new Float32Array([
                 0.0,  0.0,
                 2.0,  0.0,
                 0.0,  2.0
            ]);
            geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
            geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
            
            const material = new THREE.MeshBasicMaterial({
                map: texture,
                transparent: true,
                opacity: 0.8,
                color: 0xffffff,
                depthTest: false,
                depthWrite: false
            });

            this.logoMesh = new THREE.Mesh(geometry, material);
            this.logoMesh.position.set(0, 0, -10);
            this.logoMesh.renderOrder = 999;
            this.scene.add(this.logoMesh);
            
            // Add a global dimmer plane attached to the camera, behind the logo but in front of everything else
            if (this.camera && !this.dimmerPlane) {
                const dimGeom = new THREE.BufferGeometry();
                const dw = 2000;
                const dh = 2000;
                const dimVerts = new Float32Array([
                    -dw/2, -dh/2, 0,
                     dw * 1.5, -dh/2, 0,
                    -dw/2,  dh * 1.5, 0
                ]);
                dimGeom.setAttribute('position', new THREE.BufferAttribute(dimVerts, 3));
                
                this.dimmerPlane = new THREE.Mesh(dimGeom, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false }));
                this.dimmerPlane.renderOrder = 998;
                this.dimmerPlane.position.z = -5; // Attach in front of camera
                this.camera.add(this.dimmerPlane);
                this.scene.add(this.camera); // Ensure camera is in scene
            }
        } else {
            const oldMap = this.logoMesh.material.map;
            this.logoMesh.material.map = texture;
            this.logoMesh.material.needsUpdate = true;
            if (oldMap) oldMap.dispose();
        }
    }
    initOverlayLogo() {
        if (this.logoMesh) return;

        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = './mindwave-logo-icon.png';
        img.onload = () => {
            this.originalLogoImg = img;
            this.updateLogoTexture();

            // Apply pending opacity if any
            if (this.targetLogoOpacity !== undefined) {
                this.setLogoOpacity(this.targetLogoOpacity);
            } else {
                this.setLogoOpacity(0.8);
            }
        };
        img.onerror = (err) => {
            console.warn('[Visualizer] Failed to load logo:', err);
        };
    }

    setLogoOpacity(targetOpacity) {
        this.targetLogoOpacity = targetOpacity;

        // Update 3D Logo Mesh
        if (this.logoMesh && this.logoMesh.material) {
            this.logoMesh.material.opacity = targetOpacity * this.brightnessMultiplier;
        } else if (!this.logoMesh && targetOpacity > 0) {
            this.initOverlayLogo();
        }
    }

    
    applyCymaticClassAndVariation(classId, variationId) {
        if (!this.cymaticsCore) return;
        this.cymaticsCore.setPattern(classId, variationId);
        if (!this.activeModes.has('cymatics')) {
            this.toggleMode('cymatics');
        }
    }

    setCymaticColor(arg1, arg2, arg3) {
        if (!this.cymaticsCore) return;
        if (arg3 !== undefined) {
            // New signature: classId, colorIndex, hex
            this.cymaticsCore.setColor(arg1, arg2, arg3);
        } else if (arg1 !== undefined) {
            // Old signature fallback: hex
            const hex = arg1;
            const classId = this.cymaticsCore.activeClassId || 22;
            this.cymaticsCore.setColor(classId, 1, hex);
        }
    }

    setCymaticColor2(hex) {
        if (!this.cymaticsCore) return;
        const classId = this.cymaticsCore.activeClassId || 22;
        this.cymaticsCore.setColor(classId, 2, new THREE.Color(hex));
    }

    setCymaticColor3(hex) {
        if (!this.cymaticsCore) return;
        const classId = this.cymaticsCore.activeClassId || 22;
        this.cymaticsCore.setColor(classId, 3, new THREE.Color(hex));
    }

    setCymaticParam(classId, paramName, value) {
        if (!this.cymaticsCore) return;
        this.cymaticsCore.setParam(classId, paramName, value);
    }

    dispose() {
        this.active = false;
        if (state.animationId) { cancelAnimationFrame(state.animationId); state.animationId = null; }

        // Remove event listeners to prevent memory leaks
        window.removeEventListener('resize', this.resize);
        window.removeEventListener('resize', this.resizeOverlayCanvas);
        window.removeEventListener('mindwave:layout-change', this.handleLayoutChange);
        if (this._boundSafeMode) window.removeEventListener('mindwave:safe-mode-start', this._boundSafeMode);
        if (this._boundVisibilityChange) document.removeEventListener('visibilitychange', this._boundVisibilityChange);
        if (this._boundThemeChange) window.removeEventListener('themeChanged', this._boundThemeChange);
        if (this.canvas) {
            if (this._boundContextLost) this.canvas.removeEventListener('webglcontextlost', this._boundContextLost);
            if (this._boundContextRestored) this.canvas.removeEventListener('webglcontextrestored', this._boundContextRestored);
        }
        if (this._boundCymaticPointer) {
            window.removeEventListener('mousemove', this._boundCymaticPointer);
            window.removeEventListener('touchmove', this._boundCymaticPointer);
            this._boundCymaticPointer = null;
        }

        // Dispose all Three.js resources to prevent GPU memory leaks
        const disposeGroup = (group) => {
            if (!group) return;
            while (group.children.length > 0) {
                const child = group.children[0];
                group.remove(child);
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (child.material.map) child.material.map.dispose();
                    if (child.material.uniforms) {
                        for (const key in child.material.uniforms) {
                            const u = child.material.uniforms[key];
                            if (u && u.value && u.value.dispose) u.value.dispose();
                        }
                    }
                    child.material.dispose();
                }
                if (child.children && child.children.length) {
                    child.traverse((c) => {
                        if (c.geometry) c.geometry.dispose();
                        if (c.material) {
                            if (c.material.map) c.material.map.dispose();
                            c.material.dispose();
                        }
                    });
                }
            }
        };

        const groups = [
            this.sphereGroup, this.particleGroup, this.lightspeedGroup, this.lavaGroup,
            this.fireplaceGroup, this.rainforestGroup, this.zenGardenGroup,
            this.oceanGroup, this.wavesGroup, this.cyberGroup, this.boxGroup,
            this.dragonGroup, this.galaxyGroup, this.mandalaGroup,
            this.cymaticsGroup, this.snowflakeGroup
        ];

        // Release ring buffer and scratch objects
        this._fpsRingBuffer = null;
        this._tempColor = null;
        this._logoRenderCanvas = null;
        groups.forEach(disposeGroup);

        // Dispose standalone materials / textures
        if (this.cyberMaterial) { this.cyberMaterial.dispose(); this.cyberMaterial = null; }
        if (this.fireMaterial) { this.fireMaterial.dispose(); this.fireMaterial = null; }
        if (this.particleMaterial) { this.particleMaterial.dispose(); this.particleMaterial = null; }
        if (this.lightspeedMaterial) { this.lightspeedMaterial.dispose(); this.lightspeedMaterial = null; }
        if (this.rainMaterial) { this.rainMaterial.dispose(); this.rainMaterial = null; }
        if (this.petalMaterial) { this.petalMaterial.dispose(); this.petalMaterial = null; }
        if (this.logoMesh) {
            if (this.logoMesh.material) {
                if (this.logoMesh.material.map) this.logoMesh.material.map.dispose();
                this.logoMesh.material.dispose();
            }
            if (this.logoMesh.geometry) this.logoMesh.geometry.dispose();
            if (this.scene) this.scene.remove(this.logoMesh);
            this.logoMesh = null;
        }
        for (const key in this.textures) {
            if (this.textures[key] && this.textures[key].dispose) this.textures[key].dispose();
        }
        this.textures = {};

        // Free cached buffers
        this._freqDataArray = null;

        // Dispose cymaticsCore to free shaders and textures
        if (this.cymaticsCore) {
            try { this.cymaticsCore.dispose(); } catch (e) {}
            this.cymaticsCore = null;
        }

        if (this.renderer) { 
            try { this.renderer.forceContextLoss(); } catch(e) {} 
            this.renderer.dispose(); 
            this.renderer = null; 
        }
        this.scene = null;
        this.camera = null;
        console.log('[Visualizer] Disposed all GPU resources and removed listeners.');
    }

    // --- Warp / Lightspeed Controls ---
    setWarpSpeed(val) {
        if (this.lightspeedMaterial) {
            this.lightspeedMaterial.uniforms.uSpeed.value = val;
        }
    }

    setWarpFov(val) {
        if (this.camera) {
            this.camera.fov = val;
            this.camera.updateProjectionMatrix();
        }
    }

    setWarpChromatic(val) {
        // Map chromatic to lightspeed point size or brightness for visual feedback
        if (this.lightspeedMaterial) {
            console.log(`[Warp] Chromatic Intensity set to: ${val}`);
        }
    }
}

export function preloadVisualizer() {
    if (viz3D) return Promise.resolve(viz3D);
    return new Promise((resolve) => {
        initVisualizer();
        setTimeout(() => resolve(viz3D), 10);
    });
}

export function initVisualizer() {
    if (!viz3D && els.canvas && els.canvas.activeVisualizer && els.canvas.activeVisualizer.isVisualizer3D) {
        viz3D = els.canvas.activeVisualizer;
    }
    if (els.canvas && els.canvas.activeVisualizer) {
        if (viz3D && els.canvas.activeVisualizer === viz3D) return viz3D;
        els.canvas.activeVisualizer.dispose();
        els.canvas.activeVisualizer = null;
        viz3D = null;
    }
    if (state.animationId) { cancelAnimationFrame(state.animationId); state.animationId = null; }
    const canvas = els.canvas || document.getElementById('visualizer');
    if (!viz3D && canvas) {
        const prevState = (canvas && canvas.activeVisualizer && canvas.activeVisualizer.isVisualizer3D) ? {
            activeModes: canvas.activeVisualizer.activeModes,
            mode: canvas.activeVisualizer.mode,
            mindWaveMode: canvas.activeVisualizer.mindWaveMode,
            cyberLogicMode: canvas.activeVisualizer.cyberLogicMode,
            cyberCustomText: canvas.activeVisualizer.cyberCustomText,
            currentCyberAngle: canvas.activeVisualizer.currentCyberAngle,
            cyberSpeedMultiplier: canvas.activeVisualizer.cyberSpeedMultiplier,
            rainbowEnabled: canvas.activeVisualizer._rainbowEnabled
        } : {};
        viz3D = new Visualizer3D(canvas, prevState);
        canvas.activeVisualizer = viz3D;
        setTimeout(() => {
            if (viz3D) {
                viz3D.updateVisibility();
                resumeVisuals();
            }
        }, 0);
    }
    return viz3D;
}

export function getVisualizer() { return viz3D; }

let visualsPaused = false;
export function pauseVisuals() {
    visualsPaused = true;
    if (viz3D && state.animationId) {
        cancelAnimationFrame(state.animationId);
        state.animationId = null;
        if (viz3D.renderer && viz3D.scene && viz3D.camera) viz3D.renderer.render(viz3D.scene, viz3D.camera);
    }
}

export function resumeVisuals() {
    if (viz3D && !state.animationId) {
        viz3D.active = true;
        viz3D.render((state.masterAnalyser || state.analyserLeft), state.analyserRight);
        visualsPaused = false;
    }
}

export function isVisualsPaused() { return visualsPaused; }
export function toggleVisual(mode) { if (viz3D) viz3D.toggleMode(mode); }
export function setVisualSpeed(speed) { if (viz3D) { viz3D.setGlobalSpeed(speed); if (viz3D.setCyberSpeed) viz3D.setCyberSpeed(speed); } }
export function setVisualColor(hex, mode = null) { if (viz3D) { viz3D.setVisualColor(hex, mode); if (viz3D.setCyberColor && (!mode || mode == "cyber")) viz3D.setCyberColor(hex); } }
export function setVisualBrightness(brightness) { if (viz3D && viz3D.setGlobalBrightness) viz3D.setGlobalBrightness(brightness); }
export function setVisualLogoOpacity(opacity) { if (viz3D) viz3D.setLogoOpacity(opacity); }
export function setMouseInfluence(val) { if (viz3D) viz3D.setMouseInfluence(val); }

// EXPOSED GLOBAL HELPERS FOR HTML CLICK EVENTS
window.toggleGalaxySun = function() {
    if (viz3D) return viz3D.toggleGalaxySunStyle();
    return null;
};

window.setCymaticPattern = function(classId, variationId) {
    if (classId === 0) {
        console.warn("Class 0 is invalid. Routing to Sri Yantra (Class 22, Var 8).");
        classId = 22;
        variationId = 8;
    }
    
    if (viz3D && viz3D.cymaticsCore) {
        viz3D.cymaticsCore.setPattern(classId, variationId);
        if (!viz3D.activeModes.has('cymatics')) {
            if (window.switchRightTab) window.switchRightTab('cymatics', document.querySelector('.tab-pill[title="Cymatics"]'));
            viz3D.activeModes.add('cymatics');
            viz3D.cymaticsGroup.visible = true;
        }
    } else {
        console.warn("Visualizer not fully initialized. Forcing init and setting pattern.");
        if (window.setVisualMode) window.setVisualMode('cymatics');
        setTimeout(() => {
            if (viz3D && viz3D.cymaticsCore) {
                viz3D.cymaticsCore.setPattern(classId, variationId);
            }
        }, 500);
    }
    // Highlight active pattern button in UI
    try {
        document.querySelectorAll('.cymatics-pattern-btn').forEach(btn => {
            const onclick = btn.getAttribute('onclick') || '';
            if (onclick.includes(`setCymaticPattern(${classId}, ${variationId})`)) {
                btn.classList.add('border-[var(--accent)]', 'ring-2', 'ring-[var(--accent)]/40', 'shadow-[0_0_15px_rgba(var(--accent-rgb,45,212,191),0.4)]');
                btn.classList.remove('border-white/10');
            } else {
                btn.classList.remove('border-[var(--accent)]', 'ring-2', 'ring-[var(--accent)]/40', 'shadow-[0_0_15px_rgba(var(--accent-rgb,45,212,191),0.4)]');
                btn.classList.add('border-white/10');
            }
        });
        window.dispatchEvent(new CustomEvent('cymaticsPatternChanged', { detail: { classId, variationId } }));
    } catch(e) {}
};

window.setCymaticColor = function(classId, colorIndex, hex) {
    if (viz3D && viz3D.cymaticsCore) {
        viz3D.cymaticsCore.setColor(classId, colorIndex, hex);
    }
};

window.setCymaticParam = function(classId, paramName, value) {
    if (viz3D && viz3D.cymaticsCore) {
        viz3D.cymaticsCore.setParam(classId, paramName, value);
    }
};

window.setConstellationLayer2Type = function(typeId) {
    if (viz3D && viz3D.cymaticsCore) {
        viz3D.cymaticsCore.setConstellationLayer2Type(typeId);
    }
};

// Visualizer initialization helpers are exported as part of the module

// --- Quantum Double-Slit Logic ---
let observerAnimFrame = null;
let quantumAudioCtx = null;
let quantumOscillator = null;
let quantumGain = null;
let quantumHumEnabled = true;

window.toggleQuantumHum = function(isEnabled) {
    quantumHumEnabled = isEnabled;
    if (quantumGain && quantumAudioCtx) {
        const now = quantumAudioCtx.currentTime;
        quantumGain.gain.cancelScheduledValues(now);
        quantumGain.gain.setValueAtTime(quantumGain.gain.value, now);
        
        if (!isEnabled) {
            quantumGain.gain.linearRampToValueAtTime(0.0, now + 0.5);
        } else {
            // Restore volume based on observer state
            const isObserved = document.getElementById('observerToggle') ? document.getElementById('observerToggle').checked : false;
            const targetVol = isObserved ? 0.3 : 0.15;
            quantumGain.gain.linearRampToValueAtTime(targetVol, now + 0.5);
        }
    }
};

window.toggleObserverEffect = function(isObserved) {
    if (!viz3D || !viz3D.cymaticsCore) return;
    
    // Switch to Quantum class if not active
    if (viz3D.cymaticsCore.activeClassId !== 25) {
        window.setCymaticPattern(25, 0);
    }
    
    const targetObserver = isObserved ? 1.0 : 0.0;
    const material = viz3D.cymaticsCore.materials[25];
    
    if (!material) return;
    
    // Audio Synthesis for Quantum Hum
    try {
        if (!quantumAudioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            quantumAudioCtx = new AudioContext();
        }
        
        if (quantumAudioCtx.state === 'suspended') {
            quantumAudioCtx.resume();
        }

        if (!quantumOscillator) {
            quantumOscillator = quantumAudioCtx.createOscillator();
            quantumGain = quantumAudioCtx.createGain();
            
            quantumOscillator.type = 'triangle';
            quantumOscillator.frequency.value = 108.0; // Deep hum
            
            quantumGain.gain.value = 0.0; // Start silent
            
            quantumOscillator.connect(quantumGain);
            quantumGain.connect(quantumAudioCtx.destination);
            quantumOscillator.start();
        }
        
        // Smoothly adjust audio params
        const now = quantumAudioCtx.currentTime;
        quantumGain.gain.cancelScheduledValues(now);
        quantumOscillator.frequency.cancelScheduledValues(now);
        
        // CRITICAL FIX: WebKit/Safari requires an anchor value before ramping, otherwise it crashes the audio thread or the whole tab.
        quantumGain.gain.setValueAtTime(quantumGain.gain.value, now);
        quantumOscillator.frequency.setValueAtTime(quantumOscillator.frequency.value, now);
        
        if (isObserved) {
            // Collapse: Higher pitch, slightly louder
            if (quantumHumEnabled) quantumGain.gain.linearRampToValueAtTime(0.3, now + 1.0);
            quantumOscillator.frequency.exponentialRampToValueAtTime(216.0, now + 1.0);
        } else {
            // Wave: Deep, low hum
            if (quantumHumEnabled) quantumGain.gain.linearRampToValueAtTime(0.15, now + 1.0);
            quantumOscillator.frequency.exponentialRampToValueAtTime(108.0, now + 1.0);
        }
    } catch (e) {
        console.warn("Web Audio API not supported or blocked for Quantum Hum:", e);
    }

    // Visual Interpolation
    if (observerAnimFrame) cancelAnimationFrame(observerAnimFrame);
    
    const animateObserver = () => {
        let current = material.uniforms.uObserver.value;
        const diff = targetObserver - current;
        
        if (Math.abs(diff) < 0.01) {
            material.uniforms.uObserver.value = targetObserver;
            return;
        }
        
        material.uniforms.uObserver.value = current + diff * 0.05;
        observerAnimFrame = requestAnimationFrame(animateObserver);
    };
    
    animateObserver();
};
