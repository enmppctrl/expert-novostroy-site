(() => {
  const dialog = document.getElementById('solutionQuiz');
  const form = document.getElementById('solutionQuizForm');
  if (!dialog || !form) return;
  const steps = [...dialog.querySelectorAll('[data-quiz-step]')];
  const choices = [...form.querySelectorAll('[name="scenario"]')];
  const fields = [...form.querySelectorAll('[data-quiz-branch]')];
  const parts = [...dialog.querySelectorAll('.quiz-ring-part')];
  const ring = dialog.querySelector('.quiz-ring');
  const back = dialog.querySelector('#quizBack');
  const next = dialog.querySelector('#quizNext');
  const submit = dialog.querySelector('#quizSubmit');
  const error = dialog.querySelector('#quizChoiceError');
  const status = dialog.querySelector('#quizSendStatus');
  let step = 1;
  const selected = () => choices.find(choice => choice.checked);
  function show(number) {
    step = number;
    steps.forEach((section, index) => {
      section.hidden = index !== number - 1;
      section.classList.toggle('is-active', index === number - 1);
    });
    parts.forEach((part, index) => part.classList.toggle('is-filled', index < number));
    ring.setAttribute('aria-valuenow', String(number));
    const choice = selected();
    fields.forEach(field => {
      const active = !!choice && field.dataset.quizBranch.split(' ').includes(choice.value);
      field.hidden = !active;
      field.querySelectorAll('input,select').forEach(input => { input.disabled = !active; });
    });
    if (number === 3 && choice) {
      dialog.querySelector('#quizSelectedScenario').textContent = choice.closest('.quiz-option').querySelector('.quiz-option-copy').textContent;
    }
    back.hidden = number === 1;
    next.hidden = number === 3;
    submit.hidden = number !== 3;
    if (dialog.open) steps[number - 1].querySelector('h3').focus({ preventScroll: true });
    dialog.querySelector('.solution-quiz-panel').scrollTop = 0;
  }
  function reset() {
    form.reset();
    status.textContent = '';
    error.hidden = true;
    choices.forEach(choice => choice.closest('.quiz-option').classList.remove('is-selected'));
    show(1);
  }
  choices.forEach(choice => choice.addEventListener('change', () => {
    choices.forEach(item => item.closest('.quiz-option').classList.toggle('is-selected', item.checked));
    error.hidden = true;
  }));
  document.querySelectorAll('[data-open-solution-quiz]').forEach(opener => opener.addEventListener('click', event => {
    event.preventDefault();
    reset();
    dialog.showModal();
    const preset = choices.find(choice => choice.value === opener.dataset.quizScenario);
    if (preset) {
      preset.checked = true;
      preset.dispatchEvent(new Event('change', { bubbles: true }));
      show(2);
    } else {
      choices[0].focus({ preventScroll: true });
    }
  }));
  dialog.querySelector('[data-quiz-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', reset);
  function advance() {
    if (step === 1 && !selected()) { error.hidden = false; choices[0].focus(); return; }
    if (step === 2) {
      const invalid = [...steps[1].querySelectorAll('input,select')].find(input => !input.disabled && !input.checkValidity());
      if (invalid) { invalid.reportValidity(); return; }
    }
    show(Math.min(3, step + 1));
  }
  next.addEventListener('click', advance);
  back.addEventListener('click', () => show(Math.max(1, step - 1)));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (step < 3) { advance(); return; }
    if (!form.reportValidity() || submit.disabled) return;
    submit.disabled = true;
    status.textContent = '';
    try {
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Сервис отправки сейчас недоступен.');
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Не удалось отправить заявку.');
      status.textContent = 'Заявка отправлена. Спасибо за обращение!';
    } catch (error) {
      status.textContent = error.message || 'Не удалось отправить заявку.';
    } finally { submit.disabled = false; }
  });
  reset();
})();
