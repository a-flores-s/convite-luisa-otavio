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
function openImage(src,alt) {
  const img = dialog.querySelector('img'); img.src = src; img.alt = alt;
  if (!dialog.open) dialog.showModal();
}
el('conviteImg').onclick = () => openImage('convite.jpg','Convite ilustrado de Luísa e Otávio');
el('fechar').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function shiftParty(e) {
  if (reduced.matches) return;
  const stream = e.target.closest('section')?.querySelector('.stream');
  if (!stream) return;
  stream.style.setProperty('--dx', ((e.clientX/innerWidth-.5)*22)+'px');
  stream.style.setProperty('--dy', ((e.clientY/innerHeight-.5)*16)+'px');
}
window.addEventListener('pointermove',shiftParty,{passive:true});
window.addEventListener('pointerdown',shiftParty,{passive:true});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('entered'); observer.unobserve(entry.target);
    }
  },{threshold:.08});
  document.querySelectorAll('.band .inner, .encore').forEach(node=>observer.observe(node));
}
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
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',quality).split(',')[1];
}
// A coluna de miniaturas do Apps Script aceita até 49.000 caracteres.
function thumbnail(image) {
  let side = Math.min(640, Math.max(image.naturalWidth, image.naturalHeight));
  while (side > 0) {
    const data = jpeg(image, side, 1);
    if (data.length <= 49000) {
      const scale = side / Math.max(image.naturalWidth, image.naturalHeight);
      return {
        data,
        width: Math.max(1, Math.round(image.naturalWidth * scale)),
        height: Math.max(1, Math.round(image.naturalHeight * scale))
      };
    }
    // Estime a nova área e assegure que cada tentativa diminua a imagem.
    side = Math.min(side - 1, Math.max(1, Math.floor(side * Math.sqrt(49000 / data.length) * .98)));
  }
  throw Error('Não foi possível preparar a miniatura desta foto.');
}
const keyPrefix = 'convite-luisa-otavio:foto:';
let queue = [];
let sending = false;
const sessionPhotos = new Map();
function sessionSecret(id) {
  try { return sessionStorage.getItem(keyPrefix + id) || sessionPhotos.get(id); }
  catch { return sessionPhotos.get(id); }
}
function selectPhotos(files) {
  if (sending) return;
  queue = Array.from(files, file => {
    const row = document.createElement('li');
    row.textContent = file.name + ' · aguardando';
    return {file,row,id:crypto.randomUUID(),secret:crypto.randomUUID(),done:false};
  });
  el('fila').replaceChildren(...queue.map(x => x.row));
  if (queue.length) sendPhotos();
}
el('foto').onchange = () => selectPhotos(el('foto').files);
const drop = el('drop');
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); selectPhotos(e.dataTransfer.files); };
el('fotoForm').onsubmit = e => e.preventDefault();
el('repetir').onclick = sendPhotos;
async function sendPhotos() {
  if (sending) return;
  if (!queue.length) { el('fotoStatus').textContent = 'Escolha pelo menos uma foto.'; return; }
  sending = true;
  const formFoto = el('fotoForm');
  el('repetir').hidden = true;
  const controls = Array.from(formFoto.elements);
  controls.forEach(c => c.disabled = true);
  let failed = false;
  for (const item of queue) {
    if (item.done) continue;
    const {file,id,secret,row} = item;
    const url = URL.createObjectURL(file);
    try {
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 15*1024*1024) throw Error('Escolha JPEG, PNG ou WebP de até 15 MB.');
      row.textContent = file.name + ' · preparando…';
      const img = new Image(); img.src = url; await img.decode();
      sessionPhotos.set(id,secret);
      try { sessionStorage.setItem(keyPrefix + id,secret); } catch {}
      row.textContent = file.name + ' · enviando…';
      const thumb = thumbnail(img);
      await request({acao:'foto',id,segredo:secret,autor:el('fotoNome').value.trim(),imagem:jpeg(img,1400,.78),miniatura:thumb.data});
      item.done = true;
      row.textContent = file.name + ' · publicada ✓ · Miniatura JPEG 100% · ' + thumb.width + ' × ' + thumb.height + ' px';
    } catch (err) { failed = true; row.textContent = file.name + ' · ' + message(err); }
    finally { URL.revokeObjectURL(url); }
  }
  if (!failed) { queue = []; el('foto').value = ''; }
  el('repetir').hidden = !failed;
  el('fotoStatus').textContent = failed ? 'Confira a fila. Você pode tentar novamente as fotos pendentes.' : 'Envio concluído. Use o × no canto da sua foto para apagá-la nesta aba.';
  controls.forEach(c => c.disabled = false);
  sending = false;
  await refreshGallery();
}
// Antecipe a versão maior só para miniaturas visíveis que perdem definição.
const upgrades = new WeakMap();
const waiting = new Set();
let activeUpgrades = 0;
function runUpgrades() {
  while (activeUpgrades < 2 && waiting.size) {
    const img = waiting.values().next().value;
    waiting.delete(img);
    if (!img.isConnected) continue;
    activeUpgrades++;
    upgrades.get(img)().catch(() => {}).finally(() => { activeUpgrades--; runUpgrades(); });
  }
}
const visibility = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) { waiting.delete(target); continue; }
    const needed = Math.ceil(target.clientWidth * (window.devicePixelRatio || 1));
    if (Math.min(target.naturalWidth,target.naturalHeight) < needed) waiting.add(target);
  }
  runUpgrades();
}, {rootMargin:'100px'}) : null;
let cursor = 0;
let galleryVersion = 0;
function refreshGallery() {
  visibility?.disconnect(); waiting.clear();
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
      const card = document.createElement('div');
      const zoom = document.createElement('button'); zoom.type = 'button'; zoom.className = 'photo-thumb';
      zoom.setAttribute('aria-label','Ampliar foto' + (photo.autor ? ' de ' + photo.autor : ''));
      let fullImage;
      function loadFullImage() {
        if (!fullImage) {
          fullImage = request({acao:'ampliar',id:photo.id}).then(full => {
            img.src = 'data:image/jpeg;base64,' + full.imagem;
            visibility?.unobserve(img);
            return img.src;
          }).catch(err => { fullImage = null; throw err; });
        }
        return fullImage;
      }
      if (photo.ampliavel && visibility) {
        upgrades.set(img,loadFullImage);
        img.addEventListener('load',() => visibility.observe(img),{once:true});
      }
      zoom.onclick = async () => {
        openImage(img.src,img.alt);
        if (!photo.ampliavel) return;
        const dialogImage = dialog.querySelector('img');
        const preview = img.src;
        try {
          const src = await loadFullImage();
          if (dialog.open && dialogImage.src === preview) dialogImage.src = src;
        } catch {} // A miniatura continua disponível se a conexão falhar.
      };
      zoom.append(img); card.append(zoom);
      if (photo.autor) { const legend = document.createElement('p'); legend.textContent=photo.autor; card.append(legend); } el('mural').append(card);
      const secret = sessionSecret(photo.id);
      if (secret) {
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'apagar-foto'; btn.textContent = '×';
        btn.setAttribute('aria-label','Apagar minha foto'); btn.title = 'Apagar minha foto';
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

// Fotos escolhidas pela família podem ser adicionadas em config.js.
for (const src of window.FOTOS_DA_FAMILIA || []) {
  const img = new Image();
  img.alt = 'Foto da família de Luísa e Otávio';
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'photo-thumb';
  button.setAttribute('aria-label','Ampliar foto da família');
  button.onclick = () => openImage(src,img.alt);
  img.onload = () => { el('albumFamilia').hidden = false; };
  img.onerror = () => button.remove();
  button.append(img); el('albumFamilia').append(button);
  img.src = src;
}

async function removePhoto(id, segredo) {
  if (!confirm('Apagar esta foto do mural e da pasta da festa?')) return;
  try {
    await request({acao:'apagar',id,segredo});
    sessionPhotos.delete(id);
    try { sessionStorage.removeItem(keyPrefix + id); } catch {}
    el('excluirStatus').textContent = 'Foto apagada.';
    await refreshGallery();
  } catch (err) { el('excluirStatus').textContent = message(err); }
}
