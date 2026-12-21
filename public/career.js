// Six focusable controls follow an inclined orbit. Depth never changes tab order.
(() => {
  const picker = document.querySelector(".tool-picker");
  const controls = [...picker.querySelectorAll("button")];
  const rays = picker.querySelectorAll("line");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let angle = -Math.PI/2, visible = false, hovering = false, selected = 0;
  let last = 0, frame = 0, gesture, swiped = false;
  const step = 2*Math.PI/controls.length;
  function draw() {
    controls.forEach((button,i)=>{
      const a = angle + step*i, z = Math.sin(a);
      const x = 250+190*Math.cos(a), y = 200+147*z;
      button.style.left = x/5+"%";
      button.style.top = y/4+"%";
      button.style.zIndex = 20+Math.round(z*10);
      button.style.setProperty("--scale",String(.965+z*.075));
      rays[i].setAttribute("x2",x);
      rays[i].setAttribute("y2",y);
    });
  }
  function select(i) {
    selected=(i+controls.length)%controls.length;
    controls.forEach((button,n)=>{
      const on = n === selected;
      button.setAttribute("aria-pressed",String(on));
      rays[n].setAttribute("stroke",on?"#ff984f":"#ff934833");
      document.getElementById(button.getAttribute("aria-controls")).hidden = !on;
    });
  }
  function spin(now) {
    frame=0;
    if (!last || now-last>=32) {
      if(last) angle += Math.min(now-last,80)*.000235;
      draw();
      last=now;
    }
    frame=requestAnimationFrame(spin);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame=last=0;
    if (visible && !document.hidden && !hovering && !gesture && !reduced.matches &&
        !document.documentElement.classList.contains("motion-off") && !picker.querySelector(":focus-visible"))
      frame=requestAnimationFrame(spin);
  }
  controls.forEach((b,i)=>b.addEventListener("click",e=>{ if (!swiped || !e.detail) select(i); }));
  picker.addEventListener("keydown",e=>{
    if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    select(controls.indexOf(e.target)+(["ArrowLeft","ArrowUp"].includes(e.key)?-1:1));
    controls[selected].focus({preventScroll:true});
  });
  picker.addEventListener("pointerenter",e=>{hovering=e.pointerType==="mouse";schedule();});
  picker.addEventListener("pointerleave",()=>{hovering=false;schedule();});
  picker.addEventListener("pointerdown",e=>{
    swiped=false;
    if (!e.isPrimary || e.button!==0) return;
    gesture={x:e.clientX,y:e.clientY,angle,id:e.pointerId};
    schedule();
  });
  picker.addEventListener("pointermove",e=>{
    if(gesture?.id!==e.pointerId) return;
    const dx=e.clientX-gesture.x;
    if (!swiped && (Math.abs(dx)<10 || Math.abs(dx)<Math.abs(e.clientY-gesture.y))) return;
    swiped=true;
    picker.setPointerCapture(e.pointerId);
    if (!reduced.matches && !document.documentElement.classList.contains("motion-off")) {
      angle=gesture.angle+dx*step/110;
      draw();
    }
  });
  function release(e){
    if (gesture?.id!==e.pointerId) return;
    if (swiped && e.type==="pointerup") select(selected+(e.clientX<gesture.x?1:-1));
    gesture=null;
    schedule();
  }
  for (const type of ["pointerup","pointercancel"]) window.addEventListener(type,release);
  picker.addEventListener("dragstart",e=>e.preventDefault());
  picker.addEventListener("focusin",schedule);
  picker.addEventListener("focusout",()=>queueMicrotask(schedule));
  document.addEventListener("visibilitychange",schedule);
  window.addEventListener("motionchange",schedule);
  reduced.addEventListener("change",schedule);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(picker);
  function fromLink() {
    const index=controls.findIndex(b=>"#"+b.getAttribute("aria-controls")===location.hash);
    if(index>=0)select(index);
  }
  select(0);
  draw();
  picker.hidden=false;
  fromLink();
  window.addEventListener("hashchange",fromLink);
})();
