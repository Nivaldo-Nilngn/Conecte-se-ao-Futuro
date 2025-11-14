// ========================================
// GOOGLE APPS SCRIPT
// Arquivo de configuração para integração com Google Sheets
// ========================================

// INSTRUÇÕES DE USO:
// 1. Acesse sua planilha do Google Sheets
// 2. Clique em Extensões > Apps Script
// 3. Cole este código no editor
// 4. Execute a função 'initialSetup' uma vez (para configurar) (compat: intialSetup)
// 5. Salve o projeto
// 6. Clique em Implantar > Nova implantação
// 7. Escolha "Aplicativo da Web"
// 8. Configure o acesso como "Qualquer pessoa"
// 9. Copie a URL gerada e cole no arquivo script.js

// IMPORTANTE: Altere o nome da planilha abaixo (nome da ABA, não do arquivo)
var sheetName = 'Conecte-se ao Futuro'
var scriptProp = PropertiesService.getScriptProperties()

function initialSetup() {
  var activeSpreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  scriptProp.setProperty('key', activeSpreadsheet.getId())
  Logger.log('Setup concluído! ID: ' + activeSpreadsheet.getId())
}

// Mantém função antiga para quem já usou (typo backward compatibility)
function intialSetup() { initialSetup(); }

function doPost(e) {
  var lock = LockService.getScriptLock()
  lock.tryLock(10000)
  
  try {
    var raw = {};
    if (e && e.postData && e.postData.contents) {
      try { raw = JSON.parse(e.postData.contents); } catch(err) { raw = {}; }
    }
    var params = e.parameter || {};
    var dados = Object.keys(raw).length ? raw : params;
    Logger.log('Dados recebidos: ' + JSON.stringify(dados))
    
    var doc = SpreadsheetApp.openById(scriptProp.getProperty('key'))
    var sheet = doc.getSheetByName(sheetName)
    
    // Verifica se a planilha existe
    if (!sheet) {
      throw new Error('Planilha "' + sheetName + '" não encontrada!')
    }
    
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    Logger.log('Cabeçalhos encontrados: ' + headers)
    
    var nextRow = sheet.getLastRow() + 1
    
    var newRow = headers.map(function(header) {
      if (/timestamp|data|datahora/i.test(header)) return new Date();
      return dados[header] || dados[normalizarHeader(header)] || '';
    })
    
    Logger.log('Dados a serem inseridos: ' + newRow)
    
    sheet.getRange(nextRow, 1, 1, newRow.length).setValues([newRow])
    
    return respostaJSON({ result: 'success', row: nextRow })
  }
  
  catch (error) {
    Logger.log('ERRO: ' + error.toString())
    return respostaJSON({ result: 'error', error: error.toString() })
  }
  
  finally {
    lock.releaseLock()
  }
}

// Adiciona suporte para GET (mesma lógica do POST)
function doGet(e) { return doPost(e) }

function respostaJSON(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON)
}

function normalizarHeader(h) {
  return h
    .toLowerCase()
    .replace(/\s+/g,'')
    .replace(/[áàãâ]/g,'a')
    .replace(/[éê]/g,'e')
    .replace(/[í]/g,'i')
    .replace(/[óôõ]/g,'o')
    .replace(/[ú]/g,'u')
    .replace(/ç/g,'c');
}

// Função de teste
function testarManualmente() {
  var e = {
    parameter: {
      'nome': 'Teste Silva',
      'email': 'teste@teste.com',
      'telefone': '(11) 99999-9999',
      'cidade': 'São Paulo',
      'estado': 'SP',
      'area': 'Programação',
      'nivel': 'Iniciante'
    }
  }
  
  var resultado = doPost(e)
  Logger.log('Resultado do teste: ' + resultado.getContent())
}

// Função para enviar e-mail de confirmação (OPCIONAL)
function enviarEmailConfirmacao(email, nome) {
  try {
    var assunto = 'Cadastro realizado com sucesso - Conecte-se ao Futuro';
    var corpo = `
      Olá ${nome},
      
      Seu cadastro foi realizado com sucesso no projeto "Conecte-se ao Futuro"!
      
      Em breve você receberá informações sobre cursos gratuitos de informática e oportunidades de capacitação profissional.
      
      Enquanto isso, você já pode começar a explorar as plataformas que disponibilizamos:
      
      - Fundação Bradesco: https://www.ev.org.br/
      - SENAI: https://www.mundosenai.com.br/
      - Coursera: https://www.coursera.org/
      - Google Ateliê Digital: https://atelie.google.com/
      - Microsoft Learn: https://learn.microsoft.com/pt-br/
      
      Atenciosamente,
      Equipe Conecte-se ao Futuro
      Projeto de Extensão I - ADS
    `;
    
    GmailApp.sendEmail(email, assunto, corpo);
    
  } catch (error) {
    Logger.log('Erro ao enviar e-mail: ' + error.toString());
  }
}

// Função para testar a integração
function testarIntegracao() {
  var dadosTeste = {
    dataHora: new Date().toLocaleString('pt-BR'),
    nome: 'Teste da Silva',
    email: 'teste@email.com',
    telefone: '(11) 98765-4321',
    cidade: 'São Paulo',
    estado: 'SP',
    area: 'Programação',
    nivel: 'Iniciante'
  };
  
  var e = {
    postData: {
      contents: JSON.stringify(dadosTeste)
    }
  };
  
  var resultado = doPost(e);
  Logger.log(resultado.getContent());
}

// Função para limpar dados de teste (USE COM CUIDADO!)
function limparDadosTeste() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var lastRow = sheet.getLastRow();
  
  if (lastRow > 1) {
    // Mantém apenas o cabeçalho
    sheet.deleteRows(2, lastRow - 1);
  }
}

// Função para gerar relatório
function gerarRelatorio() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = sheet.getDataRange().getValues();
  
  // Remove o cabeçalho
  data.shift();
  
  var totalCadastros = data.length;
  var areasMaisPopulares = {};
  var estadosMaisAtivos = {};
  
  data.forEach(function(row) {
    // Conta áreas de interesse
    var area = row[6];
    areasMaisPopulares[area] = (areasMaisPopulares[area] || 0) + 1;
    
    // Conta estados
    var estado = row[5];
    estadosMaisAtivos[estado] = (estadosMaisAtivos[estado] || 0) + 1;
  });
  
  Logger.log('===== RELATÓRIO =====');
  Logger.log('Total de Cadastros: ' + totalCadastros);
  Logger.log('\nÁreas Mais Populares:');
  Logger.log(areasMaisPopulares);
  Logger.log('\nEstados Mais Ativos:');
  Logger.log(estadosMaisAtivos);
}
