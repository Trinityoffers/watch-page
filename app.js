(function () {
  var API = 'https://watch-api.trinityoffer.com';
  var host = location.hostname;
  var params = new URLSearchParams(location.search);
  if (host === 'localhost' || host === '127.0.0.1') {
    var override = params.get('api');
    if (override) API = override.replace(/\/+$/, '');
  }

  var code = params.get('c');
  if (!code || !/^[A-Za-z0-9]{4,10}$/.test(code)) return;

  var sent = {};
  function send(ev) {
    if (sent[ev]) return;
    sent[ev] = true;
    var body = JSON.stringify({ c: code, ev: ev, t: Date.now() });
    var url = API + '/e';
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(url, body)) return;
    } catch (e) {}
    try {
      fetch(url, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' });
    } catch (e) {}
  }

  // open: only after 1.5 s of continuous visibility
  var timer = null;
  function arm() {
    if (sent.open || timer) return;
    if (document.visibilityState === 'visible') {
      timer = setTimeout(function () {
        timer = null;
        if (document.visibilityState === 'visible') send('open');
      }, 1500);
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' && timer) { clearTimeout(timer); timer = null; }
    else arm();
  });
  arm();

  var v = document.getElementById('v');
  if (v) {
    v.addEventListener('play', function () { send('play'); });
    v.addEventListener('timeupdate', function () {
      if (!v.duration || !isFinite(v.duration)) return;
      var p = v.currentTime / v.duration * 100;
      if (p >= 25) send('p25');
      if (p >= 50) send('p50');
      if (p >= 75) send('p75');
      if (p >= 98) send('p100');
    });
    v.addEventListener('ended', function () { send('p100'); });
  }

  var call = document.getElementById('call');
  var text = document.getElementById('text');
  if (call) call.addEventListener('click', function () { sent.call = false; send('call'); });
  if (text) text.addEventListener('click', function () { sent.text = false; send('text'); });
})();
