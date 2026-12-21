(function () {
  document.documentElement.classList.add('js');

  // Menú móvil
  var header = document.querySelector('.site-header');
  var button = document.querySelector('.menu');
  if (header && button) {
    var setOpen = function (open) {
      header.classList.toggle('open', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      button.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    };
    button.addEventListener('click', function () {
      setOpen(!header.classList.contains('open'));
    });
    header.querySelectorAll('.mobile-menu a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 8);
    }, { passive: true });
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Aparición suave al bajar
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(function (el) { el.classList.add('visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  }

  // Números del panel que cuentan al cargar
  if (!reduce) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      var start = null;
      var step = function (t) {
        if (!start) start = t;
        var p = Math.min((t - start) / 900, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    });
  }
})();

// Formulario de demo.
// FORM_ENDPOINT vacío: valida y abre un correo listo para enviar (comportamiento de siempre).
// FORM_ENDPOINT con la dirección del backend de ETNARA (ver docs/formulario-backend.md): envía la
// solicitud (POST JSON) y muestra «¡Recibido!» SOLO cuando el servidor confirma {"ok":true}.
// 429 = demasiadas solicitudes (mensaje propio). Cualquier otro fallo cae al correo como respaldo.
(function () {
  var FORM_ENDPOINT = 'https://etnara-care-backend-staging-production-2a3a.up.railway.app/public/demo-requests';
  var TO = 'contacto@etnaracare.com';
  var form = document.getElementById('demo-form');
  if (!form) return;
  var errorBox = document.getElementById('form-error');
  var done = document.getElementById('form-done');
  var sent = document.getElementById('form-sent');
  var submitBtn = form.querySelector('button[type="submit"]');
  if (FORM_ENDPOINT) {
    var noteMail = document.getElementById('form-note-mail');
    var noteDirect = document.getElementById('form-note-direct');
    if (noteMail) noteMail.hidden = true;
    if (noteDirect) noteDirect.hidden = false;
  }
  var required = ['nombre', 'agencia', 'telefono', 'empleados', 'tipo'];
  var labels = { nombre: 'Nombre', agencia: 'Agencia u hogar', telefono: 'Teléfono', email: 'Correo', empleados: 'Cuidadores o empleados', tipo: 'Tipo', plan: 'Plan de interés', mensaje: 'Qué quiere resolver' };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    required.forEach(function (name) {
      var el = form.elements[name];
      var empty = !el.value.trim();
      el.closest('.field').classList.toggle('invalid', empty);
      el.setAttribute('aria-invalid', empty ? 'true' : 'false');
      if (empty && ok) { el.focus(); ok = false; }
    });
    errorBox.hidden = ok;
    if (!ok) return;

    var lines = Object.keys(labels).map(function (name) {
      var v = form.elements[name].value.trim();
      return v ? labels[name] + ': ' + v : null;
    }).filter(Boolean);
    var founding = form.elements.fundadora && form.elements.fundadora.checked;
    if (founding) lines.push('Programa: quiere participar en Agencias Fundadoras');
    var subject = (founding ? 'Agencias Fundadoras · ' : 'Demo de ETNARA · ') + form.elements.agencia.value.trim();
    var body = 'Hola, quiero una demostración de ETNARA.\n\n' + lines.join('\n');
    var mailto = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    // Respaldo visible: si el teléfono no tiene correo configurado, la persona copia el mensaje.
    var box = document.getElementById('done-message');
    if (box) box.value = 'Para: ' + TO + '\nAsunto: ' + subject + '\n\n' + body;
    var again = document.getElementById('mail-again');
    if (again) again.href = mailto;
    var byMail = function () {
      form.hidden = true;
      done.hidden = false;
      window.location.href = mailto;
    };
    if (!FORM_ENDPOINT) { byMail(); return; }
    // Campo trampa: viaja con la solicitud y el servidor decide (aquí nunca se confirma por adelantado).
    var busy = document.getElementById('form-busy');
    if (busy) busy.hidden = true;
    var data = { fundadora: !!founding, sitio: form.elements.sitio ? form.elements.sitio.value : '' };
    Object.keys(labels).forEach(function (name) {
      var v = form.elements[name].value.trim();
      if (v) data[name] = v;
    });
    var label = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando…';
    var timer = null;
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    if (ctrl) timer = setTimeout(function () { ctrl.abort(); }, 12000);
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (res.status === 429) { if (busy) busy.hidden = false; return null; }
      if (!res.ok) throw new Error('send');
      return res.json();
    }).then(function (body) {
      if (body === null) return;
      if (!body || body.ok !== true) throw new Error('send');
      form.hidden = true;
      sent.hidden = false;
      sent.scrollIntoView({ block: 'center' });
    }).catch(function () {
      byMail();
    }).then(function () {
      if (timer) clearTimeout(timer);
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    });
  });

  var copy = document.getElementById('copy-message');
  if (copy) copy.addEventListener('click', function () {
    var box = document.getElementById('done-message');
    var ok = function () { copy.textContent = 'Mensaje copiado'; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(box.value).then(ok, function () { box.select(); document.execCommand('copy'); ok(); });
    } else { box.select(); document.execCommand('copy'); ok(); }
  });

  // «Reservar mi cupo» marca la casilla del programa.
  document.querySelectorAll('[data-fundadora]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (form.elements.fundadora) form.elements.fundadora.checked = true;
    });
  });
})();

