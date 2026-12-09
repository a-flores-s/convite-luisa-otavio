const el = id => document.getElementById(id);

function atualizarContagem() {
  let diff = new Date("2027-01-10T12:00:00-03:00") - new Date();
  if (diff <= 0) {
    el('contagem').innerHTML = '<div style="min-width:auto;padding:14px 22px"><b>🎉 Chegou o dia da festa!</b></div>';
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

const dialog = el('lightbox');
el('conviteImg').onclick = () => dialog.showModal();
el('fechar').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };

const party = document.querySelector('.party');
for (let i = 0; i < 20; i++) {
  const icon = document.createElement('i');
  if (i % 3 === 0) icon.append(document.createElement('b'));
  icon.style.left = ((i * 37 + 2) % 100) + '%';
  icon.style.top = ((i * 23 + 4) % 99) + '%';
  icon.style.animationDelay = -i + 's';
  party.append(icon);
}
function shiftParty(e) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  party.style.setProperty('--dx', (e.clientX / innerWidth - .5) * 24 + 'px');
  party.style.setProperty('--dy', (e.clientY / innerHeight - .5) * 24 + 'px');
}
window.addEventListener('pointermove', shiftParty, {passive:true});
window.addEventListener('pointerdown', shiftParty, {passive:true});

async function request(data) {
  if (!window.CONVITE_API) throw new Error('O envio ainda não está disponível. Avise a família para ativar o convite.');
  const response = await fetch(window.CONVITE_API, {
    method:'POST', body:JSON.stringify(data), signal:AbortSignal.timeout(90000)
  });
  if (!response.ok) throw new Error('Serviço indisponível.');
  const result = await response.json();
  if (!result.ok) throw new Error(result.error || 'Não foi possível concluir o envio.');
  return result;
}
function message(error) {
  return ['TypeError','SyntaxError','TimeoutError','AbortError'].includes(error.name)
    ? 'Não foi possível confirmar o envio. Confira a conexão e tente de novo.' : error.message;
}
const form = el('rsvpForm');
const types = [['adultos','adulto'],['criancas','criança']];
const savedNames = {adultos:[], criancas:[]};
function renderNames() {
  for (const input of el('nomes').querySelectorAll('input')) savedNames[input.dataset.type][input.dataset.index] = input.value;
  el('nomes').replaceChildren();
  for (const [type,label] of types) {
    const count = el(type).valueAsNumber;
    if (!Number.isInteger(count) || count > 50) continue;
    for (let i = 0; i < count; i++) {
      const field = document.createElement('label');
      field.textContent = 'Nome do participante (' + label + ' ' + (i+1) + ')';
      const input = document.createElement('input');
      Object.assign(input, {required:true, maxLength:100, value:savedNames[type][i] || ''});
      Object.assign(input.dataset, {type,index:i});
      field.append(input);
      el('nomes').append(field);
    }
  }
}
for (const [type] of types) el(type).oninput = renderNames;
form.addEventListener('change', e => {
  if (e.target.name !== 'presenca') return;
  el('campos').hidden = false;
  const absent = form.elements.presenca.value === 'nao';
  el('grupo').hidden = absent;
  renderNames();
  for (const input of el('grupo').querySelectorAll('input')) input.disabled = absent;
  el('resposta').textContent = '';
});
let lastPayload = '', responseId;
form.onsubmit = async e => {
  e.preventDefault();
  const yes = form.elements.presenca.value === 'sim';
  const people = yes ? Array.from(el('nomes').querySelectorAll('input'), input => ({
    tipo:input.dataset.type === 'adultos' ? 'Adulto' : 'Criança', nome:input.value.trim()
  })) : [];
  const data = {acao:'presenca', nome:el('nome').value.trim(), vai:yes, pessoas:people};
  if (!data.nome || (yes && !people.length) || people.some(p => !p.nome)) {
    el('resposta').textContent = 'Preencha os nomes e inclua ao menos uma pessoa para confirmar.'; return;
  }
  const signature = JSON.stringify(data);
  if (signature !== lastPayload) { responseId = crypto.randomUUID(); lastPayload = signature; }
  const controls = [...form.elements].filter(x => !x.disabled);
  controls.forEach(x => x.disabled = true);
  el('resposta').textContent = 'Enviando resposta…';
  try {
    await request({...data,id:responseId});
    form.hidden = true;
    el('resposta').textContent = yes ? 'Presença confirmada! Até dia 10 no Girolelê.' : 'Obrigado por avisar. Vamos sentir sua falta!';
  } catch (err) { el('resposta').textContent = message(err); }
  finally { controls.forEach(x => x.disabled = false); }
};
function jpeg(image, side, quality) {
  const scale = Math.min(1,side / Math.max(image.naturalWidth,image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height = Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',quality).split(',')[1];
}
const keyPrefix = 'convite-luisa-otavio:foto:';
let photoId, photoSecret;
el('foto').onchange = () => { photoId = crypto.randomUUID(); photoSecret = crypto.randomUUID(); };
el('fotoForm').onsubmit = async e => {
  e.preventDefault();
  const photo = el('foto').files[0];
  const status = el('fotoStatus');
  if (!photo || !['image/jpeg','image/png','image/webp'].includes(photo.type) || photo.size > 15*1024*1024) {
    status.textContent = 'Escolha uma imagem JPEG, PNG ou WebP de até 15 MB.'; return;
  }
  const button = e.target.querySelector('button');
  button.disabled = el('foto').disabled = true;
  status.textContent = 'Preparando e enviando a foto…';
  const url = URL.createObjectURL(photo);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const code = photoId + '.' + photoSecret;
    try { localStorage.setItem(keyPrefix + photoId, photoSecret); } catch {}
    await request({acao:'foto', id:photoId, segredo:photoSecret, imagem:jpeg(img,1400,.78), miniatura:jpeg(img,220,.60)});
    e.target.reset(); status.textContent = 'Foto publicada! Guarde o código abaixo para apagá-la em outro aparelho.';
    el('recibo').hidden = false; el('codigoFoto').value = code;
    await refreshGallery();
  } catch (err) { status.textContent = message(err); }
  finally { URL.revokeObjectURL(url); button.disabled = el('foto').disabled = false; }
};
let cursor = 0;
let galleryVersion = 0;
function refreshGallery() {
  galleryVersion++; cursor = 0; el('mural').replaceChildren(); return loadGallery();
}
async function loadGallery() {
  const version = galleryVersion;
  el('mais').disabled = true;
  try {
    const result = await request({acao:'mural',cursor});
    if (version !== galleryVersion) return;
    for (const photo of result.fotos) {
      const img = new Image(); img.alt = 'Lembrança compartilhada com a família'; img.loading = 'lazy';
      img.src = 'data:image/jpeg;base64,' + photo.miniatura;
      const card = document.createElement('div'); card.append(img); el('mural').append(card);
      let secret; try { secret = localStorage.getItem(keyPrefix + photo.id); } catch {}
      if (secret) {
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'plain'; btn.textContent = 'Apagar minha foto';
        btn.onclick = () => removePhoto(photo.id,secret); card.append(btn);
      }
    }
    cursor = result.proximo;
    el('mais').hidden = !cursor;
    el('mais').textContent = 'Ver mais fotos';
    el('muralStatus').textContent = el('mural').childElementCount ? '' : 'O mural espera a primeira foto!';
  } catch {
    if (version !== galleryVersion) return;
    el('muralStatus').textContent = 'O mural está indisponível no momento.';
    el('mais').hidden = false; el('mais').textContent = 'Tentar carregar fotos';
  } finally { if (version === galleryVersion) el('mais').disabled = false; }
}
el('mais').onclick = loadGallery;
loadGallery();

async function removePhoto(id, segredo) {
  if (!confirm('Apagar esta foto do mural e da pasta da festa?')) return;
  try {
    await request({acao:'apagar',id,segredo});
    try { localStorage.removeItem(keyPrefix + id); } catch {}
    if (el('codigoFoto').value.startsWith(id + '.')) el('recibo').hidden = true;
    el('excluirForm').reset();
    el('excluirStatus').textContent = 'Foto apagada.';
    await refreshGallery();
  } catch (err) { el('excluirStatus').textContent = message(err); }
}
el('excluirForm').onsubmit = e => {
  e.preventDefault();
  const parts = el('codigoExcluir').value.trim().split('.');
  if (parts.length !== 2) { el('excluirStatus').textContent = 'Confira o código completo da foto.'; return; }
  removePhoto(parts[0],parts[1]);
};
el('copiar').onclick = async () => {
  try { await navigator.clipboard.writeText(el('codigoFoto').value); el('fotoStatus').textContent = 'Código copiado. Guarde-o em particular.'; }
  catch { el('codigoFoto').select(); }
};
