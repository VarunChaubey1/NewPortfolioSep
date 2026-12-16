(() => {
  const q = (s) => document.querySelector(s);
  const top = q(".totop");
  function scroll() {
    top.hidden = scrollY < innerHeight;
  }
  scroll();
  addEventListener("scroll", scroll, { passive: true });
  function draw() {
    const brand = q("#brand").selectedIndex,
      fb = q("#platform").selectedIndex;
    const vals = [0, 1, 2].map((m) => {
      let a = 0,
        b = 0;
      for (let i = 1; i <= 6; i++) {
        if (brand && i !== brand) continue;
        const n = (i * 19 + 34 + fb * 13) * [1000, 24, 3][m];
        a += n;
        b += Math.round(n * (1 + ([23, -15, 6][m] + ((i % 3) - 1) * 19 + fb * (m === 0 ? -31 : 12)) / 100));
      }
      return [a, b];
    });
    q("#trends").innerHTML =
      vals
        .map(([a, b], j) => {
          const delta = (b / a - 1) * 100,
            max = Math.max(a, b);
          return (
            '<div class="rowdata"><b>' +
            [fb ? "Impressions" : "Views", "Interactions", fb ? "Net follows" : "New follows"][j] +
            "</b><span>" +
            a.toLocaleString("en-IN") +
            " → " +
            b.toLocaleString("en-IN") +
            '</span></div><div class="track"><span class="old" style="width:' +
            (100 * a) / max +
            '%"></span></div><div class="track"><span style="width:' +
            (100 * b) / max +
            '%"></span></div><div style="text-align:right;font-size:13px;color:#ffad89">' +
            (delta > 0 ? "+" : "") +
            delta.toFixed(1) +
            "%</div>"
          );
        })
        .join("") + "<small>Ivory · prior week &nbsp; / &nbsp; Copper · latest week</small>";
  }
  q("#brand").onchange = q("#platform").onchange = draw;
  draw();
})();
