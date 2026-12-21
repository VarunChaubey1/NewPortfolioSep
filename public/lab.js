(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  let data=[]
  const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
  const resetData=()=>{
    data=[];$("#calculated").hidden=true
    $("#lab-region").replaceChildren()
    $("#lab-channel").replaceChildren()
    $("#lab-trend").removeAttribute("aria-label")
    $("#lab-rows").textContent="—"
    for (const node of $$(".lab-kpi strong")) node.textContent="—"
    $("#hint").textContent="Values stay in this browser tab."
    $("#lab-breakdown").replaceChildren();$("#lab-trend").replaceChildren()
  }
  $("#sample").onclick = () => {
    $("#rows").value = "1\tEast\tOnline\t10\t1000\t300\n2\tWest\tRetail\t5\t2000\t200";
    $("#paste").requestSubmit();
  };
  $("#paste").onreset=resetData
  addEventListener("pagehide", () => $("#paste").reset())
  $("#rows").oninput=resetData
  $("#paste").onsubmit=ev=>{
    ev.preventDefault()
    resetData()
    const rows=$("#rows").value.trim().split(/\r?\n/)
    const seen = new Set(), regions = new Map(), channels = new Map();
    for(let i=0;i<rows.length;i++){
      const parts=rows[i].split("\t").map(s=>s.trim())
      const [month,r,c,ord,rev,prof]=parts
      if(parts.length!==6||parts.some(s=>!s)||!/^([1-9]|1[0-2])$/.test(month)||![r,c].every(s=>/^[\p{L}\p{N} ._&-]{1,36}$/u.test(s))||!/^\d+$/.test(ord)||![ord,rev,prof].every(n=>/^-?\d+(\.\d+)?$/.test(n)&&Math.abs(+n)<1e14)||+rev<0){
        $("#hint").textContent="Check row "+(i+1)+". Use six tab-separated columns, month 1–12 and plain numeric amounts.";return
      }
      // Match duplicate detection and grouping while preserving the first spelling.
      if (!regions.has(r.toLowerCase())) regions.set(r.toLowerCase(), r);
      if (!channels.has(c.toLowerCase())) channels.set(c.toLowerCase(), c);
      const key = [month, r, c].join("|").toLowerCase();
      if (seen.has(key)) {
        $("#hint").textContent = "Duplicate month, region and channel at row " + (i + 1) + ". Combine matching rows first.";
        return;
      }
      seen.add(key);
      data.push({m:+month-1,r:regions.get(r.toLowerCase()),c:channels.get(c.toLowerCase()),orders:+ord,revenue:+rev,profit:+prof})
    }
    const populate=(id,key,title)=>{
      const items=[...new Set(data.map(x=>x[key]))]
      $(id).replaceChildren(new Option(title,''),...items.map(n=>new Option(n,n)))
    }
    populate('#lab-region','r','All regions');populate('#lab-channel','c','All channels')
    $('#lab-period').value='all'
    $('#calculated').hidden=false
    $('#hint').textContent='Calculated from your entries only.'
    update()
  }
  const sum = (rows, k) => rows.reduce((a, x) => a + x[k], 0);
  const money = (n) =>
    "₹" +
    (n >= 1e7
      ? (n / 1e7).toFixed(2) + "Cr"
      : n >= 1e5
        ? (n / 1e5).toFixed(2) + "L"
        : Math.round(n).toLocaleString("en-IN"));
  const fmt = (n) => Math.round(n).toLocaleString("en-IN");
  function update() {
    const region = $("#lab-region").value,
      channel = $("#lab-channel").value,
      period = $("#lab-period").value;
    const rows = data.filter(
      (x) =>
        (!region || x.r === region) &&
        (!channel || x.c === channel) &&
        (period === "all" || Math.floor(x.m / 3) === +period),
    );
    if(!rows.length){
      for(const node of $$(".lab-kpi strong"))node.textContent="—"
      $("#lab-trend").replaceChildren();$("#lab-trend").setAttribute('aria-label','No rows');$("#lab-breakdown").textContent="No rows match these filters.";$("#lab-rows").textContent="0 rows";return
    }
    const rev = sum(rows, "revenue"),
      ord = sum(rows, "orders"),
      pr = sum(rows, "profit");
    $("#k-revenue").textContent = money(rev);
    $("#k-orders").textContent = fmt(ord);
    $("#k-margin").textContent = rev?((100*pr)/rev).toFixed(1)+"%":"—";
    $("#k-aov").textContent = ord?money(rev/ord):"—";
    $("#lab-rows").textContent = rows.length === 1 ? "1 row included" : rows.length + " rows included";
    const ms = months
      .map((label, m) => ({
        label,
        m,
        v: sum(
          rows.filter((x) => x.m === m),
          "revenue",
        ),
      }))
      .filter((x) => rows.some(row=>row.m===x.m));
    const top = Math.max(...ms.map((x) => x.v * 1.12), 3),
      x = (i) => 48 + i * (470 / Math.max(1, ms.length - 1)),
      y = (v) => 191 - (v / top) * 166;
    const points = ms.map((v, i) => x(i) + "," + y(v.v)).join(" ");
    let out =
      '<defs><linearGradient id="lab-grad" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff7849" stop-opacity=".32"/><stop offset="1" stop-color="#ff7849" stop-opacity="0"/></linearGradient></defs>';
    for (let i = 0; i < 4; i++) {
      const v = (top * i) / 3;
      out += `<line x1="48" y1="${y(v)}" x2="518" y2="${y(v)}" stroke="#ffffff15"/><text x="42" y="${y(v) + 4}" fill="#a6a39b" font-size="10" text-anchor="end">${money(v)}</text>`;
    }
    out += `<polygon points="48,191 ${points} ${x(ms.length - 1)},191" fill="url(#lab-grad)"/><polyline points="${points}" stroke="#ff8c64" stroke-width="2.8" fill="none" stroke-linejoin="round"/>`;
    ms.forEach(
      (v, i) =>
        (out += `<circle cx="${x(i)}" cy="${y(v.v)}" r="4" fill="#ff9e79" stroke="#181714" stroke-width="1.5"><title>${v.label}: ${money(v.v)}</title></circle><text x="${x(i)}" y="214" text-anchor="middle" font-size="10" fill="#a6a39b">${v.label}</text>`),
    );
    $("#lab-trend").innerHTML = out;
    $("#lab-trend").setAttribute(
      "aria-label",
      "Monthly revenue: " + ms.map((x) => x.label + " " + money(x.v)).join(", "),
    );
    $("#lab-breakdown").innerHTML = [...new Set(rows.map(x => x.r))]
      .map((r) => {
        let v = sum(
            rows.filter((x) => x.r === r),
            "revenue",
          ),
          pct = rev ? (100 * v) / rev : 0;
        return `<div><div class="line-label"><span>${r.replaceAll("&","&amp;")}</span><span>${money(v)} · ${pct.toFixed(0)}%</span></div><div class="lab-track"><div class="lab-fill" style="width:${pct}%"></div></div></div>`;
      })
      .join("");
  }
  $$(".lab-controls select").forEach((x) => x.addEventListener("change", update));
  $("#lab-reset").onclick = () => {
    $$(".lab-controls select").forEach((x) => (x.selectedIndex = 0));
    update();
  };
})();
