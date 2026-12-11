(function () {
  'use strict';

  /* Шапка: тень при прокрутке и мобильное меню */
  var header = document.querySelector('.header');
  var burger = document.querySelector('.burger');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var setMenu = function (open) {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };
  burger.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
  document.querySelectorAll('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* Слайдер отзывов */
  var slider = document.querySelector('[data-slider]');
  if (slider) {
    var items = slider.querySelectorAll('.review');
    var i = 0;
    var show = function (n) {
      items[i].classList.remove('is-active');
      i = (n + items.length) % items.length;
      items[i].classList.add('is-active');
    };
    slider.querySelector('[data-prev]').addEventListener('click', function () { show(i - 1); });
    slider.querySelector('[data-next]').addEventListener('click', function () { show(i + 1); });
  }

  /* Скриншот отзыва в окне просмотра */
  var dialog = document.querySelector('[data-shot-dialog]');
  if (dialog) {
    var shotImg = dialog.querySelector('[data-shot-img]');
    var opener = null;
    document.querySelectorAll('[data-shot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        opener = btn;
        shotImg.src = btn.getAttribute('data-shot');
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else window.open(btn.getAttribute('data-shot'), '_blank');
      });
    });
    var close = function () { dialog.close(); };
    dialog.querySelector('[data-shot-close]').addEventListener('click', close);
    dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
    dialog.addEventListener('close', function () { if (opener) opener.focus(); });
  }

  /* Форма заявки: отправляется в send.php на хостинге. Где обработчика нет
     (например, на GitHub Pages), открывается почта с готовым письмом. */
  var form = document.querySelector('[data-form]');
  if (form) {
    var status = form.querySelector('[data-status]');
    var checkErr = form.querySelector('[data-check-err]');
    var setErr = function (input, msg) {
      var field = input.closest('.field');
      field.classList.toggle('is-error', !!msg);
      field.querySelector('.field__err').textContent = msg || '';
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    var button = form.querySelector('[type="submit"]');
    var viaMail = function (data) {
      var body = 'Имя: ' + data.name + '\nКонтакт: ' + data.contact + (data.message ? '\nКомментарий: ' + data.message : '');
      window.location.href = 'mailto:kanadnik@mail.ru?subject=' + encodeURIComponent('Заявка на занятие с сайта') + '&body=' + encodeURIComponent(body);
      status.textContent = 'Открываем почту с готовым письмом. Если она не открылась, позвоните или напишите в MAX.';
    };
    var send = function (data) {
      if (!window.fetch || !window.FormData) { viaMail(data); return; }
      button.disabled = true;
      status.textContent = 'Отправляем…';
      fetch('send.php', { method: 'POST', body: new FormData(form) })
        .then(function (r) {
          if (r.status === 404 || r.status === 405) return 'nohandler';
          return r.json().then(function (j) { return j && j.ok ? 'ok' : (j && j.error) || 'fail'; }, function () { return 'nohandler'; });
        })
        .catch(function () { return 'fail'; })
        .then(function (res) {
          button.disabled = false;
          if (res === 'ok') {
            form.reset();
            status.textContent = 'Заявка отправлена. Я свяжусь с вами в ближайшее время.';
          } else if (res === 'nohandler') {
            viaMail(data);
          } else if (res === 'often') {
            status.textContent = 'Заявка уже отправлена, подождите немного перед следующей.';
          } else {
            status.textContent = 'Не получилось отправить. Позвоните по телефону +7 908 139-92-91 или напишите в MAX.';
          }
        });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name, contact = form.elements.contact;
      var ok = true;
      if (!name.value.trim()) { setErr(name, 'Как к вам обращаться?'); ok = false; } else setErr(name, '');
      var c = contact.value.trim();
      var valid = /\S+@\S+\.\S+/.test(c) || c.replace(/\D/g, '').length >= 10;
      if (!valid) { setErr(contact, 'Укажите телефон или e-mail, чтобы я могла ответить'); ok = false; } else setErr(contact, '');
      if (!form.elements.policy.checked || !form.elements.consent.checked) {
        checkErr.textContent = 'Отметьте оба согласия, чтобы отправить заявку'; ok = false;
      } else checkErr.textContent = '';
      if (!ok) { status.textContent = ''; return; }
      send({ name: name.value.trim(), contact: c, message: form.elements.message.value.trim() });
    });
  }

  /* Cookie */
  var bar = document.querySelector('[data-cookie]');
  if (bar) {
    var saved = null;
    try { saved = localStorage.getItem('cookie-choice'); } catch (e) {}
    if (!saved) bar.hidden = false;
    var choose = function (v) { try { localStorage.setItem('cookie-choice', v); } catch (e) {} bar.hidden = true; };
    bar.querySelector('[data-cookie-accept]').addEventListener('click', function () { choose('all'); });
    bar.querySelector('[data-cookie-decline]').addEventListener('click', function () { choose('none'); });
  }
})();
