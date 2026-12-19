/* Prayer times calculation, runs fully on the device. No network, no keys.
   Astronomical formulas follow the standard solar-position approach (as in PrayTimes.org, public domain algorithms). */
(function (root) {
  var R = Math.PI / 180;
  function sin(d) { return Math.sin(d * R); }
  function cos(d) { return Math.cos(d * R); }
  function tan(d) { return Math.tan(d * R); }
  function asin(x) { return Math.asin(x) / R; }
  function acos(x) { return Math.acos(x) / R; }
  function atan2(y, x) { return Math.atan2(y, x) / R; }
  function acot(x) { return Math.atan(1 / x) / R; }
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }

  // angles: fajr, isha (angle or {min}), maghrib (null=at sunset, or {angle}/{min}), sunrise altitude 0.833 default
  var METHODS = {
    kuwait:   { fajr: 18,   isha: { angle: 17.5 } },
    ummalqura:{ fajr: 18.5, isha: { min: 90 }, ramadanIsha: 120 },
    mwl:      { fajr: 18,   isha: { angle: 17 }, adj: { dhuhr: 1 } },
    egypt:    { fajr: 19.5, isha: { angle: 17.5 }, adj: { dhuhr: 1 } },
    karachi:  { fajr: 18,   isha: { angle: 18 }, adj: { dhuhr: 1 } },
    isna:     { fajr: 15,   isha: { angle: 15 }, adj: { dhuhr: 1 } },
    gulf:     { fajr: 19.5, isha: { min: 90 } },
    uae:      { fajr: 18.2, isha: { angle: 18.2 }, adj: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    qatar:    { fajr: 18,   isha: { min: 90 } },
    turkey:   { fajr: 18,   isha: { angle: 17 }, adj: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 } },
    singapore:{ fajr: 20,   isha: { angle: 18 }, adj: { dhuhr: 1 }, roundUp: true },
    tehran:   { fajr: 17.7, isha: { angle: 14 }, maghrib: { angle: 4.5 } },
    jafari:   { fajr: 16,   isha: { angle: 14 }, maghrib: { angle: 4 } }
  };

  function jd0(y, m, d) { return Date.UTC(y, m - 1, d) / 86400000 + 2440587.5; }

  function sunPos(jd) {
    var D = jd - 2451545.0;
    var g = fix(357.529 + 0.98560028 * D, 360);
    var q = fix(280.459 + 0.98564736 * D, 360);
    var L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    var e = 23.439 - 0.00000036 * D;
    var RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    var eqt = fix(q / 15 - RA + 12, 24) - 12;
    return { decl: asin(sin(e) * sin(L)), eqt: eqt };
  }

  /* p = {fajr:deg, shurooq:deg(0.833), maghrib:{min}|{angle}|null, isha:{min}|{angle}, asr:1|2}
     returns {fajr,sunrise,dhuhr,asr,maghrib,isha} as ms UTC (rounded to the minute) or NaN */
  function compute(y, m, d, lat, lng, p) {
    var J = jd0(y, m, d);
    var rise = p.shurooq == null ? 0.833 : p.shurooq;
    function noon(t) { return 12 - sunPos(J + t / 24).eqt - lng / 15; }
    function angleT(angle, t, dir) {
      var s = sunPos(J + t / 24);
      var tn = 12 - s.eqt - lng / 15;
      var v = (-sin(angle) - sin(lat) * sin(s.decl)) / (cos(lat) * cos(s.decl));
      if (v > 1 || v < -1) return NaN;
      return tn + dir * acos(v) / 15;
    }
    function asrT(f, t) {
      var s = sunPos(J + t / 24);
      var a = -acot(f + tan(Math.abs(lat - s.decl)));
      return angleT(a, t, 1);
    }
    var off = lng / 15;
    var T = { fajr: 5 - off, sunrise: 6 - off, dhuhr: 12 - off, asr: 13 - off, sunset: 18 - off, maghrib: 18 - off, isha: 18 - off };
    var n = {};
    for (var i = 0; i < 4; i++) {
      n.fajr = angleT(p.fajr, T.fajr, -1);
      n.sunrise = angleT(rise, T.sunrise, -1);
      n.dhuhr = noon(T.dhuhr);
      n.asr = asrT(p.asr || 1, T.asr);
      n.sunset = angleT(rise, T.sunset, 1);
      if (p.maghrib && p.maghrib.angle != null) n.maghrib = angleT(p.maghrib.angle, T.maghrib, 1);
      else n.maghrib = n.sunset + ((p.maghrib && p.maghrib.min) || 0) / 60;
      if (p.isha.min != null) n.isha = n.maghrib + p.isha.min / 60;
      else n.isha = angleT(p.isha.angle, T.isha, 1);
      for (var k in n) if (!isNaN(n[k])) T[k] = n[k];
    }
    // high latitude fallback: angle-based night portion
    var night = fix(n.sunrise - n.sunset, 24);
    if (isNaN(night) || night === 0) night = 12;
    var fp = p.fajr / 60 * night;
    if (isNaN(n.fajr) || fix(n.sunrise - n.fajr, 24) > fp) n.fajr = n.sunrise - fp;
    if (p.isha.angle != null) {
      var ip = p.isha.angle / 60 * night;
      if (isNaN(n.isha) || fix(n.isha - n.sunset, 24) > ip) n.isha = n.sunset + ip;
    }
    var base = Date.UTC(y, m - 1, d), out = {};
    ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
      if (isNaN(n[k])) { out[k] = NaN; return; }
      var ms = base + n[k] * 3600000 + ((p.adj && p.adj[k]) || 0) * 60000;
      out[k] = (p.roundUp ? Math.ceil(ms / 60000) : Math.round(ms / 60000)) * 60000;
    });
    return out;
  }

  var KAABA = { lat: 21.422487, lon: 39.826206 };
  function qibla(lat, lon) {
    var dl = (KAABA.lon - lon) * R, p1 = lat * R, p2 = KAABA.lat * R;
    var y = Math.sin(dl), x = Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl);
    return fix(Math.atan2(y, x) / R, 360);
  }
  function distanceKm(lat, lon, lat2, lon2) {
    var a = Math.sin((lat2 - lat) * R / 2), b = Math.sin((lon2 - lon) * R / 2);
    var h = a * a + Math.cos(lat * R) * Math.cos(lat2 * R) * b * b;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }

  root.PT = { compute: compute, METHODS: METHODS, qibla: qibla, distanceKm: distanceKm, KAABA: KAABA, fix: fix };
  if (typeof module !== 'undefined') module.exports = root.PT;
})(typeof window !== 'undefined' ? window : globalThis);
