(() => {
  const form = document.getElementById('homeLeadForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector('[role="status"]');
  const scenario = form.querySelector('[name="scenario"]');
  const areaField = form.querySelector('#lead-area-field');
  const area = form.querySelector('[name="area"]');
  function updateArea() {
    const show = scenario.value === 'invited';
    areaField.hidden = !show;
    area.disabled = !show;
  }
  scenario.addEventListener('change', updateArea);
  form.addEventListener('reset', () => setTimeout(updateArea, 0));
  updateArea();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity() || button.disabled) return;
    button.disabled = true;
    button.textContent = 'Отправляем…';
    status.textContent = '';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Сервис отправки сейчас недоступен. Напишите нам в мессенджере.');
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Не удалось отправить заявку.');
      form.reset();
      status.textContent = 'Заявка отправлена. Спасибо за обращение!';
    } catch (error) {
      status.textContent = error.message || 'Не удалось отправить заявку. Попробуйте позже.';
    } finally {
      button.disabled = false;
      button.textContent = 'Оставить заявку';
    }
  });
})();
