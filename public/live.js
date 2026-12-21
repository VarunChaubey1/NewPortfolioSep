(() => {
  const group=document.querySelector("#live-reporting .source-list");
  const buttons=[...group.querySelectorAll("button")];
  const screen=document.querySelector("#live-reporting .live-example");
  function show(active) {
    for(const button of buttons) {
      const selected=button===active;
      const panel=document.getElementById(button.getAttribute("aria-controls"));
      button.setAttribute("aria-pressed",String(selected));
      panel.hidden=!selected;
      if(selected) screen.dataset.source=panel.id;
    }
  }
  for(const b of buttons) b.addEventListener("click",()=>show(b));
  group.hidden=false;
  document.querySelector("#path-tickets a").addEventListener("click",()=>{
    document.querySelector("#jobs details").open=true;
  });
})();
