/* ══════════════════════════════════════════════════════
   ATLÉTICO NACIONAL – app.js
   ES5 puro · Sin jQuery · Compatible IE9+ / Chrome antiguo
   ══════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── Utilidades ──────────────────────────────────── */
  function el(id) { return document.getElementById(id); }

  function mostrar(elem, html) {
    if (!elem) return;
    if (html !== undefined) elem.innerHTML = html;
    elem.style.display = '';
  }

  function ocultar(elem) {
    if (!elem) return;
    elem.style.display = 'none';
  }

  function limpiarError(inputId, errorId) {
    var inp = el(inputId);
    var err = el(errorId);
    if (inp) inp.className = inp.className.replace(/\binput-error\b/, '').trim();
    if (err) err.innerHTML = '';
  }

  function marcarError(inputId, errorId, mensaje) {
    var inp = el(inputId);
    var err = el(errorId);
    if (inp && inp.className.indexOf('input-error') === -1) {
      inp.className += ' input-error';
    }
    if (err) err.innerHTML = mensaje;
    if (inp) inp.focus();
  }

  /* ── Validaciones (espeja las del servidor) ──────── */
  function validarNombre(v) {
    v = v.trim();
    if (v.length < 2) return 'El nombre debe tener al menos 2 caracteres.';
    if (v.length > 100) return 'El nombre es demasiado largo.';
    return '';
  }

  function validarEmail(v) {
    v = v.trim();
    // RFC-ligero compatible con IE
    var re = /^[a-zA-Z0-9_.+\-]+@[a-zA-Z0-9\-]+\.[a-zA-Z0-9.\-]+$/;
    if (!v) return 'El correo es obligatorio.';
    if (!re.test(v)) return 'El correo electrónico no es válido.';
    return '';
  }

  function validarTelefono(v) {
    var limpio = v.replace(/[\s\-\(\)\+]/g, '');
    if (!limpio) return 'El teléfono es obligatorio.';
    if (!/^\d+$/.test(limpio)) return 'El teléfono solo debe contener números.';
    if (limpio.length < 7 || limpio.length > 15) return 'El teléfono debe tener entre 7 y 15 dígitos.';
    return '';
  }

  /* ── Validación completa del formulario ──────────── */
  function validarFormulario() {
    var eNombre   = validarNombre(el('nombre').value);
    var eEmail    = validarEmail(el('email').value);
    var eTelefono = validarTelefono(el('telefono').value);
    var ok = true;

    limpiarError('nombre',   'err-nombre');
    limpiarError('email',    'err-email');
    limpiarError('telefono', 'err-telefono');

    // Reportar en orden, el foco va al primero con error
    if (eTelefono) { marcarError('telefono', 'err-telefono', eTelefono); ok = false; }
    if (eEmail)    { marcarError('email',    'err-email',    eEmail);    ok = false; }
    if (eNombre)   { marcarError('nombre',   'err-nombre',   eNombre);   ok = false; }

    return ok;
  }

  /* ── XHR con fallback a submit clásico ───────────── */
  function enviarXHR(form, datos, callback) {
    var xhr;
    try {
      xhr = new XMLHttpRequest();
    } catch (e) {
      // IE6 extremo – dejar que el form haga submit clásico
      form.submit();
      return;
    }

    xhr.open('POST', '/participar', true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Accept', 'application/json');

    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      try {
        var respuesta = JSON.parse(xhr.responseText);
        callback(xhr.status, respuesta);
      } catch (e) {
        callback(xhr.status, { ok: false, errores: ['Error inesperado. Intenta de nuevo.'] });
      }
    };

    xhr.onerror = function () {
      // Sin conexión: fallback a submit normal
      form.submit();
    };

    xhr.send(JSON.stringify(datos));
  }

  /* ── Inicialización ──────────────────────────────── */
  function init() {
    var form = el('form-participar');
    if (!form) return; // Página de éxito ya mostrada por el servidor

    // Limpiar errores al escribir
    var campos = ['nombre', 'email', 'telefono'];
    for (var i = 0; i < campos.length; i++) {
      (function (id) {
        var input = el(id);
        if (!input) return;
        input.onkeyup  = function () { limpiarError(id, 'err-' + id); };
        input.onchange = function () { limpiarError(id, 'err-' + id); };
      })(campos[i]);
    }

    // Interceptar submit
    form.onsubmit = function (e) {
      // Prevenir envío (ES5 compatible)
      if (e && e.preventDefault) e.preventDefault();
      else if (window.event) window.event.returnValue = false;

      ocultar(el('js-exito'));
      ocultar(el('js-error'));

      if (!validarFormulario()) return false;

      // Deshabilitar botón para evitar doble envío
      var btn = el('btn-submit');
      var txtNormal   = el('btn-texto');
      var txtCargando = el('btn-cargando');
      btn.disabled = true;
      ocultar(txtNormal);
      mostrar(txtCargando);

      var datos = {
        nombre:   el('nombre').value.trim(),
        email:    el('email').value.trim(),
        telefono: el('telefono').value.trim()
      };

      enviarXHR(form, datos, function (status, resp) {
        btn.disabled = false;
        mostrar(txtNormal);
        ocultar(txtCargando);

        if (resp.ok) {
          // Ocultar formulario y mostrar éxito
          ocultar(form);
          mostrar(el('js-exito'),
            '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" ' +
            'style="width:28px;height:28px;vertical-align:middle;margin-right:10px;-ms-flex-negative:0;flex-shrink:0">' +
            '<circle cx="12" cy="12" r="10" fill="#00873D"/>' +
            '<path d="M7 12.5l3.5 3.5 6.5-7" stroke="#fff" stroke-width="2.5" ' +
            'fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
            '<div><strong>¡Registro exitoso!</strong><br>' + resp.mensaje + '</div>'
          );
          // Scroll hacia el mensaje
          var msj = el('js-exito');
          if (msj && msj.scrollIntoView) msj.scrollIntoView();
        } else {
          // Mostrar errores
          var lista = '<ul>';
          var errores = resp.errores || ['Ocurrió un error. Intenta de nuevo.'];
          for (var j = 0; j < errores.length; j++) {
            lista += '<li>' + errores[j] + '</li>';
          }
          lista += '</ul>';
          mostrar(el('js-error'), lista);
          var errDiv = el('js-error');
          if (errDiv && errDiv.scrollIntoView) errDiv.scrollIntoView();
        }
      });

      return false;
    };
  }

  // DOM listo (compatible IE8+)
  if (document.readyState === 'loading') {
    if (document.addEventListener) {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      // IE8 fallback
      document.attachEvent('onreadystatechange', function () {
        if (document.readyState === 'complete') init();
      });
    }
  } else {
    init();
  }

}());
