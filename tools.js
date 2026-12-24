'use strict';
const yaml = require('js-yaml');
const qrcode = require('qrcode-generator');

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
  const compareInput = workspace.querySelector('#tool-compare-input');
  const compareLabel = workspace.querySelector('#tool-compare-label');
  const textAction = workspace.querySelector('#text-action');
  const devAction = workspace.querySelector('#dev-action');
  const devDirection = workspace.querySelector('#dev-direction');
  const devDirectionLabel = workspace.querySelector('#dev-direction-label');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const encoder = new TextEncoder();
  const initialAction = new URLSearchParams(location.search).get('acao');
  const qrPreview = workspace.querySelector('[data-qr-preview]');
  const actions = ['accent', 'slug', 'compare', 'url', 'base64', 'uuid', 'timestamp', 'html'];
  if (textAction && actions.includes(initialAction)) textAction.value = initialAction;
  if (devAction && actions.includes(initialAction)) devAction.value = initialAction;
  function updateOptions() {
    if (compareInput && textAction) {
      const visible = textAction.value === 'compare';
      compareInput.hidden = !visible;
      compareLabel.hidden = !visible;
    }
    if (devAction) {
      const mode = devAction.value === 'timestamp' ? 'unit' : 'direction';
      if (devDirection.dataset.mode !== mode) {
        devDirection.innerHTML = mode === 'unit' ? '<option value="auto">Detectar pela grandeza</option><option value="seconds">Segundos</option><option value="milliseconds">Milissegundos</option>' : '<option value="encode">Codificar</option><option value="decode">Decodificar</option>';
        devDirection.dataset.mode = mode;
      }
      const needsDirection = ['url', 'base64', 'timestamp'].includes(devAction.value);
      devDirectionLabel.firstChild.textContent = mode === 'unit' ? 'Unidade do timestamp numérico' : 'Operação';
      devDirection.hidden = !needsDirection;
      devDirectionLabel.hidden = !needsDirection;
      input.disabled = devAction.value === 'uuid';
      input.placeholder = devAction.value === 'uuid' ? 'Clique em Processar para gerar um UUID v4.' : '';
    }
  }
  textAction?.addEventListener('change', updateOptions);
  devAction?.addEventListener('change', updateOptions);
  updateOptions();
  const unitSets = {
    length: { m: 1, km: 1000, cm: .01, mm: .001, mi: 1609.344, ft: .3048 },
    mass: { kg: 1, g: .001, mg: .000001, lb: .45359237 },
    volume: { L: 1, mL: .001, m3: 1000, gal: 3.785411784 }
  };
  function updateUnitOptions() {
    const kind = workspace.querySelector('#unit-kind');
    if (!kind) return;
    const names = Object.keys(unitSets[kind.value] || { '°C': 1, '°F': 1, K: 1 });
    for (const id of ['unit-from', 'unit-to']) {
      const select = workspace.querySelector(`#${id}`); const old = select.value;
      select.replaceChildren(...names.map((name) => { const option = document.createElement('option'); option.value = name; option.textContent = name; return option; }));
      if (names.includes(old)) select.value = old;
    }
  }
  function updateCalcFields() {
    const container = workspace.querySelector('[data-calc-fields]');
    if (!container) return;
    const mode = workspace.querySelector('#calc-mode').value;
    const fields = mode === 'percentage' ? [['calc-percent', 'Porcentagem (%)'], ['calc-base', 'Valor base']]
      : mode === 'rule3' ? [['calc-a', 'A'], ['calc-b', 'B'], ['calc-c', 'C']]
        : [['calc-capital', 'Capital'], ['calc-rate', 'Taxa por período (%)'], ['calc-time', 'Períodos']];
    container.innerHTML = fields.map(([id, label]) => `<label for="${id}">${label}<input id="${id}" type="number" step="any"></label>`).join('');
  }
  workspace.querySelector('#calc-mode')?.addEventListener('change', updateCalcFields);
  workspace.querySelector('#unit-kind')?.addEventListener('change', updateUnitOptions);
  updateCalcFields(); updateUnitOptions();
  function compareLines(left, right) {
    const oldLines = left.split(/\r?\n/);
    const newLines = right.split(/\r?\n/);
    if (oldLines.length * newLines.length > 250000) throw new Error('A compara\u00e7\u00e3o aceita at\u00e9 250 mil pares de linhas. Divida textos maiores em partes.');
    const table = Array.from({ length: oldLines.length + 1 }, () => new Uint16Array(newLines.length + 1));
    for (let i = oldLines.length - 1; i >= 0; i -= 1) for (let j = newLines.length - 1; j >= 0; j -= 1) {
      table[i][j] = oldLines[i] === newLines[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
    const result = []; let i = 0; let j = 0;
    while (i < oldLines.length || j < newLines.length) {
      if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) { result.push(`  ${oldLines[i]}`); i += 1; j += 1; }
      else if (j < newLines.length && (i === oldLines.length || table[i][j + 1] >= table[i + 1][j])) { result.push(`+ ${newLines[j]}`); j += 1; }
      else { result.push(`- ${oldLines[i]}`); i += 1; }
    }
    return result.join('\n');
  }
  function encodeBase64(text) {
    const bytes = encoder.encode(text); let binary = '';
    for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    return btoa(binary);
  }
  function decodeBase64(text) {
    const clean = text.replace(/\s/g, '');
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(clean)) throw new Error('Base64 inv\u00e1lido. Confira os caracteres e o preenchimento.');
    const binary = atob(clean);
    return decoder.decode(Uint8Array.from(binary, (character) => character.charCodeAt(0)));
  }
  function process() {
    const source = input.value;
    const kind = workspace.dataset.tool;
    if (kind === 'yaml') {
      if (!source.trim()) throw new Error('Cole um documento YAML para validar.');
      const value = yaml.load(source, { schema: yaml.JSON_SCHEMA, maxDepth: 50 });
      outputExtension = 'yaml';
      return yaml.dump(value, { indent: Number(workspace.querySelector('#yaml-indent').value), noRefs: true, lineWidth: -1, sortKeys: false, schema: yaml.JSON_SCHEMA });
    }
    if (kind === 'password') {
      const length = Number(workspace.querySelector('#password-length').value);
      if (!Number.isInteger(length) || length < 8 || length > 128) throw new Error('Escolha um tamanho inteiro entre 8 e 128.');
      const groups = [
        workspace.querySelector('#password-lower').checked ? 'abcdefghijkmnopqrstuvwxyz' : '',
        workspace.querySelector('#password-upper').checked ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : '',
        workspace.querySelector('#password-digits').checked ? '23456789' : '',
        workspace.querySelector('#password-symbols').checked ? '!@#$%&*+-=?_' : ''
      ].filter(Boolean);
      if (!groups.length) throw new Error('Selecione ao menos um conjunto de caracteres.');
      const alphabet = groups.join('');
      const randomIndex = (max) => {
        const limit = Math.floor(0x100000000 / max) * max; const sample = new Uint32Array(1);
        do { crypto.getRandomValues(sample); } while (sample[0] >= limit);
        return sample[0] % max;
      };
      const result = groups.map((group) => group[randomIndex(group.length)]);
      while (result.length < length) result.push(alphabet[randomIndex(alphabet.length)]);
      for (let i = result.length - 1; i > 0; i -= 1) { const j = randomIndex(i + 1); [result[i], result[j]] = [result[j], result[i]]; }
      outputExtension = 'txt';
      return result.join('');
    }
    if (kind === 'calculator') {
      const number = (id) => { const field = workspace.querySelector(`#${id}`); const value = Number(field.value); if (!field.value.trim() || !Number.isFinite(value)) throw new Error(`Informe um número válido em “${field.labels[0].textContent.trim()}”.`); return value; };
      const mode = workspace.querySelector('#calc-mode').value;
      let result;
      if (mode === 'percentage') result = number('calc-base') * number('calc-percent') / 100;
      else if (mode === 'rule3') { const a = number('calc-a'); if (a === 0) throw new Error('A não pode ser zero na regra de três.'); result = number('calc-b') * number('calc-c') / a; }
      else { const capital = number('calc-capital'); const rate = number('calc-rate') / 100; const time = number('calc-time'); if (capital < 0 || time < 0 || rate < 0) throw new Error('Capital, taxa e períodos não podem ser negativos.'); result = capital * rate * time; return `Juros: ${result}\nMontante: ${capital + result}`; }
      if (!Number.isFinite(result)) throw new Error('O resultado ultrapassou o limite numérico.');
      return `Resultado: ${result}`;
    }
    if (kind === 'units') {
      const valueField = workspace.querySelector('#unit-value'); const value = Number(valueField.value);
      if (!valueField.value.trim() || !Number.isFinite(value)) throw new Error('Informe um valor numérico válido.');
      const kind = workspace.querySelector('#unit-kind').value; const from = workspace.querySelector('#unit-from').value; const to = workspace.querySelector('#unit-to').value;
      let result;
      if (kind === 'temperature') {
        const celsius = from === '°C' ? value : from === '°F' ? (value - 32) * 5 / 9 : value - 273.15;
        if (celsius < -273.15) throw new Error('A temperatura não pode ficar abaixo do zero absoluto.');
        result = to === '°C' ? celsius : to === '°F' ? celsius * 9 / 5 + 32 : celsius + 273.15;
        if (to === 'K' && result < 0) throw new Error('A temperatura não pode ficar abaixo do zero absoluto.');
      } else result = value * unitSets[kind][from] / unitSets[kind][to];
      const decimals = Number(workspace.querySelector('#unit-decimals').value);
      if (!Number.isInteger(decimals) || decimals < 0 || decimals > 8) throw new Error('Escolha de 0 a 8 casas decimais.');
      return `${value} ${from} = ${result.toFixed(decimals)} ${to}`;
    }
    if (kind === 'qr' && !source.trim()) throw new Error('Digite um texto ou uma URL para gerar o QR Code.');
    if (kind === 'qr' && source.length > 2000) throw new Error('O limite é de 2.000 caracteres para manter o QR legível.');
    if (kind === 'qr' && /^https?:/i.test(source.trim())) {
      let address;
      try { address = new URL(source.trim()); } catch { throw new Error('Confira o endereço web informado.'); }
      if (!['http:', 'https:'].includes(address.protocol) || !address.hostname || address.username || address.password) throw new Error('Informe um endereço HTTP ou HTTPS válido, sem credenciais embutidas.');
    }
    if (kind === 'text') {
      const action = textAction.value;
      const lines = source.split(/\r?\n/);
      const words = source.trim() ? source.trim().split(/\s+/u).length : 0;
      if (!source.trim() && action !== 'stats') throw new Error('Cole ou digite um conte\u00fado para come\u00e7ar.');
      if (action === 'stats') return `Caracteres (com espa\u00e7os): ${source.length}\nCaracteres (sem espa\u00e7os): ${source.replace(/\s/gu, '').length}\nPalavras: ${words}\nLinhas: ${lines.length}\n\n${source}`;
      if (action === 'trim') return lines.map((line) => line.trim()).join('\n');
      if (action === 'remove-empty') return lines.filter((line) => line.trim()).join('\n');
      if (action === 'unique') return [...new Set(lines)].join('\n');
      if (action === 'sort') return [...lines].sort((a, b) => a.localeCompare(b, 'pt-BR')).join('\n');
      if (action === 'upper') return source.toLocaleUpperCase('pt-BR');
      if (action === 'lower') return source.toLocaleLowerCase('pt-BR');
      if (action === 'accent') return source.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (action === 'slug') return source.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      if (action === 'compare') {
        if (!compareInput.value.trim()) throw new Error('Informe o segundo texto para comparar.');
        return compareLines(source, compareInput.value);
      }
    }
    if (kind === 'dev') {
      const action = devAction.value;
      if (action === 'uuid') {
        if (crypto.randomUUID) return crypto.randomUUID();
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
      }
      if (!source) throw new Error('Digite um conte\u00fado para come\u00e7ar.');
      if (action === 'url') return devDirection.value === 'encode' ? encodeURIComponent(source) : decodeURIComponent(source);
      if (action === 'base64') return devDirection.value === 'encode' ? encodeBase64(source) : decodeBase64(source);
      if (action === 'html') return source.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
      if (action === 'timestamp') {
        if (/^-?\d+(?:\.\d+)?$/.test(source.trim())) {
          const timestamp = Number(source.trim());
          const milliseconds = devDirection.value === 'seconds' ? timestamp * 1000 : devDirection.value === 'milliseconds' ? timestamp : Math.abs(timestamp) < 1e12 ? timestamp * 1000 : timestamp;
          const date = new Date(milliseconds);
          if (!Number.isFinite(date.getTime())) throw new Error('Timestamp fora do intervalo aceito.');
          return `UTC: ${date.toISOString()}\nUnix (segundos): ${Math.floor(date.getTime() / 1000)}\nUnix (milissegundos): ${date.getTime()}`;
        }
        const milliseconds = Date.parse(source);
        if (!Number.isFinite(milliseconds)) throw new Error('Informe um timestamp Unix ou uma data reconhecida, como 2026-12-24T12:00:00Z.');
        return `Unix (segundos): ${Math.floor(milliseconds / 1000)}\nUnix (milissegundos): ${milliseconds}\nUTC: ${new Date(milliseconds).toISOString()}`;
      }
    }
    if (!source.trim()) throw new Error('Cole ou digite um conte\u00fado para come\u00e7ar.');
    if (kind === 'json') {
      const value = JSON.parse(source);
      outputExtension = 'json';
      return document.querySelector('#json-indent').value === 'compact' ? JSON.stringify(value) : JSON.stringify(value, null, Number(document.querySelector('#json-indent').value));
    }
    if (kind === 'xml') { outputExtension = 'xml'; return formatXml(source); }
    if (kind === 'csv-json') {
      const direction = document.querySelector('#csv-direction').value;
      const delimiterChoice = document.querySelector('#csv-delimiter').value;
      const selected = delimiterChoice === '\t' ? '\t' : delimiterChoice;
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
      if (workspace.dataset.tool === 'qr') {
        const source = input.value.trim();
        if (!source) throw new Error('Digite um texto ou uma URL para gerar o QR Code.');
        if (source.length > 2000) throw new Error('O limite é de 2.000 caracteres para manter o QR legível.');
        const qr = qrcode(0, 'M'); qr.addData(source, 'Byte'); qr.make();
        const size = Number(workspace.querySelector('#qr-size').value); const modules = qr.getModuleCount(); const margin = 4;
        const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'QR Code gerado a partir do conteúdo informado');
        const ctx = canvas.getContext('2d'); const cell = size / (modules + margin * 2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size); ctx.fillStyle = '#000';
        for (let row = 0; row < modules; row += 1) for (let col = 0; col < modules; col += 1) if (qr.isDark(row, col)) ctx.fillRect(Math.floor((col + margin) * cell), Math.floor((row + margin) * cell), Math.ceil(cell), Math.ceil(cell));
        qrPreview.replaceChildren(canvas); qrPreview.hidden = false; output.value = `QR Code PNG (${size} × ${size} px)`; outputExtension = 'png';
      } else {
        qrPreview?.setAttribute('hidden', '');
        output.value = process();
      }
      status.textContent = 'Pronto. O conteúdo foi processado somente nesta página.';
      copyButton.disabled = false;
      downloadButton.disabled = false;
    } catch (error) {
      output.value = '';
      if (qrPreview) { qrPreview.replaceChildren(); qrPreview.hidden = true; }
      status.textContent = error instanceof SyntaxError ? `Confira a sintaxe perto do erro: ${error.message}` : error.message;
      copyButton.disabled = true;
      downloadButton.disabled = true;
    }
  });
  const clearResult = () => { output.value = ''; status.textContent = ''; copyButton.disabled = true; downloadButton.disabled = true; if (qrPreview) { qrPreview.replaceChildren(); qrPreview.hidden = true; } };
  input.addEventListener('input', clearResult);
  compareInput?.addEventListener('input', clearResult);
  copyButton.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(output.value); status.textContent = 'Resultado copiado.'; }
    catch { status.textContent = 'Não foi possível copiar automaticamente. Selecione e copie o resultado.'; }
  });
  downloadButton.addEventListener('click', () => {
    if (workspace.dataset.tool === 'qr') {
      const canvas = qrPreview.querySelector('canvas');
      if (!canvas) return;
      const link = document.createElement('a'); link.href = canvas.toDataURL('image/png'); link.download = 'qrcode.png'; link.click(); status.textContent = 'Download do QR Code iniciado.'; return;
    }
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
