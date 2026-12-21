(() => {
  const picker = document.querySelector(".tool-picker");
  const controls = [...picker.querySelectorAll("button")];
  function select(button) {
    controls.forEach(choice=>{
      const on = button === choice;
      choice.setAttribute("aria-pressed",String(on));
      document.getElementById(choice.getAttribute("aria-controls")).hidden = !on;
    });
  }
  for (const button of controls) button.addEventListener("click",()=>select(button));
  function fromLink() {
    const button=controls.find(b=>"#"+b.getAttribute("aria-controls")===location.hash);
    if (button) select(button);
  }
  select(controls[0]);
  picker.hidden=false;
  fromLink();
  window.addEventListener("hashchange",fromLink);
})();
