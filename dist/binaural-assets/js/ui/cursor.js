import { THEMES, state } from '../state.js';

// Available cursor shapes - more choices including user-requested shapes
const CURSOR_SHAPES = {
    sun: {
        name: 'Sun',
        icon: '☀️',
        create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="32" height="32">
            <g>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(0,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(45,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(90,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(135,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(180,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(225,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(270,50,50)"/>
                <polygon points="46,35 54,35 50,8"  fill="${color}" transform="rotate(315,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(22.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(67.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(112.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(157.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(202.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(247.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(292.5,50,50)"/>
                <polygon points="48,35 52,35 50,18" fill="${color}" transform="rotate(337.5,50,50)"/>
                <circle cx="50" cy="50" r="15" fill="none" stroke="${color}" stroke-width="5"/>
            </g>
        </svg>`
    },
    moon: {
        name: 'Moon',
        icon: '🌙',
        create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
            <path d="M 26 4 A 14 14 0 1 1 4 26 A 16 16 0 0 0 26 4 Z" fill="${color}"/>
        </svg>`
    },
    heart: {
        name: 'Heart',
        icon: '❤️',
        create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
            <path d="M14 24l-1.5-1.3C7.4 18.1 4 15.1 4 11.5 4 8.4 6.4 6 9.5 6c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 3.1 0 5.5 2.4 5.5 5.5 0 3.6-3.4 6.6-8.5 11.2L14 24z" fill="${color}"/>
        </svg>`
    },
    lotus: {
        name: 'Lotus',
        icon: '🪷',
        create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
            <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.8"/>
            <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(45 16 16)"/>
            <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(-45 16 16)"/>
            <ellipse cx="16" cy="16" rx="4" ry="8" fill="${color}" opacity="0.6" transform="rotate(90 16 16)"/>
            <circle cx="16" cy="16" r="3" fill="${color}"/>
        </svg>`
    },
    mindwave: {
        name: 'MindWave',
        icon: 'mw',
        create: () => null // uses image file instead
    },
    sun2: {
        name: 'Sun 2',
        icon: '🌞',
        create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="32" height="32">
            <g>
                <circle cx="50" cy="50" r="20" fill="#050811"/>
                <circle cx="50" cy="50" r="22" fill="none" stroke="${color}" stroke-width="4.5"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(0,50,50)"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(45,50,50)"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(90,50,50)"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(135,50,50)"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(180,50,50)"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(225,50,50)"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(270,50,50)"/>
                <polyline points="43.5,27 50,5 56.5,27" fill="none" stroke="${color}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" transform="rotate(315,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(22.5,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(67.5,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(112.5,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(157.5,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(202.5,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(247.5,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(292.5,50,50)"/>
                <polygon points="46,27 54,27 50,14" fill="${color}" transform="rotate(337.5,50,50)"/>
            </g>
        </svg>`
    },
    default: {
        name: 'Default',
        icon: '↖',
        create: (color) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <path d="M3 3l7 18 3-7 7-3L3 3z" fill="${color}" stroke="rgba(0,0,0,0.85)" stroke-width="1.2" stroke-linejoin="round"/>
        </svg>`
    }
};

let currentShape = 'lotus';
let customColor = null;
let customOpacity = 1.0;

export function initCursor() {
    state.currentTheme = localStorage.getItem('mindwave_theme') || 'default';
    const savedShape = localStorage.getItem('mindwave_cursor_shape');
    if (savedShape && CURSOR_SHAPES[savedShape]) {
        currentShape = savedShape;
    } else {
        currentShape = 'default';
        localStorage.setItem('mindwave_cursor_shape', 'default');
    }
    const savedColor = localStorage.getItem('mindwave_cursor_color');
    if (savedColor) customColor = savedColor;
    updateCursorStyle();
    window.addEventListener('themeChanged', (e) => {
        state.currentTheme = e.detail.name;
        updateCursorStyle();
    });
}

function getEffectiveCursorColor() {
    if (customColor) return customColor;
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#60a9ff';
}

function getSecondaryCursorColor() {
    return getComputedStyle(document.documentElement).getPropertyValue('--accent-secondary').trim() || '#fb7185';
}

function getComplementaryColor(colorStr) {
    if (!colorStr) return '#ffb660';
    let r = 96, g = 169, b = 255;
    const trimmed = colorStr.trim();
    if (trimmed.startsWith('#')) {
        let hex = trimmed.slice(1);
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        if (hex.length === 6) {
            r = parseInt(hex.substring(0, 2), 16);
            g = parseInt(hex.substring(2, 4), 16);
            b = parseInt(hex.substring(4, 6), 16);
        }
    } else if (trimmed.startsWith('rgb')) {
        const parts = trimmed.match(/\d+/g);
        if (parts && parts.length >= 3) {
            r = parseInt(parts[0], 10);
            g = parseInt(parts[1], 10);
            b = parseInt(parts[2], 10);
        }
    }

    let rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
    let max = Math.max(rNorm, gNorm, bNorm), min = Math.min(rNorm, gNorm, bNorm);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
        let d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case rNorm: h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0); break;
            case gNorm: h = (bNorm - rNorm) / d + 2; break;
            case bNorm: h = (rNorm - gNorm) / d + 4; break;
        }
        h /= 6;
    } else {
        return l > 0.5 ? '#1e293b' : '#fbbf24';
    }

    h = (h + 0.5) % 1;

    function hue2rgb(p, q, t) {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
    }

    let q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    let p = 2 * l - q;
    let compR = Math.round(hue2rgb(p, q, h + 1/3) * 255);
    let compG = Math.round(hue2rgb(p, q, h) * 255);
    let compB = Math.round(hue2rgb(p, q, h - 1/3) * 255);

    const toHex = (n) => Math.min(255, Math.max(0, n)).toString(16).padStart(2, '0');
    return '#' + toHex(compR) + toHex(compG) + toHex(compB);
}

export const INTERACTIVE_CURSOR_SELECTOR = [
    'a', 'a *',
    'button', 'button *',
    '[role="button"]', '[role="button"] *',
    '[role="tab"]', '[role="tab"] *',
    '[role="switch"]', '[role="switch"] *',
    'select', 'select *',
    'label', 'label *',
    'summary', 'summary *',
    '[onclick]', '[onclick] *',
    'input[type="checkbox"]', 'input[type="radio"]', 'input[type="range"]', 'input[type="color"]',
    'input[type="file"]', 'input[type="submit"]', 'input[type="button"]', 'input[type="reset"]',
    'input[type="range"]::-webkit-slider-thumb', 'input[type="range"]::-moz-range-thumb',
    '.mw-slider', '.mw-slider::-webkit-slider-thumb', '.mw-slider::-moz-range-thumb',
    '.premium-slider', '.premium-slider::-webkit-slider-thumb', '.premium-slider::-moz-range-thumb',
    '.cursor-pointer', '.cursor-pointer *',
    '[style*="cursor: pointer"]', '[style*="cursor: pointer"] *',
    '[style*="cursor:pointer"]', '[style*="cursor:pointer"] *',
    '.theme-card', '.theme-card *',
    '.theme-option', '.theme-option *',
    '.cursor-option', '.cursor-option *',
    '.preset-btn', '.preset-btn *',
    '.combo-preset-btn', '.combo-preset-btn *',
    '.mode-btn', '.mode-btn *',
    '.visual-btn', '.visual-btn *',
    '.tab-btn', '.tab-btn *',
    '.hub-tab-btn', '.hub-tab-btn *',
    '.tab-pill', '.tab-pill *',
    '.glass-pill', '.glass-pill *',
    '.glass-btn', '.glass-btn *',
    '.sweep-btn', '.sweep-btn *',
    '.dj-pad', '.dj-pad *',
    '.ucc-item', '.ucc-item *',
    '.interactive', '.interactive *',
    '.section-header', '.section-header *',
    '.tutorial-step', '.tutorial-step *',
    '.tutorial-btn', '.tutorial-btn *',
    '.tutorial-close-btn', '.tutorial-close-btn *',
    '.pricing-card', '.pricing-card *',
    '.gallery-item', '.gallery-item *',
    '.intent-card', '.intent-card *',
    '.leantime-task-item', '.leantime-task-item *'
].join(', ');

export const TEXT_INPUT_CURSOR_SELECTOR = [
    'input[type="text"]',
    'input[type="email"]',
    'input[type="password"]',
    'input[type="search"]',
    'input[type="number"]',
    'input[type="url"]',
    'textarea',
    '.editable-value'
].join(', ');

/**
 * Builds the global MindWave cursor stylesheet so interactive controls, cards, sliders,
 * text fields, and resize handles keep consistent cursors everywhere in the app.
 * @param {string} normalCursor
 * @param {string} hoverCursor
 * @returns {string}
 */
export function buildCursorCss(normalCursor, hoverCursor) {
    return `
        html, body { cursor: ${normalCursor} !important; }
        ${INTERACTIVE_CURSOR_SELECTOR} { cursor: ${hoverCursor} !important; }
        ${TEXT_INPUT_CURSOR_SELECTOR} { cursor: text !important; }
        #dockResizeHandle { cursor: ns-resize !important; }
        .panel-resize-handle { cursor: ew-resize !important; }
    `;
}

function updateCursorStyle() {
    let styleTag = document.getElementById('dynamic-cursor-styles');
    if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'dynamic-cursor-styles';
    }
    // Always keep at the end of <head> so later dynamic theme styles never override cursor rules
    if (document.head && styleTag !== document.head.lastElementChild) {
        document.head.appendChild(styleTag);
    }

    const color = getEffectiveCursorColor();
    const secondary = getSecondaryCursorColor();

    const svg = CURSOR_SHAPES[currentShape].create(color, secondary);
    if (!svg) {
        if (currentShape === 'mindwave') {
            styleTag.textContent = buildCursorCss(
                `url('./mindwave-cursor.png') 16 16, auto`,
                `url('./mindwave-cursor-hover.png') 16 16, auto`
            );
            return;
        }
        styleTag.textContent = buildCursorCss('auto', 'default');
        return;
    }

    // Inject custom opacity directly into the SVG tag
    let finalSvg = svg;
    if (customOpacity !== 1.0) {
        finalSvg = finalSvg.replace('<svg ', `<svg opacity="${customOpacity}" `);
    }

    const isArrow = currentShape === 'default';
    const normalHotspot = isArrow ? '3 3' : '16 16';
    const hoverHotspot = isArrow ? '2 2' : '11 11';
    const dataUri = `url("data:image/svg+xml;utf8,${encodeURIComponent(finalSvg)}") ${normalHotspot}, auto`;
    
    // Create 30% smaller SVG with exact complementary color for hover states
    const compColor = getComplementaryColor(color);
    const compSecondary = getComplementaryColor(secondary);
    let hoverSvg = CURSOR_SHAPES[currentShape].create(compColor, compSecondary);
    if (customOpacity !== 1.0) {
        hoverSvg = hoverSvg.replace('<svg ', `<svg opacity="${customOpacity}" `);
    }
    hoverSvg = hoverSvg.replace(/width="(\d+)"/g, (m, w) => `width="${Math.round(parseInt(w)*0.7)}"`)
                       .replace(/height="(\d+)"/g, (m, h) => `height="${Math.round(parseInt(h)*0.7)}"`);
    const hoverDataUri = `url("data:image/svg+xml;utf8,${encodeURIComponent(hoverSvg)}") ${hoverHotspot}, auto`;

    styleTag.textContent = buildCursorCss(dataUri, hoverDataUri);
}

export function setCursorShape(shape) {
    if (!CURSOR_SHAPES[shape]) return;
    currentShape = shape;
    localStorage.setItem('mindwave_cursor_shape', shape);
    updateCursorStyle();
    document.querySelectorAll('.cursor-option').forEach(btn => {
        const isActive = btn.dataset.shape === shape;
        btn.classList.toggle('active', isActive);
        if (isActive) {
            btn.classList.add('bg-[var(--accent)]/20', 'border-[var(--accent)]');
            btn.classList.remove('bg-white/5', 'border-white/10');
        } else {
            btn.classList.remove('bg-[var(--accent)]/20', 'border-[var(--accent)]');
            btn.classList.add('bg-white/5', 'border-white/10');
        }
    });
}

export function setCursorOpacity(opacity) {
    customOpacity = opacity;
    updateCursorStyle();
}

export function setCursorColor(color) {
    customColor = color;
    color ? localStorage.setItem('mindwave_cursor_color', color) : localStorage.removeItem('mindwave_cursor_color');
    updateCursorStyle();
    const picker = document.getElementById('cursorColorPicker');
    if (picker && color && picker.value !== color) picker.value = color;
    const preview = document.getElementById('cursorColorPreview');
    if (preview) preview.style.backgroundColor = getEffectiveCursorColor();
}

export function resetCursorColor() {
    setCursorColor(null);
}

export function createCursorUIInThemeModal() {
    console.log('[Cursor] Rendering UI');
    const themeGrid = document.getElementById('themeGrid');
    if (!themeGrid) return;
    const existing = document.getElementById('cursorSection');
    if (existing) existing.remove();
    const section = document.createElement('div');
    section.id = 'cursorSection';
    section.className = 'mt-6 pt-6 border-t border-white/10';
    section.innerHTML = `
        <div class="flex items-center gap-3 mb-4">
            <div class="p-2 rounded-lg bg-[var(--accent)]/20">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="var(--accent)" stroke="var(--accent)" stroke-width="1.5">
                    <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="M13 13l6 6" fill="none"/>
                </svg>
            </div>
            <div>
                <h3 class="text-sm font-bold tracking-tight" style="color: var(--text-main);">CUSTOM CURSOR</h3>
                <div class="text-xs" style="color: var(--text-main); opacity: 0.7;">Choose shape and color</div>
            </div>
        </div>
        <div class="flex items-center gap-3 mb-4 p-3 rounded-xl bg-[var(--accent)]/10 border border-[var(--accent)]/20">
            <span class="text-xs font-medium" style="color: var(--text-main);">Color:</span>
            <div class="relative group">
                <div id="cursorColorPreview" class="w-8 h-8 rounded-full border-2 border-[var(--accent)]/40 cursor-pointer shadow-lg transition-transform hover:scale-110" style="background-color: ${getEffectiveCursorColor()};"></div>
                <input type="color" id="cursorColorPicker" value="${customColor || '#60a9ff'}" class="absolute inset-0 opacity-0 cursor-pointer w-full h-full">
            </div>
            <button id="resetCursorColor" class="px-3 py-1.5 text-[11px] font-semibold rounded-lg bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 transition-all border border-[var(--accent)]/30" style="color: var(--text-main);">Reset</button>
        </div>
        <div class="grid grid-cols-3 sm:grid-cols-5 gap-2" id="cursorShapeGrid">
            ${Object.entries(CURSOR_SHAPES).map(([key, shape]) => {
        const icon = { sun: '☀️', moon: '🌙', heart: '❤️', lotus: '🪷', mindwave: '<img src="./mindwave-cursor.png" width="24" height="24" style="display:inline-block;">', sun2: '🌞', default: '🖱️' }[key] || '🖱️';
        return `<button class="cursor-option p-3 rounded-xl text-center transition-all border ${key === currentShape ? 'active bg-[var(--accent)]/20 border-[var(--accent)]' : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'}" data-shape="${key}" title="${shape.name}"><span class="text-2xl block">${icon}</span><div class="text-[10px] mt-1 font-semibold" style="color: var(--text-main);">${shape.name}</div></button>`;
    }).join('')}
        </div>`;
    themeGrid.parentElement.appendChild(section);
    section.querySelectorAll('.cursor-option').forEach(btn => btn.addEventListener('click', () => setCursorShape(btn.dataset.shape)));
    const colorPicker = section.querySelector('#cursorColorPicker');
    if (colorPicker) {
        ['input', 'change'].forEach(evt => colorPicker.addEventListener(evt, (e) => setCursorColor(e.target.value)));
    }
    const resetBtn = section.querySelector('#resetCursorColor');
    if (resetBtn) resetBtn.addEventListener('click', () => {
        resetCursorColor();
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        if (section.querySelector('#cursorColorPreview')) section.querySelector('#cursorColorPreview').style.backgroundColor = accent;
        if (colorPicker) colorPicker.value = accent;
    });
}

window.setCursorShape = setCursorShape;
window.setCursorColor = setCursorColor;
window.setCursorOpacity = setCursorOpacity;
window.resetCursorColor = resetCursorColor;
window.createCursorUIInThemeModal = createCursorUIInThemeModal;
window._setCursorShape = setCursorShape;
