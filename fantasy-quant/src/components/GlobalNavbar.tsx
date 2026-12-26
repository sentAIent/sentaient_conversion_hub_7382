'use client';

/**
 * Legacy per-page compatibility shim.
 * CategorizedMegaNavbar is now mounted globally in src/app/layout.tsx so all
 * routes share one unified navigation header without duplicate toolbars.
 */
export default function GlobalNavbar() {
  return null;
}
