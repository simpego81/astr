/* demo-consent.js — dev-only: refills the consent form from the query string
 * (the server serves static files only; no dynamic HTML is ever built). */
(function () {
  'use strict';
  var q = new URLSearchParams(window.location.search);
  ['client_id', 'redirect_uri', 'state', 'nonce', 'code_challenge', 'code_challenge_method'].forEach(function (k) {
    var el = document.getElementById('c-' + ({
      client_id: 'client', redirect_uri: 'redirect', state: 'state',
      nonce: 'nonce', code_challenge: 'challenge', code_challenge_method: 'method'
    }[k]));
    if (el) { el.value = q.get(k) || ''; }
  });
})();
