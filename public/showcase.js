(() => {
  const $=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const still=()=>reduced.matches||document.documentElement.classList.contains("motion-off");
  const counts=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target, original=el.textContent;
      counts.unobserve(el);
      if(still()) continue;
      const start=performance.now();
      function animate(now){
        const p=Math.min(1,(now-start)/800);
        if (still()||p>=1) {el.textContent=original;return;}
        el.textContent=original.replace(/\d+/g,num=>String(Math.round(+num*(1-(1-p)**3))));
        requestAnimationFrame(animate);
      }
      requestAnimationFrame(animate);
    }
  },{threshold:.75});
  all("#work .impact > b").forEach(el=>counts.observe(el));

  const flow=all(".client-flow button");
  const copy=[$("#flow-note").textContent,
    "The tool checks each link for available views, likes, comments and shares. In one run it processed 100,000 links in six hours.",
    "Results appear in Power BI as they arrive. The team can compare videos while the remaining links are still processing."];
  flow.forEach((btn,i)=>btn.onclick=()=>{
    flow.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
    $("#flow-note").textContent=copy[i];
  });

  const scopes=all(".scope-switch button"), plans=all("#services .plan");
  const scope=$("#scope");
  function choose(i) {
    scopes.forEach((button,n)=>{
      button.setAttribute("aria-pressed",String(n===i));
      plans[n].hidden=n!==i;
      if(n===i) plans[n].classList.add("show");
    });
    if (scope.selectedIndex!==i) {
      scope.selectedIndex=i;
      scope.dispatchEvent(new Event("input",{bubbles:true}));
    }
  }
  scopes.forEach((button,i)=>button.onclick=()=>choose(i));
  scope.addEventListener("change",()=>choose(scope.selectedIndex));
  $(".scope-switch").hidden=false;
  function linkedPlan(){
    if(location.hash==="#full-bi-solution")choose(2);
  }
  choose(scope.selectedIndex);
  linkedPlan();
  addEventListener("hashchange",linkedPlan);

  // On unbuilt source pages the links lead to the same reports in the gallery.
  const dialog=$("#dash-view");
  if (!dialog.showModal || typeof PUBLIC_REPORTS==="undefined") return;
  const links=PUBLIC_REPORTS;
  const details={
    "report-education":["Where do applicants drop out?","Compare offices and channels. Of 3,200 enquiries, 261 led to enrolments.","/education-recruitment"],
    "report-atm":["Which ATMs need attention?","Compare uptime, transaction volume and costs. Average uptime in this snapshot was 94.8%.","/atm-analytics"],
    "report-spotify":["When did popularity peak?","Switch between monthly and quarterly trends for 789 songs. January had the highest monthly average at 92.5."],
    "report-barbeque":["Which regions turn sales into profit?","Open EBITDA Analysis and compare revenue and expenses. The overall EBITDA margin was 30%."],
    "report-ola":["Which rides converted into bookings?","Select Vehicle Type and compare booking value with successful rides. For Prime Sedan, 5.07M of 8.06M was successful."],
    "report-zomato":["How common is online delivery?","Filter by city and cuisine. In the India view, 28% of 8,652 restaurants offered online delivery.","/restaurant-analytics"]
  };
  const cards=all("#featured-reports a");
  const [prev,next,close]=all(".dash-buttons button");
  let current=0;
  function display(index){
    current=(index+cards.length)%cards.length;
    const card=cards[current], id=card.dataset.reportId, url=links[id];
    const [question,fact,related]=details[id];
    const title=card.textContent.replace("→","").trim();
    $("#dash-title").textContent=title;
    $("#dash-count").textContent="POWER BI   /   0"+(current+1)+" OF 0"+cards.length;
    $("#dash-question").textContent=question;
    $("#dash-fact").textContent=fact;
    $("#dash-case").href=related||"/projects#"+id;
    $("#dash-case").textContent=related?"Related case study →":"Report walkthrough →";
    $("#dash-full").href=url;
    const frame=document.createElement("iframe");
    frame.title=title+" · Power BI";
    frame.referrerPolicy="no-referrer";
    frame.allowFullscreen=true;
    frame.src=url;
    const stage=$("#dash-stage");
    stage.style.backgroundImage='url("'+card.querySelector("img").src+'")';
    const status=document.createElement("span");
    status.className="report-loading";
    status.setAttribute("role","status");
    status.textContent="Loading Power BI…";
    frame.onload=()=>status.remove();
    stage.replaceChildren(status,frame);
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    document.dispatchEvent(new CustomEvent("av:dashboard",{detail:id}));
  }
  cards.forEach((card,i)=>{
    if(!links[card.hash.slice(1)]||!details[card.hash.slice(1)])return;
    const mobile=matchMedia("(max-width:800px), (max-height:500px)");
    const id=card.hash.slice(1);
    card.dataset.reportId=id;
    const local=card.href;
    const updateLink=()=>{
      card.href=mobile.matches?links[id]:local;
      if(mobile.matches){
        card.target="_blank";
        card.rel="noopener noreferrer";
        card.removeAttribute("aria-haspopup");
        card.setAttribute("aria-label",card.textContent.trim()+" Open Power BI in a new tab");
      }else{
        card.removeAttribute("target");
        card.removeAttribute("aria-label");
        card.setAttribute("aria-haspopup","dialog");
      }
    };
    updateLink();
    mobile.addEventListener("change",updateLink);
    card.addEventListener("click",e=>{
      if(mobile.matches||e.defaultPrevented||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
      e.preventDefault();
      display(i);
    });
  });
  prev.onclick=()=>display(current-1);
  next.onclick=()=>display(current+1);
  close.onclick=()=>dialog.close();
  dialog.addEventListener("keydown",e=>{
    if(e.key==="ArrowLeft") prev.click();
    if(e.key==="ArrowRight") next.click();
  });
  dialog.addEventListener("close",()=>{
    $("#dash-stage").replaceChildren();
    $("#dash-stage").style.backgroundImage="";
  });
})();
