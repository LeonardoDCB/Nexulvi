'use strict';
const { PDFDocument, degrees } = require('@cantoo/pdf-lib');

(() => {
  const input = document.querySelector('#pdf-edit-files');
  const operation = document.querySelector('#pdf-edit-operation');
  const range = document.querySelector('#pdf-edit-range');
  const order = document.querySelector('#pdf-edit-order');
  const fileInfo = document.querySelector('#pdf-edit-info');
  const button = document.querySelector('#pdf-edit-run');
  const download = document.querySelector('#pdf-edit-download');
  const status = document.querySelector('#pdf-edit-status');
  let currentUrl = '';
  let pageCounts = [];

  function updateControls() {
    const action = operation.value;
    range.closest('label').hidden = !['split', 'rotate'].includes(action);
    order.closest('label').hidden = action !== 'reorder';
    input.multiple = action === 'merge';
    input.setAttribute('aria-label', action === 'merge' ? 'Escolha de 2 a 5 PDFs para unir' : 'Escolha um arquivo PDF');
  }
  function parseRange(text, pageCount) {
    const pages = new Set();
    for (const part of text.split(',').map((piece) => piece.trim()).filter(Boolean)) {
      const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
      if (!match) throw new Error('Informe páginas como 1, 3-5 (numeração começa em 1).');
      const start = Number(match[1]); const end = Number(match[2] || start);
      if (start < 1 || end < start || end > pageCount) throw new Error(`As páginas devem estar entre 1 e ${pageCount}.`);
      for (let page = start; page <= end; page += 1) pages.add(page - 1);
    }
    if (!pages.size) throw new Error('Informe ao menos uma página.');
    return [...pages].sort((a, b) => a - b);
  }
  function clearResult() {
    download.hidden = true;
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = '';
  }
  async function loadOne(file) {
    if (file.size > 20 * 1024 * 1024) throw new Error(`${file.name} excede o limite de 20 MB.`);
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') throw new Error(`${file.name} não parece ser um PDF.`);
    let doc;
    try { doc = await PDFDocument.load(await file.arrayBuffer()); }
    catch { throw new Error(`Não foi possível abrir ${file.name}. O arquivo pode estar protegido por senha, vazio ou corrompido.`); }
    const count = doc.getPageCount();
    if (!count) throw new Error(`${file.name} não tem páginas.`);
    if (count > 100) throw new Error(`${file.name} excede o limite de 100 páginas.`);
    return { file, doc, count };
  }
  input.addEventListener('change', async () => {
    clearResult(); status.textContent = ''; pageCounts = [];
    const files = [...input.files];
    if (!files.length) { fileInfo.textContent = 'Escolha um ou mais arquivos PDF.'; return; }
    if (files.length > 5 || files.reduce((sum, file) => sum + file.size, 0) > 40 * 1024 * 1024) {
      fileInfo.textContent = 'Limite: até 5 PDFs e 40 MB no total.'; return;
    }
    try {
      const loaded = [];
      for (const file of files) loaded.push(await loadOne(file));
      pageCounts = loaded.map(({ count }) => count);
      fileInfo.textContent = loaded.map(({ file, count }, index) => `${index + 1}. ${file.name} — ${count} ${count === 1 ? 'página' : 'páginas'}`).join('\n');
      fileInfo.style.whiteSpace = 'pre-line';
      status.textContent = 'Arquivos válidos. A operação só será aplicada à cópia exportada.';
    } catch (error) { fileInfo.textContent = error.message; pageCounts = []; }
  });
  operation.addEventListener('change', () => { updateControls(); input.value = ''; pageCounts = []; fileInfo.textContent = 'Escolha os arquivos para a operação selecionada.'; clearResult(); status.textContent = ''; });
  button.addEventListener('click', async () => {
    clearResult(); status.textContent = '';
    const files = [...input.files];
    const action = operation.value;
    const expected = action === 'merge' ? files.length >= 2 && files.length <= 5 : files.length === 1;
    if (!expected || pageCounts.length !== files.length) { status.textContent = action === 'merge' ? 'Escolha de 2 a 5 PDFs válidos.' : 'Escolha um PDF válido.'; return; }
    button.disabled = true;
    try {
      const loaded = [];
      for (const file of files) loaded.push(await loadOne(file));
      let output;
      if (action === 'merge') {
        const totalPages = loaded.reduce((sum, item) => sum + item.count, 0);
        if (totalPages > 100) throw new Error('A junção deve resultar em no máximo 100 páginas.');
        output = await PDFDocument.create();
        for (const { doc } of loaded) for (const page of await output.copyPages(doc, doc.getPageIndices())) output.addPage(page);
      } else {
        const { doc } = loaded[0];
        output = await PDFDocument.create();
        if (action === 'split') {
          for (const index of parseRange(range.value, doc.getPageCount())) output.addPage((await output.copyPages(doc, [index]))[0]);
        } else if (action === 'rotate') {
          const selected = new Set(parseRange(range.value, doc.getPageCount()));
          for (let index = 0; index < doc.getPageCount(); index += 1) {
            const page = (await output.copyPages(doc, [index]))[0];
            if (selected.has(index)) page.setRotation(degrees((page.getRotation().angle + 90) % 360));
            output.addPage(page);
          }
        } else {
          const indices = order.value.split(',').map((item) => Number(item.trim()) - 1);
          if (indices.length !== doc.getPageCount() || indices.some((index) => !Number.isInteger(index) || index < 0 || index >= doc.getPageCount()) || new Set(indices).size !== indices.length) {
            throw new Error(`Digite uma vez cada página de 1 a ${doc.getPageCount()}, na nova ordem, separadas por vírgulas.`);
          }
          for (const index of indices) output.addPage((await output.copyPages(doc, [index]))[0]);
        }
      }
      if (!output.getPageCount() || output.getPageCount() > 100) throw new Error('A saída precisa ter entre 1 e 100 páginas.');
      const bytes = await output.save({ useObjectStreams: true });
      const blob = new Blob([bytes], { type: 'application/pdf' });
      currentUrl = URL.createObjectURL(blob);
      download.href = currentUrl;
      download.download = `${action === 'merge' ? 'pdf-unido' : `pdf-${action}`}.pdf`;
      download.hidden = false;
      status.textContent = `Pronto: ${output.getPageCount()} ${output.getPageCount() === 1 ? 'página' : 'páginas'} no PDF de saída. O original continua intacto.`;
    } catch (error) { status.textContent = error instanceof Error ? error.message : 'Não foi possível processar o PDF.'; }
    finally { button.disabled = false; }
  });
  updateControls();
  window.addEventListener('pagehide', () => { if (currentUrl) URL.revokeObjectURL(currentUrl); });
})();
