// Assemble public contact routes separately to deter simple HTML scrapers.
const mailbox = ['contact', 'analystvarun.com'].join('@');
const number = ['91','94737','33774'].join('');
document.querySelectorAll('[data-mail]').forEach(link => {
  link.href = 'mailto:' + mailbox + (link.closest('#contact') ? '' : '?subject=BI%20role%20enquiry');
});
document.querySelector('[data-whatsapp]').href = 'https://wa.me/' + number;
