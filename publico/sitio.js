// Mejora de las páginas públicas. Sin este archivo el sitio se lee y el formulario se envía igual.
(() => {
  const contado = new Set();
  const avisar = (datos) => {
    if (navigator.webdriver) return;
    fetch('/api/visita', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos), keepalive: true }).catch(() => {});
  };
  const uso = (cual) => { if (cual && !contado.has(cual)) { contado.add(cual); avisar({ uso: cual }); } };

  if (document.querySelector('link[rel=canonical]')) {
    const contar = () => avisar({ pagina: location.pathname, referente: document.referrer, etiqueta: new URLSearchParams(location.search).get('utm_source') });
    // Una pestaña precargada por el navegador no es una visita hasta que se mira.
    if (document.prerendering) document.addEventListener('prerenderingchange', contar, { once: true });
    else contar();
  }

  const elegir = (botones, elegido) => botones.forEach((b) => b.setAttribute('aria-pressed', String(b === elegido)));

  for (const selector of document.querySelectorAll('.selector')) {
    const botones = [...selector.querySelectorAll('.selector-lista button')];
    const vistas = [...selector.querySelectorAll('[data-vista]')];
    botones.forEach((boton, i) => boton.addEventListener('click', () => {
      elegir(botones, boton);
      vistas.forEach((v, n) => { v.hidden = n !== i; });
      uso(selector.dataset.demo);
    }));
  }

  const voto = document.querySelector('.demo-voto');
  if (voto) {
    const botones = [...voto.querySelectorAll('button')], barras = [...voto.querySelectorAll('.barra')];
    const [total, lectura] = voto.querySelector('.demo-lectura').children;
    botones.forEach((boton, elegido) => boton.addEventListener('click', () => {
      elegir(botones, boton);
      const votos = botones.map((b, i) => Number(b.dataset.votos) + (i === elegido ? 1 : 0));
      const suma = votos.reduce((a, b) => a + b, 0);
      barras.forEach((barra, i) => {
        const p = Math.round((votos[i] / suma) * 100) + '%';
        barra.classList.toggle('elegida', i === elegido);
        barra.querySelector('strong').textContent = p;
        barra.querySelector('b').style.width = p;
      });
      total.textContent = suma + ' respuestas.';
      lectura.textContent = 'Se sumó la tuya: “' + boton.lastElementChild.textContent + '”. Podés cambiarla.';
      uso('sitia');
    }));
  }

  const zona = document.querySelector('[data-demo=mapa]');
  if (zona) {
    const botones = [...zona.querySelectorAll('.regiones button')];
    botones.forEach((boton) => boton.addEventListener('click', () => {
      elegir(botones, boton);
      zona.querySelector('.salidas').textContent = boton.dataset.salidas;
      for (const pieza of zona.querySelectorAll('.mapa [data-region]')) {
        const activa = pieza.dataset.region === boton.dataset.region;
        pieza.classList.toggle('activa', activa);
        if (activa) pieza.parentNode.append(pieza); // en SVG, lo último queda arriba
      }
      uso('mapa');
    }));
  }

  const plano = document.querySelector('.escena-plano');
  if (plano && matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    document.querySelector('.portada').addEventListener('pointermove', (ev) => {
      plano.style.setProperty('--x', (ev.clientX / innerWidth - 0.5).toFixed(3));
      plano.style.setProperty('--y', (ev.clientY / 800 - 0.5).toFixed(3));
    });
  }

  const formulario = document.querySelector('.formulario');
  if (formulario) {
    const aviso = document.getElementById('falta');
    const reglas = [['nombre', 'Falta tu nombre.'], ['mail', 'Revisá el mail: lo necesito para responderte.'], ['mensaje', 'Falta el mensaje.']];
    const limpiar = () => { aviso.hidden = true; formulario.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid')); };
    formulario.addEventListener('input', limpiar);
    formulario.addEventListener('submit', (ev) => {
      limpiar();
      const mal = reglas.find(([id]) => { const c = formulario.elements[id]; return !c.value.trim() || !c.validity.valid; });
      if (mal) {
        ev.preventDefault();
        const campo = formulario.elements[mal[0]];
        aviso.textContent = mal[1];
        aviso.hidden = false;
        campo.setAttribute('aria-invalid', 'true');
        campo.setAttribute('aria-describedby', 'falta');
        campo.focus();
        return;
      }
      const boton = formulario.querySelector('button[type=submit]');
      boton.disabled = true;
      boton.textContent = 'Enviando…';
    });
    // Al volver con la flecha del navegador, el botón tiene que servir de nuevo.
    addEventListener('pageshow', () => { const b = formulario.querySelector('button[type=submit]'); b.disabled = false; b.textContent = 'Enviar mensaje'; });
    if (!aviso.hidden) formulario.querySelector('[aria-invalid]')?.focus();
  }
})();
