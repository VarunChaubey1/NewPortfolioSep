(() => {
  const q = s => document.querySelector(s);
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
})();
