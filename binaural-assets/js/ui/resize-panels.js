/**
 * Resizable Panels Module
 * Allows left and right sidebars to be resized by dragging
 */

const MIN_PANEL_WIDTH = 320;
const MAX_PANEL_WIDTH = 500;
const DEFAULT_LEFT_WIDTH = 320;  // Standard default desktop width 320px
const DEFAULT_RIGHT_WIDTH = 320; // w-80 = 20rem = 320px

let isResizing = false;
let currentPanel = null;
let startX = 0;
let startWidth = 0;

let layoutResizeRaf = null;
let panelLayoutObserver = null;
let panelResizeObserver = null;
let layoutTransitionTimer = null;

function getPanelTargetWidth(panel, closedClass, defaultWidth) {
    if (!panel || !panel.classList) return 0;
    if (panel.classList.contains(closedClass) || panel.classList.contains('idle-hidden') || panel.classList.contains('hidden')) {
        return 0;
    }
    const inlineW = parseFloat(panel.style?.width);
    const measuredW = Number.isFinite(inlineW) && inlineW > 0
        ? inlineW
        : (panel.offsetWidth || defaultWidth);
    return Math.max(0, measuredW);
}

/**
 * Initialize resizable panel handles
 */
export function initResizablePanels() {
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');

    if (!leftPanel || !rightPanel) {
        console.warn('[ResizePanels] Panels not found');
        return;
    }

    // Create resize handles if not already attached
    if (!leftPanel.querySelector('.panel-resize-handle')) {
        createResizeHandle(leftPanel, 'right');
    }
    if (!rightPanel.querySelector('.panel-resize-handle')) {
        createResizeHandle(rightPanel, 'left');
    }

    // Mindwave UI specific layout change event (custom)
    window.addEventListener('mindwave:layout-change', () => {
        // Update immediately from target panel state to avoid 500ms CSS-transform lag
        updateTopBarWidth();
        updateBottomBarWidth();
        // Final sync after sidebar transition finishes (max transition 500ms)
        if (layoutTransitionTimer) clearTimeout(layoutTransitionTimer);
        layoutTransitionTimer = setTimeout(() => {
            updateTopBarWidth();
            updateBottomBarWidth();
        }, 520);
    });

    window.addEventListener('resize', () => {
        if (!layoutResizeRaf && typeof requestAnimationFrame === 'function') {
            layoutResizeRaf = requestAnimationFrame(() => {
                layoutResizeRaf = null;
                updateTopBarWidth();
                updateBottomBarWidth();
            });
        } else if (typeof requestAnimationFrame !== 'function') {
            updateTopBarWidth();
            updateBottomBarWidth();
        }
        clearTimeout(window._rpResizeTimer);
        window._rpResizeTimer = setTimeout(() => {
            updateTopBarWidth();
            updateBottomBarWidth();
            updateAtmosphereColumns();
        }, 80);
    });

    // Observe direct class toggles (e.g., idle-hidden, translate-x-full, -translate-x-full)
    if (typeof MutationObserver !== 'undefined') {
        if (panelLayoutObserver) panelLayoutObserver.disconnect();
        panelLayoutObserver = new MutationObserver(() => {
            updateTopBarWidth();
            updateBottomBarWidth();
        });
        panelLayoutObserver.observe(leftPanel, { attributes: true, attributeFilter: ['class'] });
        panelLayoutObserver.observe(rightPanel, { attributes: true, attributeFilter: ['class'] });
    }

    // Observe geometry changes on sidebars & header
    if (typeof ResizeObserver !== 'undefined') {
        if (panelResizeObserver) panelResizeObserver.disconnect();
        panelResizeObserver = new ResizeObserver(() => {
            updateTopBarWidth();
            updateBottomBarWidth();
        });
        panelResizeObserver.observe(leftPanel);
        panelResizeObserver.observe(rightPanel);
        const topHeader = document.getElementById('topHeader');
        if (topHeader) panelResizeObserver.observe(topHeader);
    }

    // Restore saved widths - this will now trigger the layout-change listener
    restorePanelWidths();

    // Force a reflow to ensure getBoundingClientRect is accurate for the first paint
    void leftPanel.offsetWidth;
    void rightPanel.offsetWidth;

    // FIX: Update layout IMMEDIATELY to prevent "jump" from default CSS
    updateTopBarWidth();
    updateBottomBarWidth();
    updateAtmosphereColumns();

    // Add global event listeners
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleMouseUp);

    // Initial calls to set correct top bar width and atmosphere columns
    setTimeout(() => {
        // Re-run updates just in case after all scripts initialized
        updateTopBarWidth();
        updateBottomBarWidth();
        updateAtmosphereColumns();
    }, 100);

    console.log('[ResizePanels] Initialized');
}

