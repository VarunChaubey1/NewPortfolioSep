(() => {
  const panel = document.querySelector(".ledger");
  const rows = [...panel.querySelectorAll("tbody tr")];
  const filters = panel.querySelector(".filters");
  const buttons = [...filters.querySelectorAll("button")];
  const both = panel.querySelector("#reading").textContent;
  const readings = {
    all: both,
    "01": "Two orders were placed on 1 December. The refund on order B belongs to the next day.",
    "02": "Only order C is new. The refund for B reduces today’s ₹600 sale to ₹300 net sales."
  };
  const money = new Intl.NumberFormat("en-IN", {style: "currency", currency: "INR", maximumFractionDigits: 0});
  function show(period) {
    const sold = new Set();
    let sales = 0, refunds = 0;
    for (const row of rows) {
      row.hidden = period !== "all" && !row.querySelector("time").dateTime.endsWith("-" + period);
      if (row.hidden) continue;
      const value = Number(row.cells[3].dataset.inr);
      if (row.cells[2].textContent === "Sale") {
        sales += value;
        sold.add(row.cells[1].textContent);
      } else refunds -= value;
    }
    const values = [sold.size, money.format(sales), money.format(refunds), money.format(sales - refunds)];
    panel.querySelectorAll("dd").forEach((el,i) => el.textContent = values[i]);
    panel.querySelector("#reading").textContent = readings[period];
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.period === period));
  }
  for (const b of buttons) b.addEventListener("click", () => show(b.dataset.period));
  filters.hidden = false;
})();
