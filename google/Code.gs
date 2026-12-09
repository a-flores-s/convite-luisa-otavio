// Execute prepararConvite uma vez no projeto vinculado à sua planilha.
function prepararConvite() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('PLANILHA', planilha.getId());
  if (!props.getProperty('CHAVE_FAMILIA')) props.setProperty('CHAVE_FAMILIA',Utilities.getUuid() + Utilities.getUuid());
  if (!props.getProperty('PASTA')) {
    props.setProperty('PASTA', DriveApp.createFolder('Fotos — Luísa e Otávio').getId());
  }
  criarAba(planilha, 'Presenças', ['Envio', 'Recebido em', 'Resposta', 'Responsável pela resposta', 'Participante', 'Categoria']);
  criarAba(planilha, 'Fotos', ['Envio', 'Recebida em', 'Arquivo no Drive', 'Estado', 'Miniatura', 'Verificador', 'ID no Drive','Enviada por']);
}

function criarAba(planilha, nome, cabecalho) {
  const aba = planilha.getSheetByName(nome) || planilha.insertSheet(nome);
  if (!aba.getLastRow()) {
    aba.appendRow(cabecalho);
    aba.setFrozenRows(1);
    if (nome === 'Fotos') aba.hideColumns(5,3);
  }
}

function doPost(e) {
  let result;
  try {
    if (e.postData.contents.length > 3200000) throw Error('limite');
    const data = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const ss = SpreadsheetApp.openById(props.getProperty('PLANILHA'));
    if (data.acao === 'mural') {
      result = mural(ss.getSheetByName('Fotos'), data.cursor);
    } else if (data.acao === 'ampliar') {
      if (typeof data.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(data.id)) throw Error('foto');
      const fotos = ss.getSheetByName('Fotos');
      const alvo = recebido(fotos,data.id);
      if (!alvo) throw Error('foto');
      const linha = fotos.getRange(alvo.getRow(),4,1,4).getValues()[0];
      if (linha[0] !== 'Publicada') throw Error('foto');
      result = {imagem:Utilities.base64Encode(DriveApp.getFileById(linha[3]).getBlob().getBytes())};
    } else {
      if (!/^[a-f0-9-]{36}$/i.test(data.id) || !['presenca','foto','apagar','familia'].includes(data.acao)) throw Error('envio');
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        if (data.acao === 'presenca') salvarPresenca(ss.getSheetByName('Presenças'), data);
        else if (data.acao === 'familia') {
          const chave = props.getProperty('CHAVE_FAMILIA');
          if (!chave || data.chave !== chave) throw Error('acesso');
          const fotos = ss.getSheetByName('Fotos');
          const alvo = recebido(fotos,data.id);
          if (!alvo) throw Error('foto');
          excluirLinha(fotos,alvo.getRow());
        } else if (data.acao === 'apagar') apagarDoConvidado(ss.getSheetByName('Fotos'), data);
        else salvarFoto(ss.getSheetByName('Fotos'), data, props.getProperty('PASTA'));
        SpreadsheetApp.flush();
        result = {};
      } finally { lock.releaseLock(); }
    }
    result.ok = true;
  } catch (err) {
    console.warn(String(err));
    result = {ok:false,error:'Não foi possível concluir o pedido. Confira os dados e tente de novo.'};
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function recebido(aba, id) {
  const n = aba.getLastRow()-1;
  return n > 0 && aba.getRange(2,1,n,1).createTextFinder(id).matchEntireCell(true).findNext();
}

function nomeSeguro(valor) {
  if (typeof valor !== 'string' || !valor.trim() || valor.length > 100) throw Error('nome');
  const texto = valor.trim();
  return /^[=+@-]/.test(texto) ? "'" + texto : texto;
}

function salvarPresenca(aba, data) {
  if (recebido(aba,data.id)) return;
  const nome = nomeSeguro(data.nome);
  const grupo = data.pessoas;
  if (typeof data.vai !== 'boolean' || !Array.isArray(grupo) || grupo.length > 100 || data.vai !== Boolean(grupo.length)) throw Error('grupo');
  const agora = new Date();
  const linhas = data.vai ? grupo.map(p => {
    if (!['Adulto','Criança'].includes(p.tipo)) throw Error('tipo');
    return [data.id, agora, 'Sim', nome, nomeSeguro(p.nome), p.tipo];
  }) : [[data.id, agora, 'Não', nome, '', '']];
  aba.getRange(aba.getLastRow()+1,1,linhas.length,6).setValues(linhas);
}

function jpegValido(valor, limite) {
  if (typeof valor !== 'string' || valor.length > limite || !valor.startsWith('/9j/') || !/^[A-Za-z0-9+/]+={0,2}$/.test(valor)) throw Error('jpeg');
}

function salvarFoto(aba, data, pastaId) {
  const hash = verificador(data.segredo);
  const existente = recebido(aba,data.id);
  if (existente) {
    const linha = existente.getRow();
    if (aba.getRange(linha,6).getValue() !== hash || aba.getRange(linha,4).getValue() !== 'Publicada') throw Error('envio antigo');
    return;
  }
  jpegValido(data.imagem,3100000);
  jpegValido(data.miniatura,49000);
  const pasta = DriveApp.getFolderById(pastaId);
  const nome = data.id + '.jpg';
  const anterior = pasta.getFilesByName(nome);
  const foto = anterior.hasNext() ? anterior.next() : pasta.createFile(Utilities.newBlob(Utilities.base64Decode(data.imagem),'image/jpeg',nome));
  const autor = typeof data.autor === 'string' ? data.autor.trim().slice(0,80) : '';
  if (!aba.getRange(1,8).getValue()) aba.getRange(1,8).setValue('Enviada por');
  aba.appendRow([data.id,new Date(),foto.getUrl(),'Publicada',data.miniatura,hash,foto.getId(),autor ? nomeSeguro(autor) : '']);
}

function mural(aba, cursor) {
  if (!Number.isInteger(cursor) || cursor < 0) throw Error('página');
  const fim = Math.min(cursor || aba.getLastRow(), aba.getLastRow());
  const fotos = [];
  if (fim < 2) return {fotos,proximo:0};
  const estados = aba.getRange(2,4,fim-1,1).getDisplayValues();
  let linha = fim;
  while (linha >= 2 && fotos.length < 10) {
    if (estados[linha-2][0] === 'Publicada') {
      const valores = aba.getRange(linha,1,1,8).getValues()[0];
      if (valores[3] === 'Publicada') fotos.push({id:valores[0],miniatura:valores[4], autor:valores[7] || '', ampliavel:true});
    }
    linha--;
  }
  while (linha >= 2 && estados[linha-2][0].trim().toLowerCase() !== 'publicada') linha--;
  return {fotos,proximo:linha >= 2 ? linha : 0};
}

function verificador(segredo) {
  if (typeof segredo !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(segredo)) throw Error('código');
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, segredo));
}