/**
 * Create a resize handle for a panel
 */
function createResizeHandle(panel, side) {
    const handle = document.createElement('div');
    handle.className = `panel-resize-handle panel-resize-${side}`;
    handle.setAttribute('data-side', side);
    handle.setAttribute('data-panel', panel.id);

    // Styling
    handle.style.cssText = `
        position: absolute;
        top: 0;
        ${side}: 0;
        width: 6px;
        height: 100%;
        cursor: ew-resize;
        background: transparent;
        z-index: 100;
        transition: background 0.2s;
    `;

    // Visual indicator on hover
    handle.addEventListener('mouseenter', () => {
        handle.style.background = 'var(--accent)';
        handle.style.opacity = '0.5';
    });
    handle.addEventListener('mouseleave', () => {
        if (!isResizing) {
            handle.style.background = 'transparent';
            handle.style.opacity = '1';
        }
    });

    // Start resize on mouse/touch down
    handle.addEventListener('mousedown', startResize);
    handle.addEventListener('touchstart', startResize, { passive: false });

    panel.appendChild(handle);
}

/**
 * Start resizing
 */
function startResize(e) {
    e.preventDefault();
    isResizing = true;

    const handle = e.currentTarget;
    currentPanel = document.getElementById(handle.dataset.panel);

    startX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
    startWidth = currentPanel.offsetWidth;

    handle.style.background = 'var(--accent)';
    handle.style.opacity = '0.7';
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
    document.body.classList.add('resizing'); // Ensure custom cursor yields to resize cursor
}

/**
 * Handle mouse move during resize
 */
function handleMouseMove(e) {
    if (!isResizing || !currentPanel) return;

    const clientX = e.clientX;
    const isLeft = currentPanel.id === 'leftPanel';

    let delta = isLeft ? (clientX - startX) : (startX - clientX);
    let newWidth = startWidth + delta;

    // Clamp to min/max
    newWidth = Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, newWidth));

    // Apply width
    setPanelWidth(currentPanel, newWidth);

    // Update top bar width to adapt to panel resize
    updateTopBarWidth();
    updateBottomBarWidth();
}

/**
 * Handle touch move during resize
 */
function handleTouchMove(e) {
    if (!isResizing) return;
    e.preventDefault();

    const touch = e.touches[0];
    handleMouseMove({ clientX: touch.clientX });
}

/**
 * End resizing
 */
function handleMouseUp() {
    if (!isResizing) return;

    isResizing = false;

    // Save width
    if (currentPanel) {
        savePanelWidth(currentPanel.id, currentPanel.offsetWidth);
    }

    // Reset styles
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    document.body.classList.remove('resizing'); // Remove resize cursor override

    // Reset handle appearance
    document.querySelectorAll('.panel-resize-handle').forEach(h => {
        h.style.background = 'transparent';
        h.style.opacity = '1';
    });

    currentPanel = null;
}

/**
 * Update top control bar width based on open panels
 * Called when panels are opened/closed or resized
 */
