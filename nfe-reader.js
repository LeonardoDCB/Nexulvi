'use strict';
(() => {
  const root = document.querySelector('[data-nfe-reader]');
  if (!root) return;
  const input = root.querySelector('#nfe-file');
  const status = root.querySelector('.tool-status');
  const result = root.querySelector('#nfe-result');
  const download = root.querySelector('#nfe-download');
  const MAX_BYTES = 5 * 1024 * 1024;
  let record = null;

  function decodeXml(buffer) {
    const bytes = new Uint8Array(buffer);
    let encoding = 'utf-8';
    if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = 'utf-16le';
    else if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = 'utf-16be';
    else {
      const declaration = new TextDecoder('iso-8859-1').decode(bytes.subarray(0, Math.min(bytes.length, 512)));
      const declared = declaration.match(/^\s*<\?xml\s+[^?]*encoding=["']([^"']+)["']/i)?.[1];
      if (declared) encoding = declared.toLowerCase();
    }
    try { return new TextDecoder(encoding, { fatal: true }).decode(bytes); }
    catch { throw new Error(`Codificação XML não reconhecida ou inválida: ${encoding}.`); }
  }

  function parse(source) {
    if (source.length > MAX_BYTES) throw new Error('O XML excede o limite de 5 MB.');
    if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) throw new Error('DTD e declarações de entidades não são aceitas.');
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('O XML está malformado ou usa uma codificação inválida.');
    const local = (node) => node?.localName || '';
    const children = (node, name) => [...(node?.children || [])].filter((item) => local(item) === name);
    const child = (node, name) => children(node, name)[0] || null;
    const value = (node) => node ? node.textContent.trim() : null;
    const find = (node, name) => [...(node?.getElementsByTagName('*') || [])].find((item) => local(item) === name) || null;
    const top = doc.documentElement;
    let inf = null; let protocol = null;
    if (local(top) === 'NFe') inf = child(top, 'infNFe');
    else if (local(top) === 'nfeProc') { inf = child(child(top, 'NFe'), 'infNFe'); protocol = child(top, 'protNFe'); }
    else if (local(top) === 'procNFe') { inf = child(child(top, 'NFe'), 'infNFe'); protocol = child(top, 'protNFe'); }
    else throw new Error('Formato não suportado. Envie um XML NFe ou nfeProc/procNFe com NF-e modelo 55.');
    if (!inf) throw new Error('Não foi encontrado o grupo infNFe esperado.');
    const version = inf.getAttribute('versao');
    if (version !== '4.00') throw new Error(`Leiaute não reconhecido: versão ${version || 'ausente'}. Esta ferramenta aceita somente infNFe 4.00.`);
    const ide = child(inf, 'ide');
    if (value(child(ide, 'mod')) !== '55') throw new Error('Modelo não suportado. Esta leitura aceita somente NF-e modelo 55; NFC-e modelo 65 não é aceita.');
    const emit = child(inf, 'emit'); const dest = child(inf, 'dest'); const total = child(inf, 'total'); const icmsTotal = child(total, 'ICMSTot');
    const keyId = inf.getAttribute('Id');
    const key = keyId?.startsWith('NFe') ? keyId.slice(3) : null;
    const items = children(inf, 'det').map((detail) => {
      const prod = child(detail, 'prod');
      return { numero: detail.getAttribute('nItem') || null, codigo: value(child(prod, 'cProd')), descricao: value(child(prod, 'xProd')), quantidade: value(child(prod, 'qCom')), unidade: value(child(prod, 'uCom')), valorUnitario: value(child(prod, 'vUnCom')), valorTotal: value(child(prod, 'vProd')) };
    });
    const warnings = [];
    for (const [label, node] of [['chave de acesso', key], ['emitente', value(child(emit, 'xNome'))], ['data de emissão', value(child(ide, 'dhEmi')) || value(child(ide, 'dEmi'))], ['itens', items.length ? items : null], ['total da nota', value(child(icmsTotal, 'vNF'))]]) if (node === null || node === undefined) warnings.push(`Campo ausente: ${label}.`);
    const protocolInfo = protocol ? child(protocol, 'infProt') : null;
    return {
      tipoArquivo: local(top), versaoLeiaute: version, modelo: value(child(ide, 'mod')),
      chaveAcesso: key, emitente: { nome: value(child(emit, 'xNome')), documento: value(child(emit, 'CNPJ')) || value(child(emit, 'CPF')) },
      destinatario: dest ? { nome: value(child(dest, 'xNome')), documento: value(child(dest, 'CNPJ')) || value(child(dest, 'CPF')) } : null,
      dataEmissao: value(child(ide, 'dhEmi')) || value(child(ide, 'dEmi')),
      itens: items, totais: { produtos: value(child(icmsTotal, 'vProd')), descontos: value(child(icmsTotal, 'vDesc')), nota: value(child(icmsTotal, 'vNF')) },
      protocoloAutorizacaoNoArquivo: protocolInfo ? value(child(protocolInfo, 'nProt')) : null,
      situacaoInformadaNoArquivo: protocolInfo ? value(child(protocolInfo, 'cStat')) : null,
      avisos: warnings
    };
  }
  function csvCell(value) {
    const raw = value == null ? '' : String(value);
    const safe = /^[\u0000-\u0020]*[=+@\-]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  }
  function toCsv(data) {
    const rows = [['campo', 'valor'], ['chaveAcesso', data.chaveAcesso], ['emitente.nome', data.emitente.nome], ['emitente.documento', data.emitente.documento], ['destinatario.nome', data.destinatario?.nome], ['destinatario.documento', data.destinatario?.documento], ['dataEmissao', data.dataEmissao], ['total.produtos', data.totais.produtos], ['total.descontos', data.totais.descontos], ['total.nota', data.totais.nota]];
    for (const item of data.itens) for (const field of ['numero', 'codigo', 'descricao', 'quantidade', 'unidade', 'valorUnitario', 'valorTotal']) rows.push([`item.${item.numero}.${field}`, item[field]]);
    return '\ufeff' + rows.map((row) => row.map(csvCell).join(';')).join('\r\n');
  }
  function render(data) {
    const rows = [['Chave de acesso', data.chaveAcesso], ['Emitente', data.emitente.nome], ['Documento do emitente', data.emitente.documento], ['Destinatário', data.destinatario?.nome], ['Documento do destinatário', data.destinatario?.documento], ['Data de emissão', data.dataEmissao], ['Total dos produtos', data.totais.produtos], ['Descontos', data.totais.descontos], ['Total da nota', data.totais.nota], ['Protocolo presente no arquivo', data.protocoloAutorizacaoNoArquivo], ['Situação presente no arquivo', data.situacaoInformadaNoArquivo]];
    result.replaceChildren();
    const table = document.createElement('table'); const body = document.createElement('tbody');
    for (const [label, val] of rows) { const tr = document.createElement('tr'); const th = document.createElement('th'); const td = document.createElement('td'); th.scope = 'row'; th.textContent = label; td.textContent = val == null ? 'Não informado no arquivo' : val; tr.append(th, td); body.append(tr); }
    table.append(body); result.append(table);
    const heading = document.createElement('h3'); heading.textContent = `Itens (${data.itens.length})`; result.append(heading);
    if (data.itens.length) { const list = document.createElement('ul'); for (const item of data.itens) { const li = document.createElement('li'); li.textContent = `${item.numero || 'Item'} · ${item.descricao || 'Descrição ausente'} · quantidade ${item.quantidade ?? 'ausente'} ${item.unidade || ''} · total ${item.valorTotal ?? 'ausente'}`; list.append(li); } result.append(list); }
    const warnings = document.createElement('ul'); for (const warning of data.avisos) { const li = document.createElement('li'); li.textContent = warning; warnings.append(li); }
    if (data.avisos.length) { const h = document.createElement('h3'); h.textContent = 'Avisos'; result.append(h, warnings); }
  }
  root.querySelector('#nfe-process').addEventListener('click', async () => {
    result.replaceChildren(); status.textContent = ''; download.disabled = true; record = null;
    const file = input.files?.[0];
    if (!file) { status.textContent = 'Escolha um arquivo XML.'; return; }
    if (file.size > MAX_BYTES) { status.textContent = 'O XML excede o limite de 5 MB.'; return; }
    try { record = parse(decodeXml(await file.arrayBuffer())); render(record); status.textContent = `Leitura concluída localmente. ${record.avisos.length} aviso(s).`; download.disabled = false; }
    catch (error) { status.textContent = error.message || 'Não foi possível ler este XML.'; }
  });
  download.addEventListener('click', () => {
    if (!record) return;
    const format = root.querySelector('#nfe-format').value;
    const blob = new Blob([format === 'csv' ? toCsv(record) : JSON.stringify(record, null, 2)], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `nfe-lida.${format}`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 0);
  });
})();
