(() => {
  const q = selector => document.querySelector(selector);
  function compare(build) {
    q('#load').setAttribute('aria-pressed', String(!build));
    q('#build').setAttribute('aria-pressed', String(build));
    q('#firm').textContent = build ? 'Adglobal360 · Dashboard development' : 'Gleuhr Wellness · Executive dashboard';
    q('#outcome').firstChild.nodeValue = build ? '40% ' : '>83% ';
    q('#outcome span').textContent = build ? 'less build time' : 'less waiting';
    q('#before').textContent = build ? '10 days' : '180 sec';
    q('#after').textContent = build ? '6 days' : '<30 sec';
    q('#actual').style.width = build ? '60%' : '16.6667%';
    q('#evidence').textContent = build ? 'A shared theme and reusable DAX saved four days per build.' : 'The second bar shows the 30-second upper bound.';
    q('#proof-link').href = build ? '/semantic-modeling' : '/bi-performance';
    q('#proof-link').textContent = build ? 'How I reused measures →' : 'How I tuned the dashboard →';
  }
  q('#load').onclick = () => compare(false);
  q('#build').onclick = () => compare(true);
})();