export function updateTopBarWidth() {
    const topBar = document.getElementById('topControlBar');
    const topHeader = document.getElementById('topHeader');
    const tapZone = document.getElementById('tapZone');

    if (window.innerWidth < 1024) {
        if (topHeader) {
            topHeader.style.left = '';
            topHeader.style.right = '';
            topHeader.style.paddingLeft = '';
            topHeader.style.paddingRight = '';
        }
        if (tapZone) {
            tapZone.style.marginLeft = '';
            tapZone.style.marginRight = '';
            tapZone.style.width = '';
        }
        if (topBar) {
            topBar.style.maxWidth = '';
            topBar.classList.remove('control-bar-medium', 'control-bar-narrow', 'control-bar-compact', 'control-bar-wrap', 'is-overflowing');
        }
        return;
    }

    if (!topBar) return;

    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');

    // Compute target widths from class state immediately rather than mid-transition rects
    const rawLeft = getPanelTargetWidth(leftPanel, '-translate-x-full', DEFAULT_LEFT_WIDTH);
    const rawRight = getPanelTargetWidth(rightPanel, 'translate-x-full', DEFAULT_RIGHT_WIDTH);

    const maxTotalPanels = Math.max(0, window.innerWidth - 280);
    let leftWidth = rawLeft;
    let rightWidth = rawRight;
    if (leftWidth + rightWidth > maxTotalPanels && (leftWidth + rightWidth) > 0) {
        const scale = maxTotalPanels / (leftWidth + rightWidth);
        leftWidth = Math.floor(leftWidth * scale);
        rightWidth = Math.floor(rightWidth * scale);
    }

    // Update the header container's left/right bounds to match the gap
    if (topHeader) {
        topHeader.style.left = `${leftWidth}px`;
        topHeader.style.right = `${rightWidth}px`;
    }

    // Also update the main content area (tapZone) for a balanced layout
    if (tapZone) {
        tapZone.style.marginLeft = `${leftWidth}px`;
        tapZone.style.marginRight = `${rightWidth}px`;
        tapZone.style.width = `calc(100% - ${leftWidth + rightWidth}px)`;
    }

    // Reserve space for floating HUB back link so topControlBar never collides with it
    const hubBackLink = document.getElementById('hubBackLink');
    const hubVisible = Boolean(hubBackLink && !hubBackLink.classList?.contains('hidden') && hubBackLink.style?.display !== 'none');
    const hubReserve = hubVisible ? ((hubBackLink.offsetWidth || 76) + 24) : 0;

    // Available width for the control bar itself
    const gap = Math.max(0, window.innerWidth - leftWidth - rightWidth);
    let availableWidth;
    if (gap >= 1240) {
        if (topHeader) {
            topHeader.style.paddingLeft = '16px';
            topHeader.style.paddingRight = '16px';
        }
        availableWidth = gap - 32;
    } else {
        if (topHeader) {
            topHeader.style.paddingLeft = `${hubReserve}px`;
            topHeader.style.paddingRight = '12px';
        }
        availableWidth = Math.max(240, gap - hubReserve - 16);
    }

    const maxWidth = Math.max(240, availableWidth);
    topBar.style.maxWidth = `${maxWidth}px`;

    // 5 density tiers matching exact width budgets of the 4 organized menu groups
    if (availableWidth < 420) {
        topBar.classList.add('control-bar-compact', 'control-bar-wrap');
        topBar.classList.remove('control-bar-narrow', 'control-bar-medium');
    } else if (availableWidth < 540) {
        topBar.classList.add('control-bar-compact');
        topBar.classList.remove('control-bar-narrow', 'control-bar-medium', 'control-bar-wrap');
    } else if (availableWidth < 760) {
        topBar.classList.add('control-bar-narrow');
        topBar.classList.remove('control-bar-compact', 'control-bar-medium', 'control-bar-wrap');
    } else if (availableWidth < 1100) {
        topBar.classList.add('control-bar-medium');
        topBar.classList.remove('control-bar-compact', 'control-bar-narrow', 'control-bar-wrap');
    } else {
        topBar.classList.remove('control-bar-compact', 'control-bar-narrow', 'control-bar-medium', 'control-bar-wrap');
    }

    if (topBar.clientWidth > 0 && topBar.scrollWidth > topBar.clientWidth + 2) {
        topBar.classList.add('is-overflowing');
    } else {
        topBar.classList.remove('is-overflowing');
    }
}

/**
 * Update bottom control bar width/position based on open panels
 */
