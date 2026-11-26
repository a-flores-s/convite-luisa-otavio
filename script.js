/* ==========================================================
   CONFIGURAÇÕES – edite aqui se precisar
   ========================================================== */
const CONFIG = {
  // Data/hora da festa (10/01/2027, domingo, 12h – horário de Brasília)
  dataFesta: new Date('2027-01-10T12:00:00-03:00'),

  // WhatsApp que receberá as confirmações, com DDI+DDD, só números.
  // Exemplo: '5562999999999'. Se deixar vazio, o WhatsApp abre
  // e a pessoa escolhe para quem enviar.
  whatsapp: '',

  anfitrioes: 'Luísa e Otávio',
  local: 'Girolelê',
  dataTexto: '10/01/2027'
};

/* ---------- Contagem regressiva ---------- */
const el = id => document.getElementById(id);

function atualizarContagem() {
  let diff = CONFIG.dataFesta - new Date();
  if (diff <= 0) {
    el('contagem').innerHTML = '<div style="min-width:auto;padding:14px 22px"><b>🎉 É hoje! 🎉</b></div>';
    return clearInterval(timer);
  }
  const s = Math.floor(diff / 1000);
  el('cd-dias').textContent  = Math.floor(s / 86400);
  el('cd-horas').textContent = String(Math.floor(s % 86400 / 3600)).padStart(2, '0');
  el('cd-min').textContent   = String(Math.floor(s % 3600 / 60)).padStart(2, '0');
  el('cd-seg').textContent   = String(s % 60).padStart(2, '0');
}
const timer = setInterval(atualizarContagem, 1000);
atualizarContagem();

/* ---------- Lightbox do convite ---------- */
const lb = el('lightbox');
el('conviteImg').addEventListener('click', () => lb.hidden = false);
el('fechar').addEventListener('click', () => lb.hidden = true);
lb.addEventListener('click', e => { if (e.target === lb) lb.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });

/* ---------- Confirmação de presença ---------- */
const form = el('rsvpForm');
const qtds = el('qtds');

form.addEventListener('change', () => {
  const v = form.presenca.value;
  qtds.style.display = v === 'nao' ? 'none' : '';
});

function linkWhatsApp(texto) {
  const base = CONFIG.whatsapp ? `https://wa.me/${CONFIG.whatsapp}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(texto)}`;
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const erro = el('erro');
  const presenca = form.presenca.value;
  const nome = form.nome.value.trim();

  if (!presenca) { erro.textContent = 'Por favor, diga se você consegue vir.'; erro.hidden = false; return; }
  if (!nome)     { erro.textContent = 'Por favor, escreva seu nome.';          erro.hidden = false; return; }
  erro.hidden = true;

  let msg;
  if (presenca === 'sim') {
    msg = `🎉 Confirmação de presença – Aniversário ${CONFIG.anfitrioes} (${CONFIG.dataTexto})\n` +
          `Nome: ${nome}\nAdultos: ${form.adultos.value}\nCrianças: ${form.criancas.value}`;
  } else {
    msg = `😢 Não vou conseguir ir ao aniversário ${CONFIG.anfitrioes} (${CONFIG.dataTexto}).\nNome: ${nome}`;
  }

  const url = linkWhatsApp(msg);
  el('linkZap').href = url;
  el('linkZapNao').href = url;

  form.hidden = true;
  el(presenca === 'sim' ? 'respSim' : 'respNao').hidden = false;
  el('rsvp').scrollIntoView({ behavior: 'smooth', block: 'center' });

  window.open(url, '_blank', 'noopener');
});
