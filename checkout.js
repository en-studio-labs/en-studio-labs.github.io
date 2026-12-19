// Checkout and subscription links for Eye Rest Timer.
// Fill these in once the Polar account, products and checkout link exist,
// and only when the plugin can be installed from Even Hub.
// Until then every [data-checkout] button stays disabled and every
// [data-portal] link points people to the receipt email or to us.
const EYE_REST = {
  // Hidden until Even Hub approves the plugin (2026-12-19). To open sales, put back:
  // 'https://buy.polar.sh/polar_cl_X4fSr5llROzKtIoPolXhM78mD4thYtNrLXy4O3e6U6C' (Polar live link, yearly product first)
  checkoutUrl: '',
  portalUrl: 'https://polar.sh/en-studio/portal', // Polar customer portal
};

(function () {
  document.querySelectorAll('[data-checkout]').forEach(function (el) {
    if (!EYE_REST.checkoutUrl) return;
    el.setAttribute('href', EYE_REST.checkoutUrl);
    el.classList.remove('disabled');
    el.removeAttribute('aria-disabled');
    el.textContent = el.getAttribute('data-live-label') || el.textContent;
  });
  document.querySelectorAll('[data-portal]').forEach(function (el) {
    if (!EYE_REST.portalUrl) return;
    el.setAttribute('href', EYE_REST.portalUrl);
    el.hidden = false;
  });
  document.querySelectorAll('[data-portal-fallback]').forEach(function (el) {
    if (EYE_REST.portalUrl) el.hidden = true;
  });
})();

// Open the FAQ item a link points to (e.g. #cancel).
(function () {
  function openTarget() {
    var el = location.hash && document.getElementById(location.hash.slice(1));
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView(); }
  }
  window.addEventListener('hashchange', openTarget);
  openTarget();
})();
