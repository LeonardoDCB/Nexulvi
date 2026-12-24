'use strict';

(() => {
  const workspace = document.querySelector('[data-tool]');
  if (!workspace) return;
  const input = document.querySelector('#tool-input');
  const output = document.querySelector('#tool-output');
  const status = workspace.querySelector('.tool-status');
  const copyButton = workspace.querySelector('[data-tool-copy]');
  const downloadButton = workspace.querySelector('[data-tool-download]');
  let outputExtension = 'txt';

  function parseCsv(source, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;
    for (let i = 0; i < source.length; i += 1) {
      const char = source[i];
      if (quoted) {
        if (char === '"' && source[i + 1] === '"') { field += '"'; i += 1; }
        else if (char === '"') quoted = false;
        else field += char;
      } else if (char === '"' && field === '') quoted = true;
      else if (char === delimiter) { row.push(field); field = ''; }
      else if (char === '\n' || char === '\r') {
        if (char === '\r' && source[i + 1] === '\n') i += 1;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += char;
    }
    if (quoted) throw new Error('Há um campo entre aspas que não foi fechado.');
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
    return rows;
  }
  function csvField(value, delimiter) {
    const text = String(value ?? '');
    return /["\r\n]/.test(text) || text.includes(delimiter) ? `"${text.replace(/"/g, '""')}"` : text;
  }
  function formatXml(source) {
    if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(source)) throw new Error('DTD e declarações de entidades não são aceitas.');
    const documentXml = new DOMParser().parseFromString(source, 'application/xml');
    const errorNode = documentXml.querySelector('parsererror');
    if (errorNode) throw new Error('O XML não está bem formado. Confira as tags e os atributos.');
    const serialize = new XMLSerializer();
    const lines = [];
    function visit(node, depth) {
      if (node.nodeType === Node.TEXT_NODE) {
        const value = node.nodeValue.trim();
        if (value) lines.push(`${'  '.repeat(depth)}${serialize.serializeToString(node)}`);
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const open = `<${node.nodeName}${[...node.attributes].map((attribute) => ` ${attribute.name}="${attribute.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`).join('')}>`;
        const children = [...node.childNodes];
        const textOnly = children.length === 1 && children[0].nodeType === Node.TEXT_NODE && !children[0].nodeValue.includes('\n');
        if (!children.length) lines.push(`${'  '.repeat(depth)}${serialize.serializeToString(node).replace(/\/>$/, ' />')}`);
        else if (textOnly) lines.push(`${'  '.repeat(depth)}${open}${serialize.serializeToString(children[0])}</${node.nodeName}>`);
        else {
          lines.push(`${'  '.repeat(depth)}${open}`);
          children.forEach((child) => visit(child, depth + 1));
          lines.push(`${'  '.repeat(depth)}</${node.nodeName}>`);
        }
      } else if (node.nodeType === Node.COMMENT_NODE) lines.push(`${'  '.repeat(depth)}${serialize.serializeToString(node)}`);
      else if (node.nodeType === Node.PROCESSING_INSTRUCTION_NODE) lines.push(`${'  '.repeat(depth)}${serialize.serializeToString(node)}`);
    }
    [...documentXml.childNodes].forEach((node) => visit(node, 0));
    return lines.join('\n');
  }
  function process() {
    const source = input.value;
    if (!source.trim()) throw new Error('Cole ou digite um conteúdo para começar.');
    const kind = workspace.dataset.tool;
    if (kind === 'text') {
      const action = document.querySelector('#text-action').value;
      const lines = source.split(/\r?\n/);
      const words = source.trim() ? source.trim().split(/\s+/u).length : 0;
      if (action === 'stats') return `Caracteres (com espaços): ${source.length}\nCaracteres (sem espaços): ${source.replace(/\s/gu, '').length}\nPalavras: ${words}\nLinhas: ${lines.length}\n\n${source}`;
      if (action === 'trim') return lines.map((line) => line.trim()).join('\n');
      if (action === 'remove-empty') return lines.filter((line) => line.trim()).join('\n');
      if (action === 'unique') return [...new Set(lines)].join('\n');
      if (action === 'sort') return [...lines].sort((a, b) => a.localeCompare(b, 'pt-BR')).join('\n');
      if (action === 'upper') return source.toLocaleUpperCase('pt-BR');
      if (action === 'lower') return source.toLocaleLowerCase('pt-BR');
    }
    if (kind === 'json') {
      const value = JSON.parse(source);
      outputExtension = 'json';
      return document.querySelector('#json-indent').value === 'compact' ? JSON.stringify(value) : JSON.stringify(value, null, Number(document.querySelector('#json-indent').value));
    }
    if (kind === 'xml') { outputExtension = 'xml'; return formatXml(source); }
    if (kind === 'csv-json') {
      const direction = document.querySelector('#csv-direction').value;
      const delimiterChoice = document.querySelector('#csv-delimiter').value;
      const selected = delimiterChoice === '\\t' ? '\t' : delimiterChoice;
      const headersEnabled = document.querySelector('#csv-headers').checked;
      outputExtension = direction === 'csv-json' ? 'json' : 'csv';
      if (direction === 'csv-json') {
        let delimiter = selected;
        if (delimiter === 'auto') delimiter = source.split(/\r?\n/, 1)[0].includes(';') ? ';' : ',';
        const rows = parseCsv(source, delimiter);
        if (!rows.length) throw new Error('O CSV não contém linhas.');
        const headers = headersEnabled ? rows.shift() : null;
        if (headers && new Set(headers).size !== headers.length) throw new Error('Os cabeçalhos do CSV precisam ser únicos.');
        if (headers && rows.some((item) => item.length !== headers.length)) throw new Error('As linhas têm quantidades diferentes de colunas.');
        return JSON.stringify(headers ? rows.map((item) => Object.fromEntries(headers.map((header, index) => [header, item[index]]))) : rows, null, 2);
      }
      const values = JSON.parse(source);
      if (!Array.isArray(values)) throw new Error('O JSON precisa ser uma lista de objetos ou listas.');
      if (!values.length) throw new Error('A lista JSON está vazia.');
      let rows;
      if (values.every((item) => Array.isArray(item))) rows = values;
      else if (values.every((item) => item && typeof item === 'object' && !Array.isArray(item))) {
        const headers = [...new Set(values.flatMap((item) => Object.keys(item)))];
        if (values.some((item) => Object.values(item).some((value) => value && typeof value === 'object'))) throw new Error('O CSV suporta objetos rasos; valores aninhados não são aceitos.');
        rows = [...(headersEnabled ? [headers] : []), ...values.map((item) => headers.map((header) => item[header] ?? ''))];
      } else throw new Error('Use uma lista de objetos rasos ou uma lista de linhas.');
      const delimiter = selected === 'auto' ? ',' : selected;
      return rows.map((row) => row.map((value) => csvField(value, delimiter)).join(delimiter)).join('\r\n');
    }
    throw new Error('Não foi possível identificar a ferramenta.');
  }

  workspace.querySelector('[data-tool-run]').addEventListener('click', () => {
    try {
      output.value = process();
      status.textContent = 'Pronto. O conteúdo foi processado somente nesta página.';
      copyButton.disabled = false;
      downloadButton.disabled = false;
    } catch (error) {
      output.value = '';
      status.textContent = error instanceof SyntaxError ? `Confira a sintaxe perto do erro: ${error.message}` : error.message;
      copyButton.disabled = true;
      downloadButton.disabled = true;
    }
  });
  input.addEventListener('input', () => { output.value = ''; status.textContent = ''; copyButton.disabled = true; downloadButton.disabled = true; });
  copyButton.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(output.value); status.textContent = 'Resultado copiado.'; }
    catch { status.textContent = 'Não foi possível copiar automaticamente. Selecione e copie o resultado.'; }
  });
  downloadButton.addEventListener('click', () => {
    const blob = new Blob([output.value], { type: outputExtension === 'json' || outputExtension === 'xml' ? 'application/' + outputExtension : 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.download = `resultado.${outputExtension}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    status.textContent = 'Download iniciado.';
  });
})();
