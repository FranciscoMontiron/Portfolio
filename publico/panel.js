(() => {
  const grafico = document.querySelector('.grafico');
  if (grafico) {
    const lectura = document.querySelector('.lectura');
    grafico.addEventListener('pointerover', (ev) => { const d = ev.target.closest('[data-lectura]'); if (d) lectura.textContent = d.dataset.lectura; });
    grafico.addEventListener('pointerleave', () => { lectura.textContent = lectura.dataset.pico; });
  }
  for (const f of document.querySelectorAll('[data-confirmar]')) f.addEventListener('submit', (ev) => { if (!confirm(f.dataset.confirmar)) ev.preventDefault(); });

  const datos = document.getElementById('datos');
  if (!datos) return;
  let trabajos = JSON.parse(datos.textContent), abierto = 0, sucio = false;
  const $ = (id) => document.getElementById(id);
  const lista = $('trabajos'), titulo = $('titulo'), texto = $('texto'), visible = $('visible'), muestra = $('muestra'), estado = $('estado'), publicar = $('publicar');
  const flecha = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 15V4M4 9l5-5 5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const crear = (etiqueta, props) => Object.assign(document.createElement(etiqueta), props);

  function dibujarLista() {
    lista.replaceChildren(...trabajos.map((t, i) => {
      const fila = crear('div', { className: 'trabajo' + (i === abierto ? ' abierto' : '') });
      const abrir = crear('button', { type: 'button', className: 'abrir', onclick: () => { abierto = i; dibujar(); } });
      abrir.setAttribute('aria-pressed', String(i === abierto));
      abrir.append(crear('strong', { textContent: t.titulo || 'Sin título' }), crear('span', { textContent: t.visible ? 'Visible' : 'Oculto', className: t.visible ? 'si' : '' }));
      const subir = crear('button', { type: 'button', className: 'subir', innerHTML: flecha, disabled: i === 0, onclick: () => {
        const abiertoAhora = trabajos[abierto];
        [trabajos[i - 1], trabajos[i]] = [trabajos[i], trabajos[i - 1]];
        abierto = trabajos.indexOf(abiertoAhora);
        cambio();
        lista.children[i - 1].querySelector(i > 1 ? '.subir' : '.abrir').focus();
      } });
      subir.setAttribute('aria-label', 'Subir ' + t.titulo);
      fila.append(abrir, subir);
      return fila;
    }));
  }
  function dibujarMuestra() {
    const t = trabajos[abierto], foto = muestra.querySelector('img');
    muestra.className = t.fondo + (t.visible ? '' : ' oculto');
    muestra.querySelector('strong').textContent = t.titulo;
    muestra.querySelector('p').textContent = t.texto;
    foto.hidden = !t.imagen;
    if (t.imagen) foto.src = t.imagen;
    visible.setAttribute('aria-checked', String(t.visible));
  }
  function dibujar() {
    titulo.value = trabajos[abierto].titulo;
    texto.value = trabajos[abierto].texto;
    dibujarLista(); dibujarMuestra();
  }
  function cambio() {
    sucio = true;
    estado.textContent = 'Cambios sin publicar';
    publicar.disabled = false;
    dibujarLista(); dibujarMuestra();
  }
  titulo.addEventListener('input', () => { trabajos[abierto].titulo = titulo.value; cambio(); });
  texto.addEventListener('input', () => { trabajos[abierto].texto = texto.value; cambio(); });
  visible.addEventListener('click', () => { trabajos[abierto].visible = !trabajos[abierto].visible; cambio(); });
  publicar.addEventListener('click', async () => {
    const sinTitulo = trabajos.findIndex((t) => !t.titulo.trim());
    if (sinTitulo >= 0) { abierto = sinTitulo; dibujar(); estado.textContent = 'Falta un título'; titulo.focus(); return; }
    publicar.disabled = true;
    estado.textContent = 'Publicando…';
    try {
      const enviados = JSON.stringify(trabajos);
      const r = await fetch('/panel/trabajos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trabajos }) });
      if (r.redirected) { location.href = '/panel/entrar'; return; }
      if (!r.ok) throw new Error(r.status);
      if (JSON.stringify(trabajos) === enviados) { sucio = false; estado.textContent = 'Todo publicado'; } else cambio();
    } catch {
      estado.textContent = 'No se pudo publicar. Probá de nuevo.';
      publicar.disabled = false;
    }
  });
  addEventListener('beforeunload', (ev) => { if (sucio) ev.preventDefault(); });
  dibujar();
})();
