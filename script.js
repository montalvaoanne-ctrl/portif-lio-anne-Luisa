const ORIGINAL = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
const SENHA_HASH = 'c7b04f109193046880969fa6a63bd1a25ac0ed46828c3d39d7f172a702d95106';
const VITRINE = ['Logos', 'Jogos', 'Artes', 'Posts', 'Vídeos', 'Sites'];
const LISTAS = ['Cursos', 'Formações', 'Artigos', 'Parcerias'];
let dados = JSON.parse(document.getElementById('dados').textContent), editando = null, logado = false;
const $ = s => document.querySelector(s);
function el(tag, props = {}, ...filhos) { const e = Object.assign(document.createElement(tag), props); e.append(...filhos.filter(Boolean)); return e }
const slug = c => c.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
const foto = i => i.foto ? el('img', { src: i.foto, alt: i.titulo, loading: 'lazy' }) : el('div', { className: 'sem', textContent: i.titulo });
const card = i => el('button', { className: 'card', onclick: () => abrir(i) }, foto(i), el('h3', { textContent: i.titulo }), el('p', { textContent: i.resumo }));

function abrir(i) {
  const d = $('#ver');
  const yt = (i.link || '').match(/(?:youtu\.be\/|[?&]v=|shorts\/)([\w-]{11})/);
  const link = /^https?:\/\//.test(i.link) && el('a', { href: i.link, target: '_blank', rel: 'noopener', textContent: 'Abrir projeto' });
  d.replaceChildren(...[el('button', { className: 'btn sec', textContent: 'Fechar', onclick: () => d.close() }), el('h2', { textContent: i.titulo }),
  yt ? el('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + yt[1], allowFullscreen: true, title: i.titulo }) : i.foto && foto(i),
  el('p', { textContent: i.texto || i.resumo }), i.anexo && el('p', {}, el('a', { href: i.anexo, download: i.anexoNome, textContent: 'Baixar ' + i.anexoNome })), i.coment && el('blockquote', { textContent: i.coment }), link].filter(Boolean));
  d.onclose = () => d.replaceChildren();
  d.showModal();
}
function vitrine(nome, itens) {
  const t = el('div', { className: 'trilho' }, ...itens.map(card));
  const seta = (s, d, r) => el('button', { className: 'seta', textContent: s, ariaLabel: r, onclick: () => t.scrollBy({ left: d * t.clientWidth, behavior: 'smooth' }) });
  return el('div', { className: 'faixa' }, seta('‹', -1, 'Anterior'), t, seta('›', 1, 'Próximo'));
}
function render() {
  $('#textoSobre').textContent = dados.sobre;
  const menu = [], secoes = [];
  const add = (nome, corpo) => { menu.push(el('a', { href: '#' + slug(nome), textContent: nome })); secoes.push(el('section', { id: slug(nome) }, el('h2', { textContent: nome }), ...corpo)) };
  const dest = dados.itens.filter(i => i.estrela);
  if (dest.length) add('Destaques', [vitrine('Destaques', dest)]);
  for (const c of [...VITRINE, ...LISTAS]) {
    const itens = dados.itens.filter(i => i.cat === c);
    const vazio = el('p', { className: 'vazio', textContent: 'Em breve.' });
    if (!itens.length) add(c, [vazio]);
    else if (VITRINE.includes(c)) add(c, [vitrine(c, itens)]);
    else add(c, itens.map(i => el('div', { className: 'linha' }, el('h3', { textContent: i.titulo }), el('p', { textContent: i.resumo }), el('button', { className: 'btn sec', textContent: 'Ver detalhes', onclick: () => abrir(i) }))));
  }
  $('#menu').replaceChildren(...menu); $('#secoes').replaceChildren(...secoes);
  $('#lista').replaceChildren(...dados.itens.map(i => {
    const b = (t, r, f) => el('button', { className: 'btn sec', textContent: t, ariaLabel: r, onclick: f });
    return el('div', { className: 'item' }, el('span', { textContent: i.titulo + ' (' + i.cat + ')' }),
      b(i.estrela ? '★' : '☆', 'Destacar', () => { i.estrela = !i.estrela; salvar() }),
      b('Editar', 'Editar', () => editar(i)),
      b('🗑', 'Excluir', () => { if (confirm('Excluir "' + i.titulo + '"?')) { dados.itens = dados.itens.filter(x => x !== i); form.reset(); salvar() } }));
  }));
}
// rascunho no navegador (IndexedDB aguenta fotos)
function banco(modo, acao) { return new Promise((ok, no) => { const r = indexedDB.open('portfolio', 1); r.onupgradeneeded = () => r.result.createObjectStore('r'); r.onerror = no; r.onsuccess = () => { const q = acao(r.result.transaction('r', modo).objectStore('r')); q.onsuccess = () => ok(q.result); q.onerror = no } }) }
async function salvar() {
  dados.rev = Date.now(); render();
  try { await banco('readwrite', s => s.put(dados, 'd')); $('#aviso').textContent = 'Rascunho salvo. Clique em Publicar no site para o público ver.' }
  catch { $('#aviso').textContent = 'Não foi possível salvar o rascunho. Baixe o site antes de fechar a página.' }
}
const form = $('#form');
[...VITRINE, ...LISTAS].forEach(c => form.cat.append(el('option', { textContent: c })));
function editar(i) { form.reset(); editando = i; for (const k of ['cat', 'titulo', 'resumo', 'texto', 'coment', 'link']) form.elements[k].value = i[k] || ''; form.estrela.checked = i.estrela; $('#tituloForm').textContent = 'Editar item'; form.scrollIntoView() }
form.onreset = () => { editando = null; $('#tituloForm').textContent = 'Adicionar item' };
async function reduzir(arq) {
  const img = await createImageBitmap(arq), k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = el('canvas', { width: img.width * k, height: img.height * k }), x = c.getContext('2d');
  x.drawImage(img, 0, 0, c.width, c.height);
  let u = c.toDataURL('image/webp', .82);
  if (!u.startsWith('data:image/webp')) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', .85) }
  return u;
}
form.onsubmit = async e => {
  e.preventDefault();
  const i = { ...editando };
  for (const k of ['cat', 'titulo', 'resumo', 'texto', 'coment', 'link']) i[k] = form.elements[k].value.trim();
  i.estrela = form.estrela.checked;
  try { if (form.foto.files[0]) i.foto = await reduzir(form.foto.files[0]) } catch { alert('Não consegui ler essa imagem. Use JPG ou PNG.'); return }
  const a = form.anexo.files[0];
  if (a) {
    if (a.size > 5 * 1024 * 1024) { alert('O arquivo passa de 5 MB. Coloque no Google Drive e cole o link no campo Link.'); return }
    i.anexo = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(a) }); i.anexoNome = a.name;
  }
  if (editando) dados.itens[dados.itens.indexOf(editando)] = i; else dados.itens.push(i);
  form.reset(); salvar();
};
$('#editSobre').onchange = e => { dados.sobre = e.target.value; salvar() };

