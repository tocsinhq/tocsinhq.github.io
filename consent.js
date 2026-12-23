// Visitor analytics and the cookie banner. Microsoft Clarity runs for every visitor and stores no cookies
// for this site until "Allow" (Microsoft's own domains still set theirs). "Allow" also turns on Google Analytics. "Allow" is remembered in this browser,
// "No thanks" lasts for this visit, and "Cookie settings" in the footer reopens the choice.
(() => {
  const GA_ID = 'G-XT2Y1K7X1R';
  const CLARITY_ID = 'zxj2v9s6pf';
  const KEY = 'tocsin:consent';

  const readChoice = () => {
    try {
      if (localStorage.getItem(KEY) === 'granted') return 'granted';
      return sessionStorage.getItem(KEY) === 'denied' ? 'denied' : null;
    } catch { return null; }
  };
  const saveChoice = choice => {
    try {
      if (choice === 'granted') localStorage.setItem(KEY, choice);
      else { localStorage.removeItem(KEY); sessionStorage.setItem(KEY, choice); }
    } catch {}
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

  const allow = () => {
    window[`ga-disable-${GA_ID}`] = false;
    setClarity(true);
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    // gtag.js reads the arguments object itself, so it must be pushed as is.
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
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
      banner.innerHTML = '<p>Microsoft Clarity records clicks and scrolling here, and Microsoft may set its own cookies. Allow adds Google Analytics and cookies for this site that recognise return visits. <a href="/privacy.html">Privacy</a></p>'
        + '<div><button type="button" data-choice="denied">No thanks</button><button type="button" data-choice="granted">Allow</button></div>';
      banner.addEventListener('click', e => {
        const choice = e.target.dataset && e.target.dataset.choice;
        if (!choice) return;
        saveChoice(choice);
        (choice === 'granted' ? allow : deny)();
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
    const run = () => (readChoice() === 'granted' ? allow() : setClarity(false));
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 3000 });
    else setTimeout(run, 1);
    if (readChoice() === null) setTimeout(() => open(false), 700);
  };
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
})();
