// Tells Polar's checkout which page of ours, and which link to it, someone came from.
// Nothing is stored in the browser: both are only added to the address of the checkout. If this
// does not run, the buttons still work.
//   utm_source    the channel label of the link to this page (?src=discord), if it had a proper one
//   utm_campaign  the app whose page this is; Eye Rest Timer has a checkout link of its own and gets none
(function () {
  var label = new URLSearchParams(location.search).get('src') || '';
  if (!/^[a-z0-9-]{1,40}$/.test(label)) label = '';
  var app = (/(yoga|pilates|stretch|bodyweight|meditation)(-ko)?(\.html)?$/.exec(location.pathname) || [])[1];
  document.querySelectorAll('a[href]').forEach(function (a) {
    var to;
    try { to = new URL(a.href); } catch (e) { return; }
    if (to.origin === 'https://buy.polar.sh') {
      if (label) to.searchParams.set('utm_source', label);
      if (app) to.searchParams.set('utm_campaign', app);
      if (label || app) a.href = to.href;
    } else if (label && to.origin === location.origin && to.pathname !== location.pathname &&
               /\/(eye-rest|yoga|pilates|stretch|bodyweight|meditation)(-ko)?(\.html)?$/.test(to.pathname)) {
      to.searchParams.set('src', label); // the same page in the other language, or another app's
      a.href = to.href;
    }
  });
})();
