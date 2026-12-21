// Keep the cards in document order so deep links, tabbing and touch scrolling work natively.
for (const slider of document.querySelectorAll(".report-slider")) {
  const track = slider.firstElementChild;
  const cards = [...track.children];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const off = () => reduced.matches || document.documentElement.classList.contains("motion-off");
  const tools = document.createElement("div");
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
  tools.className = "slide-tools";
  tools.innerHTML = '<div class="slide-info"><span class="slide-label">Power BI reports</span> <span class="slide-readout"><strong></strong> / 06</span></div><div class="slide-buttons"></div>';
  tools.querySelector(".slide-readout").lastChild.textContent = " / " + String(cards.length).padStart(2,"0");
  const counter = tools.querySelector("strong");
  function button(label, cls, path) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = cls;
    el.setAttribute("aria-controls",track.id);
    el.setAttribute("aria-label",label);
    el.title = label;
    el.innerHTML = icon(path);
    tools.lastElementChild.append(el);
    return el;
  }
  const play = button("Pause slideshow","slide-play","M8 5v14M16 5v14");
  const prev = button("Previous report","slide-prev","M20 12H4m7-7-7 7 7 7");
  const next = button("Next report","slide-next","M4 12h16m-7-7 7 7-7 7");
  const progress = document.createElement("div");
  progress.className = "slide-progress";
  progress.append(document.createElement("i"));
  progress.setAttribute("aria-hidden","true");
  slider.prepend(tools);
  slider.append(progress);
  slider.style.setProperty("--total",cards.length);
  track.classList.add("slide-track");
  slider.classList.add("ready");

  let timer, visible = false, hover = false, paused = false, drag, blockedClick = false;
  let step = 1, limit = 0, count = 1, requested = null;
  const current = () => Math.min(limit,Math.max(0,Math.round(track.scrollLeft / step)));
  function update() {
    const i = current();
    const fmt = n => String(n).padStart(2,"0");
    const value = count === 1 ? fmt(i+1) : fmt(i+1)+"–"+fmt(i+count);
    if (counter.textContent !== value) counter.textContent = value;
    progress.style.setProperty("--progress",100 * track.scrollLeft / step / count + "%");
  }
  function schedule() {
    clearTimeout(timer);
    if (!visible || !limit || hover || drag || paused || off() || document.hidden ||
        track.matches(":focus-within") || slider.querySelector("details[open]") ||
        document.querySelector("dialog[open]")) return;
    timer = setTimeout(() => {
      if (!document.querySelector("dialog[open]")) shift(1);
    }, 5200);
  }
  function goto(i, instant=false) {
    requested = Math.max(0,Math.min(limit,i));
    track.scrollTo({left:requested*step,behavior:instant||off()?"instant":"smooth"});
    schedule();
  }
  function shift(delta) {
    const i = requested ?? current();
    goto((i+delta+limit+1)%(limit+1));
  }
  function layout() {
    if (!track.clientWidth) return;
    const old = current();
    count = Number(getComputedStyle(slider).getPropertyValue("--per-view"));
    limit = cards.length - count;
    step = (track.scrollWidth-track.clientWidth) / Math.max(1,limit);
    if (step < 1) step = 1;
    goto(old,true);
    update();
  }
  function linkedCard() {
    const index = cards.findIndex(c=>c.id && "#"+c.id === location.hash);
    if (index<0) return;
    if (slider.hidden) slider.parentElement.querySelector('button[data-kind="live"]').click();
    layout();
    goto(index,true);
    paused = true;
    sync();
  }
  function sync() {
    play.hidden = off();
    const label = paused ? "Play slideshow" : "Pause slideshow";
    play.title = label;
    play.setAttribute("aria-label",label);
    play.innerHTML = icon(paused ? "M6 4l13 8-13 8z" : "M8 5v14M16 5v14");
    schedule();
  }
  play.onclick = () => { paused = !paused; sync(); };
  next.onclick = () => shift(1);
  prev.onclick = () => shift(-1);
  slider.addEventListener("keydown",e=>{
    if (e.target.closest("video") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!["ArrowRight","ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    if (track.contains(e.target)) {
      const n = cards.findIndex(c=>c.contains(e.target));
      const i = (n+dir+cards.length)%cards.length;
      cards[i].querySelector("a")?.focus({preventScroll:true});
      if (cards[i].matches("a")) cards[i].focus({preventScroll:true});
      goto(i);
    } else shift(dir);
  });
  slider.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){hover=true;schedule();}});
  slider.addEventListener("pointerleave",()=>{hover=false;schedule();});
  slider.addEventListener("focusin",schedule);
  slider.addEventListener("focusout",()=>queueMicrotask(schedule));
  slider.addEventListener("toggle",schedule,true);
  document.addEventListener("close",schedule,true);
  document.addEventListener("visibilitychange",schedule);
  addEventListener("motionchange",sync);
  reduced.addEventListener("change",sync);
  addEventListener("hashchange",linkedCard);
  track.addEventListener("scroll",()=>{update();schedule();},{passive:true});
  track.addEventListener("scrollend",()=>{
    requested=null;
    cards.forEach((card,i)=>{
      if (i<current() || i>=current()+count) {
        const tour = card.querySelector("details[open]");
        if (tour) tour.open=false;
      }
    });
    schedule();
  });
  // The browser handles touch swipes. Only capture the mouse after a deliberate drag.
  track.addEventListener("dragstart",e=>e.preventDefault());
  track.addEventListener("pointerdown",e=>{
    blockedClick=false;
    if (e.pointerType==="touch") {clearTimeout(timer);return;}
    if (e.pointerType!=="mouse" || e.button || e.target.closest("button,video,summary,.power-caption")) return;
    drag={x:e.clientX,start:track.scrollLeft,id:e.pointerId};
    schedule();
  });
  track.addEventListener("pointermove",e=>{
    if (!drag || e.pointerId!==drag.id || !e.buttons) return;
    const delta=drag.x-e.clientX;
    if (!blockedClick && Math.abs(delta)<7) return;
    if (!blockedClick) {
      blockedClick=true;
      track.setPointerCapture(e.pointerId);
      track.classList.add("dragging");
    }
    track.scrollLeft=drag.start+delta;
  });
  function release(e) {
    if (e.pointerType==="touch") schedule();
    if (!drag || drag.id!==e.pointerId) return;
    const {start}=drag;
    drag=null;
    if (blockedClick) {
      const d=track.scrollLeft-start;
      track.classList.remove("dragging");
      goto(Math.round(start/step)+(Math.abs(d)>30 ? Math.sign(d)*Math.max(1,Math.round(Math.abs(d)/step)):0));
    }
    schedule();
  }
  track.addEventListener("pointerup",release);
  track.addEventListener("pointercancel",release);
  track.addEventListener("pointerleave",e=>{if(!blockedClick)release(e);});
  track.addEventListener("click",e=>{
    if (blockedClick && e.detail) {e.preventDefault();e.stopPropagation();blockedClick=false;}
  },true);
  new ResizeObserver(layout).observe(track);
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.35;
    schedule();
  },{threshold:[0,.35]}).observe(slider);
  layout();
  linkedCard();
  sync();
}
