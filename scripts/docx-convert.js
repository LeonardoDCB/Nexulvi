'use strict';
const mammoth = require('mammoth');
(() => {
  const root = document.querySelector('[data-docx-tool]');
  if (!root) return;
  let text = '';
  const status = root.querySelector('.tool-status');
  const output = root.querySelector('#docx-output');
  root.querySelector('#docx-run').addEventListener('click', async () => {
    output.value = ''; text = ''; status.textContent = '';
    try {
      const file = root.querySelector('#docx-file').files?.[0];
      if (!file) throw new Error('Escolha um arquivo DOCX.');
      if (file.size > 10 * 1024 * 1024) throw new Error('O arquivo excede o limite de 10 MB.');
      if (!/\.docx$/i.test(file.name)) throw new Error('Formato não aceito. Use um arquivo .docx. DOC e DOCM não são suportados.');
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer }, { includeDefaultStyleMap: true, externalFileAccess: false, convertImage: mammoth.images.imgElement(() => Promise.resolve({ src: '' })) });
      const safe = new DOMParser().parseFromString(result.value, 'text/html');
      safe.querySelectorAll('script,style,iframe,object,embed,link,meta').forEach((node) => node.remove());
      safe.querySelectorAll('*').forEach((node) => [...node.attributes].forEach((attr) => {
        if (/^on/i.test(attr.name) || (['href','src'].includes(attr.name) && !/^(#|data:image\/)/i.test(attr.value))) node.removeAttribute(attr.name);
      }));
      const html = safe.body.innerHTML;
      text = safe.body.innerText || safe.body.textContent || '';
      const format = root.querySelector('#docx-format').value;
      output.value = format === 'html' ? html : text;
      root.querySelector('#docx-download').disabled = false;
      const words = (text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) || []).length;
      status.textContent = `Conversão concluída. ${words} palavras. Conteúdo processado localmente.${result.messages.length ? ` Avisos: ${result.messages.length}.` : ''}`;
    } catch (error) { status.textContent = error.message || 'Não foi possível ler este DOCX. Verifique se o arquivo está íntegro.'; root.querySelector('#docx-download').disabled = true; }
  });
  root.querySelector('#docx-download').addEventListener('click', () => {
    const format = root.querySelector('#docx-format').value; const content = output.value;
    const blob = new Blob([content], { type: format === 'html' ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `documento.${format}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 0);
  });
})();
