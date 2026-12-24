'use strict';
const { jsPDF } = require('jspdf');

(() => {
  const fileInput = document.querySelector('#pdf-text-file');
  const input = document.querySelector('#pdf-text-input');
  const button = document.querySelector('#pdf-generate');
  const status = document.querySelector('#pdf-status');
  const download = document.querySelector('#pdf-download');
  const preview = document.querySelector('#pdf-preview');
  let objectUrl = '';
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) { status.textContent = 'O arquivo excede o limite de 1 MB.'; fileInput.value = ''; return; }
    if (!/\.(txt|md)$/i.test(file.name)) { status.textContent = 'Escolha um arquivo .txt ou .md.'; fileInput.value = ''; return; }
    try { input.value = await file.text(); status.textContent = `${file.name} carregado localmente.`; }
    catch { status.textContent = 'Não foi possível ler o arquivo. Tente salvar em UTF-8 e abrir novamente.'; }
  });
  button.addEventListener('click', () => {
    status.textContent = ''; download.hidden = true; preview.hidden = true;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    const text = input.value;
    if (!text.trim()) { status.textContent = 'Digite ou carregue algum texto primeiro.'; return; }
    if (new TextEncoder().encode(text).length > 1024 * 1024) { status.textContent = 'O conteúdo excede o limite de 1 MB.'; return; }
    try {
      const fontSize = Number(document.querySelector('#pdf-font-size').value);
      const doc = new jsPDF({ format: 'a4', unit: 'mm', compress: true });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(fontSize);
      const left = 18; const right = 18; const top = 18; const bottom = 18;
      const width = 210 - left - right; const lineHeight = fontSize * 0.42;
      let y = top; let pages = 1;
      for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
        const safeParagraph = paragraph.replace(/^\s{0,3}#{1,6}\s+/, '').replace(/^\s*[-*+]\s+/, '• ').replace(/^\s*\d+\.\s+/, '• ');
        const lines = safeParagraph ? doc.splitTextToSize(safeParagraph, width) : [''];
        for (const line of lines) {
          if (y + lineHeight > 297 - bottom) {
            if (pages >= 100) throw new Error('O conteúdo ultrapassa o limite de 100 páginas. Reduza o texto ou o tamanho da fonte.');
            doc.addPage(); pages++; y = top;
          }
          if (line) doc.text(line, left, y);
          y += lineHeight;
        }
      }
      const blob = doc.output('blob');
      objectUrl = URL.createObjectURL(blob);
      const rawName = document.querySelector('#pdf-name').value.trim().replace(/\.pdf$/i, '') || 'documento';
      const name = `${rawName.replace(/[^\p{L}\p{N}_ -]/gu, '').slice(0, 70) || 'documento'}.pdf`;
      download.href = objectUrl; download.download = name; download.hidden = false;
      preview.src = objectUrl; preview.hidden = false;
      status.textContent = `PDF pronto: ${pages} ${pages === 1 ? 'página' : 'páginas'}. Use o botão para baixar.`;
    } catch (error) { status.textContent = error instanceof Error ? error.message : 'Não foi possível gerar o PDF.'; }
  });
  window.addEventListener('pagehide', () => { if (objectUrl) URL.revokeObjectURL(objectUrl); });
})();
