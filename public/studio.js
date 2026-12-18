(() => {
  const q = (s) => document.querySelector(s);
  const top = q(".totop");
  function scroll() {
    top.hidden = scrollY < innerHeight;
  }
  scroll();
  addEventListener("scroll", scroll, { passive: true });
const notes=[
 [
 ["I compared views and interactions for the same six accounts from 1–7 and 8–14 December.","Review the mix of posts and compare interactions per 1,000 views before recommending a format."],
 ["The reporting feed showed gross new follows. A reliable split of follows and unfollows was missing.","Keep the gross count separate and leave Instagram net growth unreported."],
 ["Some accounts gained views without a matching increase in followers.","Check which reels bring viewers back and test a follow prompt on the strongest formats."]
 ],[
 ["Impressions include paid and organic distribution.","Check campaign objectives and cost per result before crediting a post for extra visibility."],
 ["Net follows can hide how many people left.","Compare follows with unfollows and look at the same dates for changes in reactions."],
 ["A format can work on Instagram and still need a different edit for Facebook.","Adapt a strong reel for Facebook and review watch time and shares in the next audit."]
 ]]
function draw(){
 const [signal,next]=notes[q('#platform').selectedIndex][q('#brand').selectedIndex]
 q('#trends').replaceChildren()
 for(const [label,value] of [['What I checked',signal],['My recommendation',next]]){
 const k=document.createElement('small'),p=document.createElement('p');k.textContent=label;p.textContent=value;q('#trends').append(k,p)
 }
}
q('#platform').onchange=q('#brand').onchange=draw;draw()
q('#weekly').onsubmit=e=>{
 e.preventDefault()
 const [a,b]=Array.from(e.target.querySelectorAll('input'),i=>i.valueAsNumber)
 q('#weekly output').textContent=a?((b-a)*100/a).toFixed(1)+'% change':b?'New activity · no baseline':'No change'
}
function compare(build){
 q('#load').setAttribute('aria-pressed',!build);q('#build').setAttribute('aria-pressed',build)
 q('#firm').textContent=build?'AGL · Dashboard development':'Gleuhr Wellness · Executive dashboard'
 q('#outcome').textContent=build?'Four days saved per build.':'Under 30 seconds to open.'
 q('#method').textContent=build?'I kept reusable DAX measures in Git and standardised the Power BI theme. A new dashboard took six days to build instead of ten.':'I rebuilt the semantic model, rewrote DAX measures and moved workloads to Direct Lake in Microsoft Fabric. More than 80 people used the dashboard.'
 q('#evidence').textContent=build?'Build time · 40% reduction':'Load time · The second bar marks the 30-second upper bound.'
 q('#timing').innerHTML=['Before','After'].map((l,i)=>'<div class="rowdata">'+l+'<strong>'+(build?['10 days','6 days']:['3 minutes','< 30 seconds'])[i]+'</strong></div><div class="lab-track"><div class="lab-fill" style="width:'+(i?(build?60:100/6):100)+'%"></div></div>').join('')
}
q('#load').onclick=()=>compare(false);q('#build').onclick=()=>compare(true);compare(false)
})()