// Precios: pestañas por modalidad (sin JavaScript se muestran los dos grupos)
(function () {
  var tabs = document.querySelector('.pricing-tabs');
  if (!tabs) return;
  var btns = Array.prototype.slice.call(tabs.querySelectorAll('[role="tab"]'));
  function select(btn, focus) {
    btns.forEach(function (b) {
      var on = b === btn;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(b.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) btn.focus();
  }
  tabs.hidden = false;
  document.getElementById('precios').classList.add('has-tabs');
  btns.forEach(function (b, i) {
    b.addEventListener('click', function () { select(b); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); select(btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length], true); }
    });
  });
  select(btns[0]);
})();

// Precios: el botón de cada plan deja anotado el plan en el formulario
(function () {
  var form = document.getElementById('demo-form');
  var input = document.getElementById('f-plan');
  var box = document.getElementById('plan-chosen');
  var nameEl = document.getElementById('plan-chosen-name');
  var clear = document.getElementById('plan-clear');
  if (!form || !input || !box) return;
  function set(plan) { input.value = plan; nameEl.textContent = plan; box.hidden = !plan; }
  Array.prototype.forEach.call(document.querySelectorAll('[data-plan]'), function (a) {
    a.addEventListener('click', function () {
      set(a.getAttribute('data-plan'));
      var tipo = form.elements.tipo, want = a.getAttribute('data-tipo');
      if (tipo && want && !tipo.value) Array.prototype.forEach.call(tipo.options, function (o) { if (o.text === want) tipo.value = o.value || o.text; });
    });
  });
  if (clear) clear.addEventListener('click', function () { set(''); });
})();

// Precios: tocar el nombre o el precio de un paquete abre o cierra «Qué incluye»
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.pricing-card'), function (card) {
    var d = card.querySelector('.pricing-details');
    if (!d) return;
    card.classList.add('has-toggle');
    Array.prototype.forEach.call(card.querySelectorAll('.pricing-name, .pricing-price'), function (el) {
      el.addEventListener('click', function () { d.open = !d.open; });
    });
  });
})();

