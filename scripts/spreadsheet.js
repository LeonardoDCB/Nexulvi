'use strict';
const XLSX = require('xlsx');

(() => {
  const root = document.querySelector('[data-spreadsheet-tool]');
  if (!root) return;
  const file = root.querySelector('#sheet-file');
  const status = root.querySelector('.tool-status');
  const output = root.querySelector('#sheet-output');
  let blob;
  root.querySelector('#sheet-run').addEventListener('click', async () => {
    blob = null; output.value = ''; status.textContent = '';
    try {
      const selected = file.files?.[0];
      if (!selected) throw new Error('Escolha um arquivo CSV ou XLSX.');
      if (selected.size > 10 * 1024 * 1024) throw new Error('O arquivo excede o limite de 10 MB.');
      const ext = selected.name.toLowerCase().split('.').pop();
      if (!['csv', 'xlsx'].includes(ext)) throw new Error('Formato não aceito. Use CSV ou XLSX.');
      const data = await selected.arrayBuffer();
      if (ext === 'csv' && data.byteLength > 0 && data.byteLength < 3) throw new Error('O CSV está vazio ou incompleto.');
      const book = XLSX.read(data, { type: 'array', cellDates: false, dense: true, WTF: true });
      if (book.SheetNames.length !== 1) throw new Error('Use um arquivo com exatamente uma planilha. Várias abas não são suportadas.');
      const sheet = book.Sheets[book.SheetNames[0]];
      if (!sheet || !sheet['!ref']) throw new Error('A planilha não contém uma tabela reconhecível.');
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '', blankrows: false });
      if (!rows.length) throw new Error('A tabela está vazia.');
      if (rows.length > 10000 || rows.some((r) => r.length > 100)) throw new Error('Limite excedido: até 10.000 linhas e 100 colunas.');
      const width = Math.max(...rows.map((r) => r.length));
      if (rows.some((r) => r.length !== width)) throw new Error('A tabela tem linhas com larguras diferentes. Preencha as células faltantes.');
      const header = root.querySelector('#sheet-headers').checked;
      let table = rows;
      if (header) {
        const names = rows[0].map((v) => String(v).trim());
        if (names.some((v) => !v) || new Set(names).size !== names.length) throw new Error('A primeira linha precisa ter cabeçalhos preenchidos e únicos.');
        table = [rows[0], ...rows.slice(1)];
      }
      if (root.querySelector('#sheet-clean').checked) {
        const seen = new Set();
        table = table.filter((row, index) => {
          if (header && index === 0) return true;
          const key = JSON.stringify(row.map((value) => String(value).trim()));
          if (seen.has(key)) return false;
          seen.add(key); return true;
        });
      }
      const sortIndex = Number(root.querySelector('#sheet-sort').value);
      if (sortIndex >= 0) {
        const start = header ? 1 : 0;
        table = [...table.slice(0, start), ...table.slice(start).sort((a, b) => String(a[sortIndex] ?? '').localeCompare(String(b[sortIndex] ?? ''), 'pt-BR', { numeric: true, sensitivity: 'base' }))];
      }
      const out = XLSX.utils.aoa_to_sheet(table);
      const format = root.querySelector('#sheet-format').value;
      if (format === 'csv') {
        const text = XLSX.utils.sheet_to_csv(out, { FS: ';', RS: '\r\n' });
        blob = new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }); output.value = text;
      } else {
        const result = XLSX.write({ SheetNames: ['Dados'], Sheets: { Dados: out } }, { bookType: 'xlsx', type: 'array' });
        blob = new Blob([result], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        output.value = `${table.length} linhas · ${width} colunas · XLSX pronto (${blob.size.toLocaleString('pt-BR')} bytes).`;
      }
      root.querySelector('#sheet-download').disabled = false;
      status.textContent = `Pronto. ${table.length} linhas processadas neste dispositivo.`;
    } catch (error) { status.textContent = error.message || 'Não foi possível ler esta planilha.'; root.querySelector('#sheet-download').disabled = true; }
  });
  root.querySelector('#sheet-download').addEventListener('click', () => {
    if (!blob) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = root.querySelector('#sheet-format').value === 'csv' ? 'tabela.csv' : 'tabela.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 0);
  });
})();