function apagarDoConvidado(aba, data) {
  const hash = verificador(data.segredo);
  const celula = recebido(aba,data.id);
  if (!celula || aba.getRange(celula.getRow(),6).getValue() !== hash) throw Error('código inválido');
  excluirLinha(aba,celula.getRow());
}

function excluirLinha(aba,linha) {
  const dados = aba.getRange(linha,3,1,5).getValues()[0];
  if (dados[1] === 'Apagada') return;
  DriveApp.getFileById(dados[4]).setTrashed(true);
  aba.getRange(linha,3,1,5).setValues([['','Apagada','',dados[3],'']]);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Convite').addItem('Apagar foto selecionada','apagarFotoDaFamilia').addToUi();
}

function apagarFotoDaFamilia() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const aba = ss.getActiveSheet();
  const linha = aba.getActiveCell().getRow();
  const ui = SpreadsheetApp.getUi();
  if (aba.getName() !== 'Fotos' || linha < 2 || linha > aba.getLastRow()) { ui.alert('Selecione uma foto na aba Fotos.'); return; }
  const id = aba.getRange(linha,1).getValue();
  if (ui.alert('Apagar esta foto do mural e mover o arquivo para a lixeira?',ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const props = PropertiesService.getScriptProperties();
  const resposta = UrlFetchApp.fetch(ScriptApp.getService().getUrl(), {
    method:'post', contentType:'text/plain',
    payload:JSON.stringify({acao:'familia',id:id,chave:props.getProperty('CHAVE_FAMILIA')})
  });
  if (!JSON.parse(resposta.getContentText()).ok) throw Error('A foto não pôde ser apagada.');
  ui.alert('Foto apagada.');
}