// 21-dic: panel de ejemplo «en vivo» en la portada. Todo son datos ficticios y el panel ya lo indica.
// Sin JavaScript, con «reducir movimiento» o fuera de pantalla, queda la versión fija del HTML.
(function () {
  var panel = document.querySelector('[data-live-panel]');
  var feed = panel && panel.querySelector('[data-live-feed]');
  if (!panel || !feed || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var initialFeed = feed.innerHTML;
  var icons = {};
  ['green', 'clay', 'gold'].forEach(function (tone) {
    var el = feed.querySelector('.ico-' + tone);
    if (el) icons[tone] = el.outerHTML;
  });
  var turnos = panel.querySelector('[data-stat="turnos"]');
  var personal = panel.querySelector('[data-stat="personal"]');
  var meter = turnos && turnos.querySelector('.meter b');
  var initial = {
    turnos: turnos ? turnos.querySelector('strong').getAttribute('data-count') : '',
    personal: personal ? personal.querySelector('strong').getAttribute('data-count') : '',
    meter: meter ? meter.style.width : ''
  };

  function setStat(box, value) {
    if (!box) return;
    box.querySelector('strong').textContent = value;
    box.classList.remove('stat-flash');
    void box.offsetWidth;
    box.classList.add('stat-flash');
  }

  var steps = [
    { tone: 'green', html: '<b>Ana R.</b> aceptó el turno de 3 p. m.', time: '9:32',
      then: function () { setStat(turnos, '12'); if (meter) meter.style.width = '100%'; } },
    { tone: 'gold', html: '<b>Certificación CPR</b> de María G. vence en 12 días', time: '10:05' },
    { tone: 'green', html: '<b>Luis T.</b> marcó entrada en el hogar', time: '11:00',
      then: function () { setStat(personal, '10'); } },
    { tone: 'green', html: '<b>Informe de turno</b> aprobado por supervisión', time: '11:20' }
  ];

  var index = 0, timer = null, visible = false;

  // La lista conserva su alto: el evento nuevo entra por debajo mientras el más antiguo se recoge.
  function lockHeight() { feed.style.height = ''; feed.style.height = feed.offsetHeight + 'px'; }
  lockHeight();
  window.addEventListener('resize', function () { if (index === 0) lockHeight(); });

  function addItem(step) {
    var first = feed.firstElementChild;
    if (first) {
      first.classList.add('feed-out');
      setTimeout(function () { if (first.parentNode === feed) feed.removeChild(first); }, 380);
    }
    var li = document.createElement('li');
    li.className = 'feed-in feed-new';
    li.innerHTML = (icons[step.tone] || '') + '<p>' + step.html + '</p><time>' + step.time + '</time>';
    feed.appendChild(li);
    if (step.then) step.then();
  }

  function reset() {
    panel.classList.add('live-reset');
    setTimeout(function () {
      feed.innerHTML = initialFeed;
      if (turnos) turnos.querySelector('strong').textContent = initial.turnos;
      if (personal) personal.querySelector('strong').textContent = initial.personal;
      if (meter) meter.style.width = initial.meter;
      lockHeight();
      panel.classList.remove('live-reset');
    }, 380);
  }

  function tick() {
    if (!visible || document.hidden) return schedule(1500);
    if (index < steps.length) { addItem(steps[index]); index += 1; schedule(3400); }
    else { reset(); index = 0; schedule(4200); }
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(tick, ms); }

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
  }, { threshold: 0.35 }).observe(panel);
  schedule(2600);
})();

// 21-dic: botón fijo en teléfono. Se muestra entre la portada y el formulario; nunca encima de ninguno de los dos.
(function () {
  var cta = document.querySelector('[data-sticky-cta]');
  var hero = document.querySelector('.hero');
  var demo = document.getElementById('demo');
  if (!cta || !hero || !demo || !('IntersectionObserver' in window)) return;
  var heroIn = true, demoIn = false;
  function update() {
    var on = !heroIn && !demoIn;
    cta.classList.toggle('on', on);
    cta.tabIndex = on ? 0 : -1;
    cta.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  new IntersectionObserver(function (e) { heroIn = e[0].isIntersecting; update(); }).observe(hero);
  // También se retira si el formulario ya quedó atrás (pie de página).
  new IntersectionObserver(function (e) { demoIn = e[0].isIntersecting || e[0].boundingClientRect.top < 0; update(); }, { threshold: [0, 0.05] }).observe(demo);
  update();
})();
