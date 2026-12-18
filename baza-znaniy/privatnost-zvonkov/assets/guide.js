const copyButton = document.getElementById('copy-request');
const copyStatus = document.getElementById('copy-status');
copyButton?.addEventListener('click', async () => {
  const text = document.getElementById('request-template').textContent.trim();
  try {
    await navigator.clipboard.writeText(text);
    copyStatus.textContent = 'Текст скопирован';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(document.getElementById('request-template'));
    selection.removeAllRanges();
    selection.addRange(range);
    copyStatus.textContent = 'Текст выделен, скопируйте его вручную';
  }
});

const form = document.getElementById('privacyLeadForm');
form?.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const body = [
    'Имя: ' + (data.get('name') || ''),
    'Телефон: ' + (data.get('phone') || ''),
    'Сведения о звонке: ' + (data.get('comment') || '')
  ].join('\n');
  document.getElementById('privacyFormStatus').textContent = 'Откроется почтовая программа с текстом обращения.';
  window.location.href = 'mailto:info@expert-novostroy.ru?subject=' + encodeURIComponent('Обращение в клиентский сервис') + '&body=' + encodeURIComponent(body);
});
