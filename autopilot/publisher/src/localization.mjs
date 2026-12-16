/**
 * Multi-language localization layer for Maya Gemini copy & Gemini 2.5 Flash Neural TTS.
 */

export const SUPPORTED_LANGUAGES = [
  {
    code: 'en',
    label: 'English',
    googleTtsLang: 'en',
    ctaBanner: 'USE IN BROWSER TODAY • SIGN UP FREE',
    ctaMobileLiveBanner: 'LIVE ON MOBILE STORES + WEB • SIGN UP FREE',
    signupLabel: 'Sign up free at sentaient.com/register',
    liveBadge: 'LIVE ON WEB TODAY',
    promptDirective: 'Write all spoken scripts, hooks, slides, and captions in crisp natural US English.',
  },
  {
    code: 'es',
    label: 'Español',
    googleTtsLang: 'es',
    ctaBanner: 'ÚSALO EN TU NAVEGADOR HOY • REGÍSTRATE GRATIS',
    ctaMobileLiveBanner: 'YA DISPONIBLE EN APPS Y WEB • REGÍSTRATE GRATIS',
    signupLabel: 'Regístrate gratis en sentaient.com/register',
    liveBadge: 'EN VIVO EN LA WEB HOY',
    promptDirective: 'Write all copy (hook, voiceoverScript, videoCaption, youtubeTitle, xPost, linkedinPost, shortPost, carouselSlides, councilSegments, podcastSegments, redditTitle, redditPost, emailSubject) in natural modern Spanish while preserving https://sentaient.com URLs and hashtags.',
  },
  {
    code: 'pt',
    label: 'Português',
    googleTtsLang: 'pt',
    ctaBanner: 'USE NO NAVEGADOR HOJE • CADASTRE-SE GRÁTIS',
    ctaMobileLiveBanner: 'NAS LOJAS MOBILE E WEB • CADASTRE-SE GRÁTIS',
    signupLabel: 'Cadastre-se grátis em sentaient.com/register',
    liveBadge: 'AO VIVO NA WEB HOJE',
    promptDirective: 'Write all copy and spoken turns in natural Brazilian Portuguese while preserving https://sentaient.com URLs.',
  },
  {
    code: 'fr',
    label: 'Français',
    googleTtsLang: 'fr',
    ctaBanner: 'ESSAYEZ EN LIGNE AUJOURD’HUI • INSCRIPTION GRATUITE',
    ctaMobileLiveBanner: 'DISPONIBLE SUR STORES ET WEB • INSCRIPTION GRATUITE',
    signupLabel: 'Inscription gratuite sur sentaient.com/register',
    liveBadge: 'EN LIGNE AUJOURD’HUI',
    promptDirective: 'Write all copy and spoken turns in natural modern French while preserving https://sentaient.com URLs.',
  },
  {
    code: 'de',
    label: 'Deutsch',
    googleTtsLang: 'de',
    ctaBanner: 'JETZT IM BROWSER STARTEN • KOSTENLOS REGISTRIEREN',
    ctaMobileLiveBanner: 'IM APP STORE, PLAY STORE & WEB • KOSTENLOS',
    signupLabel: 'Kostenlos registrieren auf sentaient.com/register',
    liveBadge: 'JETZT LIVE IM BROWSER',
    promptDirective: 'Write all copy and spoken turns in sharp modern German while preserving https://sentaient.com URLs.',
  },
  {
    code: 'ja',
    label: '日本語',
    googleTtsLang: 'ja',
    ctaBanner: 'ブラウザで今すぐ体験 • 無料登録はこちら',
    ctaMobileLiveBanner: 'アプリストア＆Webで公開中 • 無料登録はこちら',
    signupLabel: '無料登録: sentaient.com/register',
    liveBadge: 'ブラウザで今すぐ利用可能',
    promptDirective: 'Write all copy and spoken turns in natural conversational Japanese while preserving https://sentaient.com URLs.',
  },
];

export function resolveLanguage(langCode = 'en') {
  const norm = String(langCode || 'en').trim().toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGES.find((l) => l.code === norm) || SUPPORTED_LANGUAGES[0];
}

export function localizeBannerText(language, storeMessaging) {
  const lang = resolveLanguage(language?.code || language);
  if (storeMessaging && storeMessaging.mode !== 'web_only_pending') {
    return lang.code === 'en' ? storeMessaging.ctaBannerTitle : lang.ctaMobileLiveBanner;
  }
  return lang.ctaBanner;
}
