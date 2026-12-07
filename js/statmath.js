/* Statistics math (mirrors tools/statmath.py; cross-checked by tools/verify.mjs). */
window.FHQ = window.FHQ || {};
(function () {
  function erf(x) { // Abramowitz-Stegun 7.1.26 is too coarse; use a series/continued-fraction combo
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    if (x < 3) { // Maclaurin series
      var sum = x, term = x, n = 0;
      while (Math.abs(term) > 1e-17 * Math.abs(sum) && n < 200) { n++; term *= -x * x / n; sum += term / (2 * n + 1); }
      return s * 2 / Math.sqrt(Math.PI) * sum;
    }
    // continued fraction for erfc
    var f = 0; for (var k = 60; k >= 1; k--) f = k / 2 / (x + f);
    return s * (1 - Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f));
  }
  function phi(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  function round(v, d) { var m = Math.pow(10, d); return Math.round((v + (v >= 0 ? 1e-12 : -1e-12)) * m) / m; }
  function tablePhi(z) { return round(phi(round(z, 2)), 4); }
  function invPhi(p) { var lo = -10, hi = 10; for (var i = 0; i < 200; i++) { var m = (lo + hi) / 2; if (phi(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function lgamma(x) { // Lanczos
    var g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1; var a = c[0], t = x + g + 0.5; for (var i = 1; i < g + 2; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function betacf(a, b, x) {
    var MAXIT = 300, EPS = 3e-16, FPMIN = 1e-300, qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; var h = d;
    for (var m = 1; m <= MAXIT; m++) {
      var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN; c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN; d = 1 / d;
      var de = d * c; h *= de; if (Math.abs(de - 1) < EPS) break;
    }
    return h;
  }
  function betai(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }
  function tCdf(t, df) { var x = df / (df + t * t), tail = 0.5 * betai(df / 2, 0.5, x); return t > 0 ? 1 - tail : tail; }
  function tInv(p, df) { var lo = -100, hi = 100; for (var i = 0; i < 200; i++) { var m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function tStar(conf, df) { return round(tInv(1 - (1 - conf) / 2, df), 3); }
  function normPdf(x) { return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); }
  function tPdf(x, df) { return Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - (df + 1) / 2 * Math.log(1 + x * x / df)); }
  FHQ.sm = {erf:erf, phi:phi, tablePhi:tablePhi, invPhi:invPhi, tCdf:tCdf, tInv:tInv, tStar:tStar, normPdf:normPdf, tPdf:tPdf, round:round,
    Z_STAR:{"0.8":1.282,"0.9":1.645,"0.95":1.96,"0.98":2.326,"0.99":2.576}};
})();
