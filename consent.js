// Visitor analytics and the cookie banner. Google Analytics and Microsoft Clarity run for every visitor until
// they choose "No thanks". Clarity stores no cookies for this site until "Allow" (Microsoft's own domains still
// set theirs); Google Analytics does, except in ASK_FIRST places, where it also waits for "Allow". The choice is
// kept in this browser, and "Cookie settings" in the footer reopens it.
(() => {
  const GA_ID = 'G-XT2Y1K7X1R';
  const CLARITY_ID = 'zxj2v9s6pf';
  const KEY = 'tocsin:consent';
  // EU/EEA, UK, Switzerland and Quebec ask for consent before analytics cookies. Google matches them by location.
  const ASK_FIRST = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH','CA-QC'];

  const readChoice = () => {
    try {
      const saved = localStorage.getItem(KEY);
      return saved === 'granted' || saved === 'denied' ? saved : null;
    } catch { return null; }
  };
  const saveChoice = choice => {
    try { localStorage.setItem(KEY, choice); } catch {}
  };

  const addScript = src => {
    const s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  };

  // The queue holds the consent call until Clarity's script arrives, so it starts in the right mode.
  const setClarity = granted => {
    if (!window.clarity) {
      const q = [];
      window.clarity = Object.assign((...args) => void q.push(args), { q });
      addScript(`https://www.clarity.ms/tag/${CLARITY_ID}`);
    }
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: granted ? 'granted' : 'denied' });
  };

  const load = allowed => {
    window[`ga-disable-${GA_ID}`] = false;
    setClarity(allowed);
    if (window.gtag) {
      if (allowed) window.gtag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    window.dataLayer = window.dataLayer || [];
    // gtag.js reads the arguments object itself, so it must be pushed as is.
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    const ads = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
    window.gtag('consent', 'default', { ...ads, analytics_storage: 'granted' });
    window.gtag('consent', 'default', { analytics_storage: 'denied', region: ASK_FIRST });
    if (allowed) window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    addScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  };

  const deny = () => {
    window[`ga-disable-${GA_ID}`] = true;
    setClarity(false);
    const host = location.hostname.replace(/^www\./, '');
    for (const c of document.cookie.split(';')) {
      const name = c.split('=')[0].trim();
      if (!name.startsWith('_ga') && name !== '_clck' && name !== '_clsk') continue;
      for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    }
  };

  const style = document.createElement('style');
  style.textContent = `
.consent { position: fixed; z-index: 6; inset: auto 0 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 32px; padding: 16px max(20px, calc((100vw - 1280px) / 2 + 32px)) calc(16px + env(safe-area-inset-bottom)); border-top: 1px solid rgba(255,255,255,.14); background: rgba(9,10,13,.92); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); color: #a3abb8; font-size: .9375rem; line-height: 1.5; }
.consent p { max-width: 44rem; margin: 0; }
.consent a { color: #fff; text-underline-offset: .22em; }
.consent div { display: flex; gap: 10px; }
.consent button { min-height: 40px; padding: 0 22px; border: 0; border-radius: 999px; font-family: inherit; font-size: .9375rem; font-weight: 500; cursor: pointer; background: rgba(23,26,32,.9); color: #f3f5f9; box-shadow: inset 0 0 0 1px rgba(255,255,255,.18); }
.consent button[data-choice="granted"] { background: #f3f5f9; color: #07080a; box-shadow: none; }`;

  let banner;
  const open = byUser => {
    if (!banner) {
      document.head.appendChild(style);
      banner = document.createElement('section');
      banner.className = 'consent';
      banner.setAttribute('aria-label', 'Cookie consent');
      banner.innerHTML = '<p>Google Analytics and Microsoft Clarity measure visits here and use cookies. In Europe, the UK and Quebec, cookies for this site wait for Allow. No thanks turns them off. <a href="/privacy.html">Privacy</a></p>'
        + '<div><button type="button" data-choice="denied">No thanks</button><button type="button" data-choice="granted">Allow</button></div>';
      banner.addEventListener('click', e => {
        const choice = e.target.dataset && e.target.dataset.choice;
        if (!choice) return;
        saveChoice(choice);
        if (choice === 'granted') load(true);
        else deny();
        banner.remove();
        banner = null;
      });
      document.body.appendChild(banner);
    }
    if (byUser) banner.querySelector('button').focus();
  };

  addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-consent]')) open(true); });

  const start = () => {
    // Read again here: a click on the banner before the page settles must not be undone.
    const run = () => {
      const choice = readChoice();
      if (choice !== 'denied') load(choice === 'granted');
      else setClarity(false);
    };
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 });
    else setTimeout(run, 1);
    if (readChoice() === null) setTimeout(() => open(false), 700);
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
})();
