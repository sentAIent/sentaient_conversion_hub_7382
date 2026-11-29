"use client";

import React, { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';
import { I18nManager, SUPPORTED_LOCALES, SupportedLocale } from '@/lib/i18n';

export default function LocaleSwitcher() {
  const [locale, setLocale] = useState<SupportedLocale>('en');

  useEffect(() => {
    setLocale(I18nManager.getInstance().getLocale());
  }, []);

  const handleChange = (newLocale: SupportedLocale) => {
    I18nManager.getInstance().setLocale(newLocale);
    setLocale(newLocale);
    window.location.reload();
  };

  return (
    <div className="flex items-center space-x-1.5 bg-gray-900 border border-gray-800 px-2.5 py-1 rounded-lg text-xs text-gray-300">
      <Globe size={13} className="text-gray-400" />
      <select
        value={locale}
        onChange={(e) => handleChange(e.target.value as SupportedLocale)}
        className="bg-transparent text-gray-300 focus:outline-none cursor-pointer"
        aria-label="Select Interface Language"
      >
        {Object.values(SUPPORTED_LOCALES).map((loc) => (
          <option key={loc.code} value={loc.code} className="bg-gray-900 text-white">
            {loc.nativeName} ({loc.code.toUpperCase()})
          </option>
        ))}
      </select>
    </div>
  );
}