const pedirLogin = () => logado ? $('#admin').scrollIntoView() : $('#login').showModal();
$('#entrar').onclick = pedirLogin;
$('#formSenha').onsubmit = async e => {
  e.preventDefault();
  await carregado;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode($('#senha').value));
  if ([...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('') !== SENHA_HASH) { $('#erro').textContent = 'Senha incorreta.'; return }
  try { const r = await banco('readonly', s => s.get('d')); if (r && r.rev > dados.rev) dados = r } catch { }
  logado = true; $('#senha').value = ''; $('#erro').textContent = ''; $('#login').close();
  $('#admin').hidden = false; $('#editSobre').value = dados.sobre; render(); $('#admin').scrollIntoView();
};
$('#sair').onclick = () => { try { localStorage.removeItem('gh') } catch { } location.reload() };
$('#baixar').onclick = () => {
  dados.sobre = $('#editSobre').value;
  const doc = new DOMParser().parseFromString(ORIGINAL, 'text/html');
  doc.getElementById('dados').textContent = JSON.stringify(dados).replace(/</g, '\\u003c');
  const url = URL.createObjectURL(new Blob(['<!DOCTYPE html>\n' + doc.documentElement.outerHTML], { type: 'text/html' }));
  el('a', { href: url, download: 'index.html' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
// banco de dados: arquivo dados.json no repositório
const API = 'https://api.github.com/repos/montalvaoanne-ctrl/portif-lio-anne-montalvao-/contents/dados.json';
let leituraOk = false;
const carregado = (async () => {
  try {
    const r = await fetch('dados.json', { cache: 'no-store' });
    if (r.ok) { const d = await r.json(); if (d.rev >= dados.rev) dados = d }
    leituraOk = r.ok || r.status === 404;
  } catch { }
})();
try { $('#token').value = localStorage.getItem('gh') || '' } catch { }
$('#publicar').onclick = async () => {
  const aviso = t => $('#aviso').textContent = t, token = $('#token').value.trim(), botao = $('#publicar');
  if (!token) return aviso('Cole a chave do GitHub antes de publicar.');
  if (!leituraOk) return aviso('Não consegui ler os dados publicados. Recarregue a página e tente de novo.');
  botao.disabled = true; aviso('Publicando…');
  try {
    dados.sobre = $('#editSobre').value; dados.rev = Date.now();
    const h = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    const atual = await fetch(API, { headers: h, cache: 'no-store' });
    if (!atual.ok && atual.status !== 404) throw atual.status;
    const sha = atual.ok ? (await atual.json()).sha : undefined;
    const content = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = no; f.readAsDataURL(new Blob([JSON.stringify(dados)])) });
    const r = await fetch(API, { method: 'PUT', headers: h, body: JSON.stringify({ message: 'Atualiza portfólio', content, sha }) });
    if (!r.ok) throw r.status;
    try { localStorage.setItem('gh', token) } catch { }
    aviso('Publicado! O site atualiza em alguns minutos.');
  } catch (e) { aviso('Não foi possível publicar' + (typeof e === 'number' ? ' (erro ' + e + ')' : '') + '. Confira a chave e a internet.') }
  botao.disabled = false;
};
carregado.then(render);
