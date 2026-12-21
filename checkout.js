// Checkout and subscription links for Eye Rest Timer.
// Eye Rest Timer is on Even Hub (public since 2026-12-21), so checkout is open.
// The pages also carry the checkout link in their HTML, so the buttons work
// even if this script does not run.
const EYE_REST = {
  checkoutUrl: 'https://buy.polar.sh/polar_cl_X4fSr5llROzKtIoPolXhM78mD4thYtNrLXy4O3e6U6C', // Polar checkout link (live), yearly product first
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
