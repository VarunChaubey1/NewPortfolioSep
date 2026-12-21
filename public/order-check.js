// Walk through a synthetic import, including the earlier batches when skipping ahead.
(() => {
  const demo = document.getElementById("order-demo");
  const controls = [...demo.querySelectorAll("button")];
  const first = [{id:"A", amount:400, version:1}, {id:"B", amount:600, version:1}];
  const batches = [first, first, [{id:"B", amount:650, version:2}]];
  const inr = amount => "₹" + amount.toLocaleString("en-IN");
  function show(step) {
    const orders = new Map();
    let rawSum = 0;
    for (const batch of batches.slice(0, step+1)) {
      for (const row of batch) {
        rawSum += row.amount;
        const prior = orders.get(row.id);
        if (!prior || row.version > prior.version) orders.set(row.id,row);
      }
    }
    const total = [...orders.values()].reduce((sum,row) => sum+row.amount,0);
    const explanations = [
      "The first import contains two different order IDs. Both count towards revenue.",
      "Adding every row would show " + inr(rawSum) + ". Matching order IDs and timestamps keep revenue at " + inr(total) + ".",
      "The newer value replaces order B’s original amount. Revenue rises by " + inr(orders.get("B").amount-first[1].amount) + " and the order count stays the same."
    ];
    controls.forEach((button,i) => button.setAttribute("aria-pressed",String(i===step)));
    demo.querySelector("#sample-a").textContent = inr(orders.get("A").amount);
    demo.querySelector("#sample-b").textContent = inr(orders.get("B").amount);
    demo.querySelector("#unique-count").textContent = orders.size;
    demo.querySelector("#sample-total").textContent = inr(total);
    demo.querySelector("#sample-explanation").textContent = explanations[step];
  }
  controls.forEach((button,i) => button.addEventListener("click",()=>show(i)));
  show(0);
  demo.hidden = false;
})();
