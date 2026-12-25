'use strict';

(function () {
  function calculateHourly({ costs, pay, hours, margin }) {
    const values = [costs, pay, hours, margin].map(Number);
    if (values.some((value) => !Number.isFinite(value))) throw new Error('Preencha todos os campos com números válidos.');
    const [monthlyCosts, desiredPay, billableHours, targetMargin] = values;
    if (monthlyCosts < 0 || desiredPay < 0) throw new Error('Custos e remuneração não podem ser negativos.');
    if (monthlyCosts + desiredPay <= 0) throw new Error('Informe custos ou remuneração desejada maior que zero.');
    if (billableHours <= 0 || billableHours > 744) throw new Error('Informe entre 0,1 e 744 horas faturáveis por mês.');
    if (targetMargin < 0 || targetMargin >= 100) throw new Error('A margem deve ser igual ou maior que 0% e menor que 100%.');
    if (monthlyCosts > 1e9 || desiredPay > 1e9) throw new Error('Cada valor mensal deve ser de no máximo 1 bilhão.');
    return (monthlyCosts + desiredPay) / billableHours / (1 - targetMargin / 100);
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { calculateHourly };
  if (typeof document === 'undefined') return;

  const money = (amount, currency) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  const safeNumber = (input) => input.value.trim() === '' ? NaN : Number(input.value);
  const saveText = (name, text) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const copyText = async (text, status) => {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Resumo copiado para a área de transferência.';
    } catch {
      status.textContent = 'Não foi possível copiar automaticamente. Selecione o resumo editável e copie manualmente.';
    }
  };

  const hourly = document.querySelector('[data-business-tool="hourly"]');
  if (hourly) {
    const get = (id) => hourly.querySelector(`#${id}`);
    const inputs = ['hourly-costs', 'hourly-pay', 'hourly-hours', 'hourly-margin'].map(get);
    const result = get('hourly-result');
    const update = () => {
      try {
        const value = calculateHourly({ costs: safeNumber(inputs[0]), pay: safeNumber(inputs[1]), hours: safeNumber(inputs[2]), margin: safeNumber(inputs[3]) });
        result.textContent = `Preço sugerido: ${money(value, get('hourly-currency').value)} por hora.`;
      } catch (error) { result.textContent = error.message; }
    };
    [...inputs, get('hourly-currency')].forEach((input) => input.addEventListener('input', update));
    update();
  }

  const briefing = document.querySelector('[data-business-tool="briefing"]');
  if (briefing) {
    const fields = [
      ['Tipo de projeto', 'briefing-kind'], ['Empresa ou projeto', 'briefing-name'],
      ['Objetivo principal', 'briefing-objective'], ['Público atendido', 'briefing-audience'],
      ['Conteúdo, dados ou materiais', 'briefing-content'], ['Páginas, funções ou processos', 'briefing-features'],
      ['Integrações, referências e restrições', 'briefing-integrations'], ['Prazo ou observações', 'briefing-timing']
    ];
    const get = (id) => briefing.querySelector(`#${id}`);
    const summary = get('briefing-summary');
    const status = get('briefing-status');
    const makeSummary = () => fields.map(([label, id]) => `${label}: ${get(id).value.trim() || 'A definir'}`).join('\n\n');
    fields.forEach(([, id]) => get(id).addEventListener('input', () => { if (!summary.dataset.edited) summary.value = makeSummary(); }));
    summary.value = makeSummary();
    summary.addEventListener('input', () => { summary.dataset.edited = 'true'; });
    get('briefing-copy').addEventListener('click', () => copyText(summary.value, status));
    get('briefing-download').addEventListener('click', () => { saveText('briefing-nexulvi.txt', summary.value); status.textContent = 'Resumo baixado no seu dispositivo.'; });
  }

  const estimate = document.querySelector('[data-business-tool="estimate"]');
  if (estimate) {
    const get = (id) => estimate.querySelector(`#${id}`);
    const rows = () => [...estimate.querySelectorAll('.estimate-row')];
    const total = get('estimate-total');
    const status = document.createElement('p');
    status.className = 'tool-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    get('estimate-download').insertAdjacentElement('afterend', status);
    const lineValues = () => rows().map((row) => ({
      description: row.querySelector('.estimate-description').value.trim() || 'Item sem descrição',
      quantity: safeNumber(row.querySelector('.estimate-quantity')),
      unit: safeNumber(row.querySelector('.estimate-unit'))
    }));
    const makeSummary = () => {
      const values = lineValues();
      if (values.some((line) => !Number.isFinite(line.quantity) || line.quantity <= 0 || !Number.isFinite(line.unit) || line.unit < 0 || line.quantity > 100000 || line.unit > 1e9)) throw new Error('Revise quantidades e valores unitários: quantidade deve ser maior que zero e valores não podem ser negativos.');
      const currency = get('estimate-currency').value;
      const sum = values.reduce((acc, line) => acc + line.quantity * line.unit, 0);
      return { text: [...values.map((line) => `${line.description}: ${line.quantity} × ${money(line.unit, currency)} = ${money(line.quantity * line.unit, currency)}`), `Subtotal estimado: ${money(sum, currency)}`, 'Estimativa comercial inicial, sem caráter vinculante. Tributos, licenças, hospedagem e custos de terceiros não estão inferidos.'].join('\n'), sum, currency };
    };
    const update = () => {
      try { const estimateValue = makeSummary(); total.textContent = `Subtotal estimado: ${money(estimateValue.sum, estimateValue.currency)}`; return estimateValue.text; }
      catch (error) { total.textContent = error.message; return null; }
    };
    estimate.addEventListener('input', update);
    get('estimate-add').addEventListener('click', () => {
      const row = document.createElement('div'); row.className = 'estimate-row';
      row.innerHTML = '<label>Item<input class="estimate-description" maxlength="120" value="Novo item"></label><label>Quantidade<input class="estimate-quantity" type="number" min="0.01" max="100000" step="0.01" value="1"></label><label>Valor unitário<input class="estimate-unit" type="number" min="0" max="1000000000" step="0.01" value="0"></label>';
      get('estimate-items').append(row); row.querySelector('.estimate-description').focus(); update();
    });
    get('estimate-copy').addEventListener('click', () => { const text = update(); if (text) copyText(text, status); });
    get('estimate-download').addEventListener('click', () => { const text = update(); if (text) { saveText('estimativa-nexulvi.txt', text); status.textContent = 'Resumo baixado no seu dispositivo.'; } });
    update();
  }
})();
