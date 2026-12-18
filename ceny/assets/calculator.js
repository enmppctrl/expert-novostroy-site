(() => {
  const rates = {
    standard: { label: 'Приёмка квартиры', rate: 130, min: 6900 },
    renovation: { label: 'Приёмка по реновации', rate: 180, min: 9800 },
    repeat: { label: 'Повторная приёмка', rate: 100, min: 5500 }
  };
  const plans = {
    none: null,
    bare: { label: 'Обмерный план AutoCAD · без отделки', rate: 150, min: 8900 },
    finished: { label: 'Обмерный план AutoCAD · с отделкой / WhiteBox', rate: 180, min: 9900 }
  };
  const money = value => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(value) + ' ₽';
  const areaPrice = (area, rate, min) => Math.max(Math.round(area * rate * 100) / 100, min);
  const thermalPrice = area => {
    if (!Number.isFinite(area) || area <= 0) return null;
    const tiers = [[30, 1500], [46, 2000], [67, 2500], [85, 3000], [99, 3500], [119, 4000]];
    const tier = tiers.find(([limit]) => area <= limit);
    return tier ? tier[1] : 4000 + Math.ceil((area - 119) / 20) * 500;
  };

  function calculate({ area, type = 'standard', remote = false, moisture = false, screed = false, thermal = false, bank = false, storage = false, plan = 'none' }) {
    if (!Number.isFinite(area) || area <= 0 || !rates[type] || !(plan in plans)) return null;
    const rate = rates[type];
    const base = areaPrice(area, rate.rate, rate.min);
    const items = [{ label: rate.label, detail: area * rate.rate < rate.min ? 'Минимальная стоимость' : rate.rate + ' ₽/м²', price: base }];
    if (type !== 'renovation') {
      items.push({ label: 'Фотофиксация', detail: 'Включено', price: 0 });
      items.push({ label: 'Информационный обмер площади', detail: 'Включено', price: 0 });
    }
    if (thermal) items.push({ label: 'Тепловизионный осмотр', detail: 'По площади квартиры', price: thermalPrice(area) });
    if (moisture) items.push({ label: 'Проверка влагомером', price: 1000 });
    if (screed) items.push({ label: 'Проверка прочности стяжки', price: 2000 });
    if (bank) items.push({ label: 'Оценка для банка', price: 4900 });
    if (plans[plan]) {
      const p = plans[plan];
      items.push({ label: p.label, detail: area * p.rate < p.min ? 'Минимальная стоимость' : p.rate + ' ₽/м²', price: areaPrice(area, p.rate, p.min) });
    }
    if (storage) items.push({ label: 'Приёмка кладовой или машиноместа', price: 3000 });
    if (remote && type === 'standard') items.push({ label: 'Дистанционный формат', price: 20000 });
    return { items, total: Math.round(items.reduce((sum, item) => sum + item.price, 0) * 100) / 100 };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { calculate, thermalPrice };
  if (typeof document === 'undefined') return;
  const root = document.querySelector('.en-calculator');
  if (!root) return;
  const area = root.querySelector('#calc-area');
  const slider = root.querySelector('#calc-slider');
  const summary = root.querySelector('#calc-summary');
  const total = root.querySelector('#calc-total');
  const action = root.querySelector('#calc-request');
  const remote = root.querySelector('#calc-remote');
  const thermal = root.querySelector('#calc-thermal');
  const photo = root.querySelector('#calc-photo');
  const measurement = root.querySelector('#calc-measurement');
  const planButtons = [...root.querySelectorAll('[data-calc-plan]')];
  let previousType = null;
  let selectedPlan = 'none';
  let latest = null;
  const checked = id => root.querySelector('#' + id).checked;
  const readArea = () => {
    const value = area.value.trim().replace(',', '.');
    return /^\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;
  };
  function update() {
    const type = root.querySelector('input[name="calc-type"]:checked').value;
    remote.disabled = type !== 'standard';
    if (remote.disabled) remote.checked = false;
    if (type !== previousType) {
      photo.checked = measurement.checked = type !== 'renovation';
      photo.disabled = measurement.disabled = true;
      previousType = type;
    }
    const value = readArea();
    const valid = Number.isFinite(value) && value > 0;
    root.querySelector('#calc-thermal-price').textContent = valid ? '+ ' + money(thermalPrice(value)) : 'По площади квартиры';
    area.setAttribute('aria-invalid', String(!valid));
    root.querySelector('#calc-error').hidden = valid;
    if (valid) slider.value = Math.min(200, Math.max(10, value));
    latest = calculate({ area: value, type,
      remote: remote.checked, moisture: checked('calc-moisture'),
      screed: checked('calc-screed'), thermal: thermal.checked,
      bank: checked('calc-bank'), storage: checked('calc-storage'), plan: selectedPlan });
    summary.replaceChildren();
    if (latest) latest.items.forEach(item => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = item.label;
      if (item.detail) {
        const detail = document.createElement('small');
        detail.textContent = item.detail;
        name.append(detail);
      }
      const price = document.createElement('strong');
      price.textContent = item.price === 0 ? 'Включено' : money(item.price);
      row.append(name, price);
      summary.append(row);
    });
    total.textContent = latest ? money(latest.total) : '—';
    action.setAttribute('aria-disabled', String(!latest));
    if (latest) latest.type = type;
  }
  slider.addEventListener('input', () => { area.value = slider.value; update(); });
  planButtons.forEach(button => button.addEventListener('click', () => {
    selectedPlan = selectedPlan === button.dataset.calcPlan ? 'none' : button.dataset.calcPlan;
    planButtons.forEach(option => option.setAttribute('aria-pressed', String(option.dataset.calcPlan === selectedPlan)));
    update();
  }));
  root.addEventListener('input', update);
  root.addEventListener('change', update);
  action.addEventListener('click', event => {
    if (!latest) { event.preventDefault(); area.focus(); return; }
    const leadArea = document.querySelector('#inputAreaApart');
    const need = document.querySelector('#inputWhatNeed');
    const details = document.querySelector('#calc-lead-details');
    if (leadArea) leadArea.value = String(readArea());
    if (need) {
      const label = rates[latest.type].label;
      if (![...need.options].some(option => option.value === label)) need.add(new Option(label, label));
      need.value = label;
    }
    if (details) details.value = 'Площадь: ' + area.value + ' м². ' +
      latest.items.map(item => item.label + ' — ' + (item.price === 0 ? 'Включено' : money(item.price))).join('; ') + '. Итого: ' + money(latest.total);
  });
  update();
})();
