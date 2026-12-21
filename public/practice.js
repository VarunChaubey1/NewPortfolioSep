(() => {
  const q = id => document.getElementById(id);
  const orders = [[1,"East",500],[2,"West",300],[3,"East",500]];
  function showSql() {
    const rank = q("query").value === "rank";
    const area = q("area").value;
    const set = orders.filter(r => area === "All" || r[1] === area);
    const values = [...new Set(set.map(row => row[2]))].sort((a,b)=>b-a);
    const expression = rank ? "DENSE_RANK() OVER (ORDER BY amount DESC)" : "SUM(amount) OVER (ORDER BY id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)";
    q("query-code").textContent = "WITH orders(id, region, amount) AS (\n VALUES (1, 'East', 500), (2, 'West', 300), (3, 'East', 500)\n)\nSELECT *, " + expression + " AS result\nFROM orders" +
       (area === "All" ? "" : "\nWHERE region = '" + area + "'") + "\nORDER BY id;";
    let total = 0;
    q("metric").textContent = rank ? "Rank" : "Total";
    q("result").replaceChildren(...set.map(row => {
      total += row[2];
      const tr = document.createElement("tr");
      for (const v of [...row, rank ? values.indexOf(row[2])+1 : total]) tr.insertCell().textContent = v;
      return tr;
    }));
  }
  q("query").onchange = q("area").onchange = showSql;
  showSql();
  function dax(weighted) {
    q("weighted").setAttribute("aria-pressed", String(weighted));
    q("average").setAttribute("aria-pressed", String(!weighted));
    q("formula").textContent = weighted ? "Margin = DIVIDE(SUM(Orders[Profit]), SUM(Orders[Revenue]))" : "Mean order margin = AVERAGEX(Orders, DIVIDE(Orders[Profit], Orders[Revenue]))";
    q("explain").textContent = weighted ? "13% · ₹130 total profit ÷ ₹1,000 total revenue. Use this for overall margin." : "25% · The two orders count equally even though the second generates nine times more revenue.";
  }
  q("average").onclick = () => dax(false);
  q("weighted").onclick = () => dax(true);
  dax(true);
  const inputs = ["hours","left","rate"].map(q);
  function savings() {
    const [hours,left,rate] = inputs.map(i => i.valueAsNumber);
    const format = n => n.toLocaleString("en-IN",{maximumFractionDigits:2});
    q("savings").textContent = inputs.some(i=>!i.value || !i.validity.valid) || left>hours ?
      "Use non-negative numbers and keep remaining hours within manual hours." :
      format(hours-left) + " hours per month · ₹" + format((hours-left)*rate) + " in estimated monthly capacity";
  }
  inputs.forEach(i => i.oninput = savings);
  savings();
  const notes = ["Check the source date and whether each API returned every page.",
    "Retry a failed batch without creating a second copy of the same order.",
    "Reconcile distinct order IDs and totals before joining marketing spend.",
    "Check totals and test the report under each intended role."];
  const controls = [...q("stages").querySelectorAll("button")];
  controls.forEach((button,i) => button.onclick = () => {
    controls.forEach(b => b.setAttribute("aria-pressed", String(b===button)));
    q("stage-note").textContent = notes[i];
  });
  controls[0].click();
})();
