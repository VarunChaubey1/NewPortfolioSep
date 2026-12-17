(() => {
  const form = document.getElementById("drivers");
  const { covers, spend, volume, price, result } = form.elements;
  const percent = new Intl.NumberFormat("en", {
    style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 2
  });
  function update() {
    const traffic = covers.valueAsNumber / 100;
    const average = spend.valueAsNumber / 100;
    volume.value = percent.format(traffic);
    price.value = percent.format(average);
    result.value = percent.format((1 + traffic) * (1 + average) - 1);
    covers.setAttribute("aria-valuetext", volume.value);
    spend.setAttribute("aria-valuetext", price.value);
  }
  form.addEventListener("input", update);
  form.addEventListener("reset", () => requestAnimationFrame(update));
  update();
})();