export function updateBottomBarWidth() {
    let bottomBar = document.getElementById('bottomControlBar');
    if (!bottomBar) bottomBar = document.getElementById('unifiedBottomDock');

    if (window.innerWidth < 1024) {
        if (bottomBar) {
            bottomBar.style.left = '';
            bottomBar.style.right = '';
            bottomBar.style.width = '';
            bottomBar.style.paddingLeft = '';
            bottomBar.style.paddingRight = '';
        }
        return;
    }
    
    // If it's the new unified dock, it's always full-width — no sidebar offset needed
    if (!bottomBar || bottomBar.id === 'unifiedBottomDock') return;

    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');

    const windowWidth = window.innerWidth;
    const rawLeft = getPanelTargetWidth(leftPanel, '-translate-x-full', DEFAULT_LEFT_WIDTH);
    const rawRight = getPanelTargetWidth(rightPanel, 'translate-x-full', DEFAULT_RIGHT_WIDTH);
    const maxTotalPanels = Math.max(0, windowWidth - 280);
    let leftWidth = rawLeft;
    let rightWidth = rawRight;
    if (leftWidth + rightWidth > maxTotalPanels && (leftWidth + rightWidth) > 0) {
        const scale = maxTotalPanels / (leftWidth + rightWidth);
        leftWidth = Math.floor(leftWidth * scale);
        rightWidth = Math.floor(rightWidth * scale);
    }
    const availableWidth = Math.max(0, windowWidth - leftWidth - rightWidth);

    // Keep footer at full viewport width BUT push its internal padding to avoid sidebars
    // This allows the centered UI container to organically flex-wrap when space shrinks
    bottomBar.style.left = '0';
    bottomBar.style.right = '0';
    bottomBar.style.width = '100%';
    bottomBar.style.paddingLeft = `calc(1rem + ${leftWidth}px)`;
    bottomBar.style.paddingRight = `calc(1rem + ${rightWidth}px)`;
    bottomBar.style.pointerEvents = 'none';

    // Re-enable pointer events on direct children only
    Array.from(bottomBar.children || []).forEach(child => {
        child.style.pointerEvents = 'auto';
    });

    // Set CSS variables for children to reference
    bottomBar.style.setProperty('--footer-width', `${availableWidth}px`);
    bottomBar.style.setProperty('--left-sidebar-width', `${leftWidth}px`);
    bottomBar.style.setProperty('--right-sidebar-width', `${rightWidth}px`);

    // Manage responsive classes and CSS variables for footer content
    // We use availableWidth logic to determine precise vertical padding thinning
    if (availableWidth <= 550) {
        bottomBar.classList.add('footer-ultra');
        bottomBar.classList.remove('footer-slim', 'footer-normal');
        bottomBar.style.setProperty('--footer-gap', '4px');
        bottomBar.style.setProperty('--footer-px', '0.5rem');
        bottomBar.style.setProperty('--dock-gap', '4px');
        bottomBar.style.setProperty('--dock-btn-p', '0.25rem');
        bottomBar.style.setProperty('--footer-py', '0.2rem');
        bottomBar.style.setProperty('--dock-py', '0.2rem');
    } else if (availableWidth <= 1000) {
        bottomBar.classList.add('footer-slim');
        bottomBar.classList.remove('footer-ultra', 'footer-normal');
        bottomBar.style.setProperty('--footer-gap', '6px');
        bottomBar.style.setProperty('--footer-px', '0.75rem');
        bottomBar.style.setProperty('--dock-gap', '4px');
        bottomBar.style.setProperty('--dock-btn-p', '0.3rem');
        bottomBar.style.setProperty('--footer-py', '0.4rem');
        bottomBar.style.setProperty('--dock-py', '0.4rem');
    } else if (availableWidth <= 1400) {
        bottomBar.classList.add('footer-normal');
        bottomBar.classList.remove('footer-ultra', 'footer-slim');
        bottomBar.style.setProperty('--footer-gap', '10px');
        bottomBar.style.setProperty('--footer-px', '1rem');
        bottomBar.style.setProperty('--dock-gap', '6px');
        bottomBar.style.setProperty('--dock-btn-p', '0.4rem');
        bottomBar.style.setProperty('--footer-py', '0.6rem');
        bottomBar.style.setProperty('--dock-py', '0.5rem');
    } else {
        // Breathe state
        bottomBar.classList.remove('footer-ultra', 'footer-slim', 'footer-normal');
        bottomBar.style.setProperty('--footer-gap', '16px');
        bottomBar.style.setProperty('--footer-px', '1.5rem');
        bottomBar.style.setProperty('--dock-gap', '8px');
        bottomBar.style.setProperty('--dock-btn-p', '0.5rem');
        bottomBar.style.setProperty('--footer-py', '0.8rem');
        bottomBar.style.setProperty('--dock-py', '0.6rem');
    }
}

/**
 * Set panel width and scale content
 */
function setPanelWidth(panel, width) {
    const clampedWidth = Math.max(MIN_PANEL_WIDTH, Math.min(MAX_PANEL_WIDTH, width));
    panel.style.width = `${clampedWidth}px`;

    // Calculate scale factor (1.0 at default, smaller when narrower, larger when wider)
    const defaultWidth = panel.id === 'leftPanel' ? DEFAULT_LEFT_WIDTH : DEFAULT_RIGHT_WIDTH;
    const scale = Math.max(0.7, Math.min(2.0, clampedWidth / defaultWidth));

    // Apply CSS variable for responsive scaling
    panel.style.setProperty('--panel-scale', scale);

    // Scale text and icons
    scaleContent(panel, scale, clampedWidth);

    // Update atmosphere grid columns if this is the right panel
    if (panel.id === 'rightPanel') {
        updateAtmosphereColumns();
    }

    // Emit layout change event for real-time visualizer adjustment
    window.dispatchEvent(new CustomEvent('mindwave:layout-change'));
}

