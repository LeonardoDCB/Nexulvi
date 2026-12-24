'use strict';
const { getDocument, GlobalWorkerOptions } = require('pdfjs-dist/build/pdf.mjs');

const scriptUrl = document.currentScript.src;
GlobalWorkerOptions.workerSrc = new URL('pdf.worker.mjs', scriptUrl).href;

(() => {
  const fileInput = document.querySelector('#pdf-source');
  const info = document.querySelector('#pdf-file-info');
  const button = document.querySelector('#pdf-extract');
  const copy = document.querySelector('#pdf-copy');
  const download = document.querySelector('#pdf-text-download');
  const output = document.querySelector('#pdf-text-output');
  const status = document.querySelector('#pdf-status');
  let objectUrl = '';
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    output.value = ''; copy.disabled = true; download.hidden = true; status.textContent = '';
    if (objectUrl) URL.revokeObjectURL(objectUrl); objectUrl = '';
    if (!file) { info.textContent = 'O arquivo só é lido depois de você escolher processar.'; return; }
    info.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
  });
  button.addEventListener('click', async () => {
    const file = fileInput.files?.[0];
    output.value = ''; copy.disabled = true; download.hidden = true; status.textContent = '';
    if (!file) { status.textContent = 'Escolha um arquivo PDF.'; return; }
    if (file.size > 20 * 1024 * 1024) { status.textContent = 'O arquivo excede o limite de 20 MB.'; return; }
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') { status.textContent = 'O arquivo precisa estar no formato PDF.'; return; }
    button.disabled = true; status.textContent = 'Lendo o PDF neste dispositivo…';
    let task;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (new TextDecoder('latin1').decode(bytes.subarray(0, 5)) !== '%PDF-') throw new Error('A assinatura do arquivo não é válida. Escolha um PDF íntegro.');
      task = getDocument({ data: bytes, isEvalSupported: false, stopAtErrors: true, useWorkerFetch: false });
      const pdf = await task.promise;
      if (pdf.numPages > 100) throw new Error('O PDF tem mais de 100 páginas. O limite é aplicado antes da extração.');
      const pages = [];
      for (let number = 1; number <= pdf.numPages; number++) {
        const page = await pdf.getPage(number);
        const content = await page.getTextContent({ disableNormalization: false });
        const text = content.items.map((item) => 'str' in item ? item.str : '').join(' ').replace(/[ \t]+/g, ' ').trim();
        pages.push(`--- Página ${number} ---\n${text}`);
        page.cleanup();
      }
      const extracted = pages.join('\n\n');
      if (!extracted.replace(/--- Página \d+ ---/g, '').trim()) throw new Error('Nenhum texto foi encontrado. Este PDF pode ser digitalizado como imagem; OCR não está disponível.');
      output.value = extracted; copy.disabled = false;
      const blob = new Blob([extracted], { type: 'text/plain;charset=utf-8' });
      objectUrl = URL.createObjectURL(blob); download.href = objectUrl; download.hidden = false;
      status.textContent = `Texto extraído de ${pdf.numPages} ${pdf.numPages === 1 ? 'página' : 'páginas'}.`;
      await task.destroy(); task = null;
    } catch (error) {
      const message = String(error?.message || error || '');
      if (/password|encrypted|passwordexception/i.test(`${error?.name} ${message}`)) status.textContent = 'Este PDF está protegido por senha. PDFs criptografados não são aceitos.';
      else if (message.includes('100 páginas') || message.includes('assinatura')) status.textContent = message;
      else status.textContent = `Não foi possível ler o PDF (${error?.name || 'Erro'}: ${message}). O arquivo pode estar corrompido, protegido por senha ou usar uma estrutura não suportada.`;
      if (task) { try { await task.destroy(); } catch {} }
    } finally { button.disabled = false; }
  });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(output.value); status.textContent = 'Texto copiado.'; }
    catch { output.focus(); output.select(); status.textContent = 'Selecione o texto e copie usando o teclado.'; }
  });
  window.addEventListener('pagehide', () => { if (objectUrl) URL.revokeObjectURL(objectUrl); });
})();
