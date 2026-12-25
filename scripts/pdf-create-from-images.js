'use strict';
const { jsPDF } = require('jspdf');

(() => {
  const input = document.querySelector('#image-pdf-files');
  const fit = document.querySelector('#image-pdf-fit');
  const button = document.querySelector('#image-pdf-create');
  const download = document.querySelector('#image-pdf-download');
  const status = document.querySelector('#image-pdf-status');
  let currentUrl = '';

  button.addEventListener('click', async () => {
    download.hidden = true;
    status.textContent = '';
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = '';
    const files = [...input.files];
    if (!files.length) { status.textContent = 'Escolha ao menos uma imagem.'; return; }
    if (files.length > 10) { status.textContent = 'Escolha até 10 imagens por PDF.'; return; }
    if (files.some((file) => file.size > 20 * 1024 * 1024) || files.reduce((sum, file) => sum + file.size, 0) > 40 * 1024 * 1024) {
      status.textContent = 'Cada imagem pode ter até 20 MB e o conjunto até 40 MB.'; return;
    }
    if (files.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      status.textContent = 'Use somente arquivos JPG, PNG ou WebP.'; return;
    }
    button.disabled = true;
    try {
      let doc = null;
      let totalPixels = 0;
      for (const file of files) {
        let bitmap;
        try { bitmap = await createImageBitmap(file); }
        catch { throw new Error(`Não foi possível abrir ${file.name}. Confira se a imagem está íntegra.`); }
        try {
          const { width, height } = bitmap;
          if (!width || !height || width > 8192 || height > 8192 || width * height > 40_000_000) throw new Error(`${file.name} excede 8.192 px por lado ou 40 megapixels.`);
          totalPixels += width * height;
          if (totalPixels > 40_000_000) throw new Error('O conjunto excede 40 megapixels no total. Reduza as dimensões ou escolha menos imagens.');
          const canvas = document.createElement('canvas');
          canvas.width = width; canvas.height = height;
          const context = canvas.getContext('2d', { alpha: true });
          if (!context) throw new Error('O navegador não conseguiu preparar uma imagem.');
          context.drawImage(bitmap, 0, 0);
          const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
          if (!png) throw new Error(`Não foi possível converter ${file.name} para uma imagem compatível.`);
          const data = new Uint8Array(await png.arrayBuffer());
          const orientation = width >= height ? 'landscape' : 'portrait';
          if (!doc) doc = new jsPDF({ orientation, unit: 'pt', format: 'a4', compress: true });
          else doc.addPage('a4', orientation);
          const pageWidth = orientation === 'landscape' ? 841.89 : 595.28;
          const pageHeight = orientation === 'landscape' ? 595.28 : 841.89;
          const margin = fit.value === 'fit' ? 24 : 0;
          const scale = fit.value === 'fit' ? Math.min(1, (pageWidth - margin * 2) / width, (pageHeight - margin * 2) / height) : Math.max((pageWidth - margin * 2) / width, (pageHeight - margin * 2) / height);
          const drawWidth = Math.min(pageWidth - margin * 2, width * scale);
          const drawHeight = Math.min(pageHeight - margin * 2, height * scale);
          const x = (pageWidth - drawWidth) / 2;
          const y = (pageHeight - drawHeight) / 2;
          doc.addImage(data, 'PNG', x, y, drawWidth, drawHeight, undefined, 'FAST');
        } finally { bitmap.close(); }
      }
      const blob = doc.output('blob');
      currentUrl = URL.createObjectURL(blob);
      download.href = currentUrl;
      download.download = 'imagens.pdf';
      download.hidden = false;
      status.textContent = `PDF criado localmente com ${files.length} ${files.length === 1 ? 'página' : 'páginas'}.`;
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Não foi possível criar o PDF.';
    } finally { button.disabled = false; }
  });
  input.addEventListener('change', () => { download.hidden = true; status.textContent = ''; });
  window.addEventListener('pagehide', () => { if (currentUrl) URL.revokeObjectURL(currentUrl); });
})();