/**
 * Scale panel content based on width
 */
function scaleContent(panel, scale, width) {
    const actualWidth = width || panel.offsetWidth || 320;
    // Scale text sizes
    const headingSize = actualWidth <= 290 ? 9 : 10;
    const labelSize = actualWidth <= 290 ? 8 : 9;

    // Apply scaled styles via CSS custom properties
    panel.style.setProperty('--heading-size', `${headingSize}px`);
    panel.style.setProperty('--label-size', `${labelSize}px`);
    panel.style.setProperty('--icon-scale', actualWidth <= 290 ? '0.85' : '1');

    panel.classList.remove('panel-ultra-narrow', 'panel-narrow', 'panel-compact');
    if (actualWidth <= 290) {
        panel.classList.add('panel-ultra-narrow', 'panel-narrow', 'panel-compact');
    } else if (actualWidth <= 340) {
        panel.classList.add('panel-narrow', 'panel-compact');
    }

    // Column layout based on width increase
    // Default: 2 columns, 20%+ wider: 3 columns, 50%+ wider: 4 columns
    panel.classList.remove('panel-cols-3', 'panel-cols-4');

    if (actualWidth >= 560) {
        panel.classList.add('panel-cols-4');
    } else if (actualWidth >= 430) {
        panel.classList.add('panel-cols-3');
    }
    // Default (scale < 1.2) stays at 2 columns (no class needed)
}

/**
 * Save panel width to localStorage
 */
function savePanelWidth(panelId, width) {
    const key = `mindwave_panel_${panelId}_width`;
    localStorage.setItem(key, width.toString());
}

/**
 * Restore panel widths from localStorage
 */
function restorePanelWidths() {
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');

    const leftWidth = localStorage.getItem('mindwave_panel_leftPanel_width');
    const rightWidth = localStorage.getItem('mindwave_panel_rightPanel_width');

    if (leftWidth && leftPanel) {
        setPanelWidth(leftPanel, Math.max(MIN_PANEL_WIDTH, parseInt(leftWidth, 10)));
    } else if (leftPanel) {
        setPanelWidth(leftPanel, Math.max(MIN_PANEL_WIDTH, leftPanel.offsetWidth || DEFAULT_LEFT_WIDTH));
    }

    if (rightWidth && rightPanel) {
        setPanelWidth(rightPanel, Math.max(MIN_PANEL_WIDTH, parseInt(rightWidth, 10)));
    } else if (rightPanel) {
        setPanelWidth(rightPanel, Math.max(MIN_PANEL_WIDTH, rightPanel.offsetWidth || DEFAULT_RIGHT_WIDTH));
    }
}

/**
 * Update atmosphere grid columns based on right panel width
 * Switch to 2 columns when panel is >50% of viewport width
 */
export function updateAtmosphereColumns() {
    const rightPanel = document.getElementById('rightPanel');
    const soundscapeContainer = document.getElementById('soundscapeContainer');

    if (!rightPanel || !soundscapeContainer) return;

    const panelWidth = rightPanel.offsetWidth;
    const viewportWidth = window.innerWidth;
    const widthPercentage = (panelWidth / viewportWidth) * 100;

    // Switch to 2 columns when panel >= 380px or > 50% viewport width
    if (panelWidth >= 380 || widthPercentage > 50) {
        soundscapeContainer.classList.remove('grid-cols-1');
        soundscapeContainer.classList.add('grid-cols-2');
    } else {
        soundscapeContainer.classList.remove('grid-cols-2');
        soundscapeContainer.classList.add('grid-cols-1');
    }
}

/**
 * Reset panels to default widths
 */
export function resetPanelWidths() {
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');

    if (leftPanel) {
        setPanelWidth(leftPanel, DEFAULT_LEFT_WIDTH);
        localStorage.removeItem('mindwave_panel_leftPanel_width');
    }

    if (rightPanel) {
        setPanelWidth(rightPanel, DEFAULT_RIGHT_WIDTH);
        localStorage.removeItem('mindwave_panel_rightPanel_width');
    }
}
