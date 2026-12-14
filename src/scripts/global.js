/**
 * Global UI behaviors: top clock + promo bar.
 * Runs on every page.
 */
(function () {
  'use strict';

  // --- BD Clock ---
  function getBDTimeString(date) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(date);
  }
  function tickClock() {
    const el = document.getElementById('topClock');
    if (el) el.textContent = 'BD Time: ' + getBDTimeString(new Date());
  }
  tickClock();
  setInterval(tickClock, 1000);

  // --- Promo bar ---
  function setupPromoBar() {
    const bar = document.getElementById('promoBar');
    const close = document.getElementById('promoClose');
    if (!bar || !close) return;

    const key = 'nu_promo_dismissed_session_v1';
    const SHOW_AFTER_SCROLL_Y = 220;
    let dismissed = false;
    let hasShownByScroll = false;
    try { dismissed = sessionStorage.getItem(key) === '1'; } catch (e) {}

    function showPromo() {
      if (dismissed) return;
      bar.classList.add('visible');
      document.body.classList.add('promo-visible');
    }
    function hidePromo() {
      bar.classList.remove('visible');
      document.body.classList.remove('promo-visible');
    }
    function onScroll() {
      if (dismissed || hasShownByScroll) return;
      if (window.scrollY > SHOW_AFTER_SCROLL_Y) {
        hasShownByScroll = true;
        showPromo();
      }
    }
    if (!dismissed) {
      if (window.scrollY > SHOW_AFTER_SCROLL_Y) {
        hasShownByScroll = true;
        showPromo();
      } else {
        window.addEventListener('scroll', onScroll, { passive: true });
      }
    }
    close.addEventListener('click', function () {
      dismissed = true;
      hidePromo();
      try { sessionStorage.setItem(key, '1'); } catch (e) {}
      window.removeEventListener('scroll', onScroll);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupPromoBar);
  } else {
    setupPromoBar();
  }
})();
