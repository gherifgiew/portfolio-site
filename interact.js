/* 互动功能：服务详情弹窗 / 作品大图 / 询价计算器 / 留言表单 */
(function () {
  'use strict';

  var P = window.PROFILE || {};
  var CATALOG = Array.isArray(window.SERVICE_CATALOG) ? window.SERVICE_CATALOG : [];
  var byId = {};
  CATALOG.forEach(function (s) { byId[s.id] = s; });

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return '¥' + Math.round(n).toLocaleString('en-US'); }
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function scrollToEl(el, block) {
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: block || 'start' });
  }

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }
  function copyText(text, done, fail) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok && done) done(); else if (fail) fail();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { if (done) done(); }, fallback);
    } else fallback();
  }

  /* ---------- 服务详情弹窗 ---------- */
  var modal = $('#svc-modal');
  var modalSvc = null, modalLastFocus = null;

  function openSvc(id) {
    var s = byId[id];
    if (!s || !modal) return;
    modalSvc = s;
    modalLastFocus = document.activeElement;
    $('#sm-icon').textContent = s.icon || '🧩';
    $('#sm-cat').textContent = s.cat;
    $('#svc-modal-title').textContent = s.name;
    $('#sm-desc').textContent = s.desc;
    $('#sm-price').textContent = fmt(s.price);
    $('#sm-unit').textContent = '/ ' + s.unit + ' 起';
    $('#sm-list').innerHTML = (s.includes || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    $('#sm-days').textContent = s.days || '按约定';
    $('#sm-tip').textContent = s.tip || '';
    $('#sm-tip').hidden = !s.tip;
    $('#sm-quote').textContent = '用这个服务估个价（' + fmt(s.price) + ' 起）→';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('noscroll');
    var panel = $('.modal-panel', modal);
    panel.scrollTop = 0;
    try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
  }
  function closeSvc() {
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (!lightbox || !lightbox.classList.contains('open')) document.body.classList.remove('noscroll');
    if (modalLastFocus && document.contains(modalLastFocus)) {
      try { modalLastFocus.focus({ preventScroll: true }); } catch (e) { modalLastFocus.focus(); }
    }
    modalSvc = null;
  }

  $$('[data-id]').forEach(function (el) {
    el.setAttribute('aria-haspopup', 'dialog');
    el.addEventListener('click', function () { openSvc(el.getAttribute('data-id')); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSvc(el.getAttribute('data-id')); }
    });
  });
  if (modal) {
    $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', closeSvc); });
    $('#sm-quote').addEventListener('click', function () {
      if (!modalSvc) return;
      var id = modalSvc.id;
      closeSvc();
      setCalcService(id);
      scrollToEl($('#quote'), 'start');
      toast('已带入「' + byId[id].name + '」，改数量看总价');
    });
    $('#sm-msg').addEventListener('click', function () {
      if (!modalSvc) return;
      var id = modalSvc.id;
      closeSvc();
      var sel = $('#m-service');
      if (sel) sel.value = id;
      scrollToEl($('#message'), 'start');
      var nameEl = $('#m-name');
      if (nameEl) setTimeout(function () { try { nameEl.focus({ preventScroll: true }); } catch (e) {} }, 380);
      toast('把称呼和需求填上，我就能收到啦');
    });
  }

  /* ---------- 作品大图 ---------- */
  var lightbox = $('#lightbox');
  var lbImg = $('#lb-img'), lbTitle = $('#lb-title'), lbSub = $('#lb-sub'), lbCount = $('#lb-count');
  var lbItems = [], lbIndex = 0, lbLastFocus = null;

  $$('.work').forEach(function (w) {
    var img = $('img', w);
    if (!img) return;
    var meta = $('.meta', w);
    var title = meta ? String(meta.childNodes[0].textContent || '').trim() : (img.alt || '');
    var small = meta ? $('small', meta) : null;
    var sub = small ? small.textContent.trim() : '';
    var idx = lbItems.length;
    lbItems.push({ src: img.getAttribute('src'), alt: img.alt || title, title: title, sub: sub });
    w.classList.add('zoomable');
    w.setAttribute('role', 'button');
    w.setAttribute('tabindex', '0');
    w.setAttribute('aria-label', '放大查看：' + title);
    var ico = document.createElement('span');
    ico.className = 'zoom-ico'; ico.setAttribute('aria-hidden', 'true'); ico.textContent = '⤢';
    w.appendChild(ico);
    w.addEventListener('click', function () { openLb(idx); });
    w.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(idx); }
    });
  });

  function renderLb() {
    var it = lbItems[lbIndex];
    if (!it) return;
    lbImg.src = it.src;
    lbImg.alt = it.alt;
    lbTitle.textContent = it.title;
    lbSub.textContent = it.sub;
    lbCount.textContent = (lbIndex + 1) + ' / ' + lbItems.length;
    lbImg.style.animation = 'none';
    void lbImg.offsetWidth;
    lbImg.style.animation = '';
  }
  function showLb(i) {
    if (!lbItems.length) return;
    lbIndex = (i + lbItems.length) % lbItems.length;
    renderLb();
  }
  function openLb(i) {
    if (!lightbox || !lbItems.length) return;
    lbLastFocus = document.activeElement;
    lbIndex = i;
    renderLb();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('noscroll');
    $('#lb-close').focus();
  }
  function closeLb() {
    if (!lightbox || !lightbox.classList.contains('open')) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (!modal || !modal.classList.contains('open')) document.body.classList.remove('noscroll');
    if (lbLastFocus && document.contains(lbLastFocus)) {
      try { lbLastFocus.focus({ preventScroll: true }); } catch (e) { lbLastFocus.focus(); }
    }
  }
  if (lightbox) {
    $('#lb-close').addEventListener('click', closeLb);
    $('#lb-prev').addEventListener('click', function () { showLb(lbIndex - 1); });
    $('#lb-next').addEventListener('click', function () { showLb(lbIndex + 1); });
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLb(); });
    var touchX = null;
    lightbox.addEventListener('touchstart', function (e) { touchX = e.touches && e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
    lightbox.addEventListener('touchend', function (e) {
      if (touchX == null || !e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 50) showLb(lbIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ---------- 联系方式二级界面 ---------- */
  var contactModal = $('#contact-modal');
  var contactLastFocus = null;
  function syncContactMail() {
    var mail = $('#cm-mail');
    if (!mail) return;
    if (P.email) {
      mail.href = 'mailto:' + P.email + '?subject=' + encodeURIComponent('接单咨询 · ' + (P.name || '作品集'));
      mail.hidden = false;
    } else mail.hidden = true;
  }
  function openContact() {
    if (!contactModal) return;
    contactLastFocus = document.activeElement;
    syncContactMail();
    contactModal.classList.add('open');
    contactModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('noscroll');
    var panel = $('.modal-panel', contactModal);
    if (panel) {
      panel.scrollTop = 0;
      try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
    }
  }
  function closeContact() {
    if (!contactModal || !contactModal.classList.contains('open')) return;
    contactModal.classList.remove('open');
    contactModal.setAttribute('aria-hidden', 'true');
    var otherOpen = (lightbox && lightbox.classList.contains('open')) || (modal && modal.classList.contains('open'));
    if (!otherOpen) document.body.classList.remove('noscroll');
    if (contactLastFocus && document.contains(contactLastFocus)) {
      try { contactLastFocus.focus({ preventScroll: true }); } catch (e) { contactLastFocus.focus(); }
    }
  }
  $$('[data-open-contact]').forEach(function (el) { el.addEventListener('click', openContact); });
  if (contactModal) {
    $$('[data-cm-close]', contactModal).forEach(function (b) { b.addEventListener('click', closeContact); });
    var cmMsg = $('#cm-msg');
    if (cmMsg) cmMsg.addEventListener('click', function () {
      closeContact();
      scrollToEl($('#message'), 'start');
      var nameEl = $('#m-name');
      if (nameEl) setTimeout(function () { try { nameEl.focus({ preventScroll: true }); } catch (e) {} }, 380);
    });
    document.addEventListener('keydown', function (e) {
      if (!contactModal.classList.contains('open')) return;
      if (e.key === 'Escape') { closeContact(); return; }
      if (e.key === 'Tab') {
        var f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', contactModal).filter(function (el) {
          return !el.disabled && !el.hidden && el.offsetParent !== null;
        });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === $('.modal-panel', contactModal)) { e.preventDefault(); last.focus(); }
        } else if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- 键盘 / 焦点 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('open')) { closeLb(); return; }
      if (modal && modal.classList.contains('open')) { closeSvc(); return; }
      return;
    }
    if (lightbox && lightbox.classList.contains('open')) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); showLb(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); showLb(lbIndex + 1); }
      else if (e.key === 'Tab') {
        var lf = [$('#lb-close'), $('#lb-prev'), $('#lb-next')];
        var li = lf.indexOf(document.activeElement);
        e.preventDefault();
        lf[(li + (e.shiftKey ? -1 : 1) + lf.length) % lf.length].focus();
      }
      return;
    }
    if (modal && modal.classList.contains('open') && e.key === 'Tab') {
      var f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || active === $('.modal-panel', modal) || !modal.contains(active)) { e.preventDefault(); last.focus(); }
      } else if (active === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- 下拉选项 ---------- */
  var cats = [];
  CATALOG.forEach(function (s) { if (cats.indexOf(s.cat) < 0) cats.push(s.cat); });
  function serviceOptions(withPrice) {
    return cats.map(function (cat) {
      return '<optgroup label="' + esc(cat) + '">' + CATALOG.filter(function (s) { return s.cat === cat; }).map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + (withPrice ? ' · ' + fmt(s.price) + ' 起 / ' + esc(s.unit) : '') + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
  }

  /* ---------- 询价计算器 ---------- */
  var qSvc = $('#q-service'), qQty = $('#q-qty'), qRush = $('#q-rush');
  if (qSvc && CATALOG.length) qSvc.innerHTML = serviceOptions(true);

  function tierFor(total) {
    if (total < 500) return {
      name: '试水档', range: '合计 ¥0–499',
      perks: ['轻量小单，多数 1–3 天可交付', '含 2 次修改', '先聊清需求、确认报价后开工']
    };
    if (total < 2000) return {
      name: '标准档', range: '合计 ¥500–1,999',
      perks: ['常规合作单，按约定排期', '含 2 次修改', '含 7 天免费售后']
    };
    if (total < 5000) return {
      name: '进阶档', range: '合计 ¥2,000–4,999',
      perks: ['较大项目，建议拆阶段交付', '含 2 次修改', '30%–50% 定金后开工']
    };
    return {
      name: '尊享档', range: '合计 ¥5,000 以上',
      perks: ['多阶段项目，先梳理清楚范围再报价', '含 3 次修改', '30%–50% 定金，尾款交付前结清']
    };
  }
  function clampQty(v) {
    v = parseInt(v, 10);
    if (isNaN(v)) v = 1;
    if (v < 1) v = 1;
    if (v > 99) v = 99;
    return v;
  }
  function rushText(rate) {
    if (rate === 0.3) return '加急 24 小时（+30%）';
    if (rate === 0.15) return '加急 48 小时（+15%）';
    return '不加急';
  }
  function calcState() {
    var s = byId[qSvc && qSvc.value] || CATALOG[0];
    var qty = clampQty(qQty && qQty.value);
    var rate = parseFloat(qRush && qRush.value) || 0;
    var sub = s.price * qty;
    var fee = Math.round(sub * rate);
    return { s: s, qty: qty, rate: rate, sub: sub, fee: fee, total: sub + fee };
  }
  function updateCalc(animate) {
    if (!qSvc || !CATALOG.length) return;
    var st = calcState();
    $('#q-unitprice').innerHTML = '单价 <b>' + fmt(st.s.price) + ' / ' + esc(st.s.unit) + ' 起</b>';
    $('#q-days').textContent = '参考周期：' + (st.s.days || '按约定');
    $('#q-name').textContent = st.s.name;
    $('#q-formula').textContent = fmt(st.s.price) + ' × ' + st.qty + ' ' + st.s.unit + ' = ' + fmt(st.sub);
    $('#q-rushfee').textContent = st.rate ? fmt(st.fee) + '（' + rushText(st.rate) + '）' : '¥0';
    var totalEl = $('#q-total');
    totalEl.textContent = fmt(st.total);
    if (animate) {
      totalEl.classList.remove('bump');
      void totalEl.offsetWidth;
      totalEl.classList.add('bump');
    }
    var t = tierFor(st.total);
    $('#q-tier-name').textContent = t.name;
    $('#q-tier-range').textContent = t.range;
    $('#q-perks').innerHTML = t.perks.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
  }
  function setCalcService(id) {
    if (!qSvc || !byId[id]) return;
    qSvc.value = id;
    updateCalc(true);
    var card = $('.calc-result');
    if (card) { card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash'); }
  }
  if (qSvc && qQty && qRush && CATALOG.length) {
    qSvc.addEventListener('change', function () { updateCalc(true); });
    qRush.addEventListener('change', function () { updateCalc(true); });
    qQty.addEventListener('input', function () {
      var raw = parseInt(qQty.value, 10);
      if (!isNaN(raw) && raw > 99) { qQty.value = '99'; }
      updateCalc(true);
    });
    qQty.addEventListener('blur', function () { qQty.value = String(clampQty(qQty.value)); updateCalc(false); });
    $('#q-minus').addEventListener('click', function () { qQty.value = String(clampQty((parseInt(qQty.value, 10) || 1) - 1)); updateCalc(true); });
    $('#q-plus').addEventListener('click', function () { qQty.value = String(clampQty((parseInt(qQty.value, 10) || 1) + 1)); updateCalc(true); });

    $('#q-copy').addEventListener('click', function () {
      var st = calcState();
      var lines = [
        '【作品集询价估算】',
        '服务：' + st.s.name,
        '数量：' + st.qty + ' ' + st.s.unit + ' × ' + fmt(st.s.price) + ' 起 = ' + fmt(st.sub),
        st.rate ? ('加急：' + rushText(st.rate) + '，加急费 ' + fmt(st.fee)) : '加急：不加急（¥0）',
        '估算合计：' + fmt(st.total),
        '档位：' + tierFor(st.total).name + '（' + tierFor(st.total).range + '）',
        '* 仅为估算，最终以报价单为准'
      ];
      copyText(lines.join('\n'), function () { toast('估价已复制 ✓'); }, function () { toast('复制失败，手动选中复制吧'); });
    });

    var mSvcEl = $('#m-service'), mBudgetEl = $('#m-budget'), mDescEl = $('#m-desc');
    $('#q-to-msg').addEventListener('click', function () {
      if (!mSvcEl || !mBudgetEl || !mDescEl) return;
      var st = calcState();
      var t = tierFor(st.total);
      mSvcEl.value = st.s.id;
      mBudgetEl.value = st.total >= 5000 ? '5000以上' : st.total >= 2000 ? '2000-5000' : st.total >= 500 ? '500-2000' : '500以内';
      var summary = '【询价器估算】\n服务：' + st.s.name + '\n数量：' + st.qty + ' ' + st.s.unit + ' × ' + fmt(st.s.price) + ' 起 = ' + fmt(st.sub) + '\n'
        + (st.rate ? ('加急：' + rushText(st.rate) + '，加急费 ' + fmt(st.fee) + '\n') : '')
        + '估算合计：' + fmt(st.total) + '\n档位：' + t.name + '\n\n我的具体需求：';
      var cur = mDescEl.value.trim();
      if (!cur) mDescEl.value = summary;
      else if (cur.indexOf('【询价器估算】') === 0) {
        var rest = cur.split('我的具体需求：').slice(1).join('我的具体需求：');
        mDescEl.value = summary + rest;
      } else mDescEl.value = summary + '\n' + cur;
      mDescEl.dispatchEvent(new Event('input'));
      scrollToEl($('#message'), 'start');
      setTimeout(function () { try { mDescEl.focus({ preventScroll: true }); } catch (e) {} }, 380);
      toast('已带入留言框，补充需求就能发送');
    });
    updateCalc(false);
  }

  /* ---------- 留言表单 ---------- */
  var form = $('#msg-form'), mName = $('#m-name'), mContact = $('#m-contact'), mSvc = $('#m-service'),
    mBudget = $('#m-budget'), mDesc = $('#m-desc'), mStatus = $('#m-status'), mSubmit = $('#m-submit');
  var msgDone = $('#msg-done'), msgFallback = $('#msg-fallback'), mCount = $('#m-count');
  if (mSvc && CATALOG.length) mSvc.innerHTML = '<option value="">还没想好 / 随便聊聊</option>' + serviceOptions(false);

  var lastPayload = null;
  var lastOrder = null;
  function collectPayload() {
    return {
      '称呼': mName ? mName.value.trim() : '',
      '联系方式': mContact ? mContact.value.trim() : '',
      '咨询方向': mSvc && mSvc.options[mSvc.selectedIndex] ? mSvc.options[mSvc.selectedIndex].text : '还没想好',
      '预算': mBudget && mBudget.options[mBudget.selectedIndex] ? mBudget.options[mBudget.selectedIndex].text : '还没定',
      '需求说明': mDesc ? mDesc.value.trim() : '',
      '_subject': '【作品集新留言】' + (P.name || '作品集') + ' · 接单主页',
      '_template': 'table',
      '_captcha': 'false'
    };
  }
  function makeSummary(p) {
    return '【接单咨询 · ' + (P.name || '作品集') + '】\n称呼：' + p['称呼'] + '\n联系方式：' + p['联系方式'] + '\n想聊的方向：' + p['咨询方向'] + '\n预算：' + p['预算'] + '\n需求说明：\n' + p['需求说明'];
  }
  function showDone(orderId) {
    if (!form || !msgDone) return;
    form.hidden = true;
    msgDone.hidden = false;
    if (msgFallback) msgFallback.hidden = true;
    if (mStatus) { mStatus.textContent = ''; mStatus.className = 'mf-status'; }
    var idEl = $('#done-id'), track = $('#m-track');
    if (idEl) idEl.textContent = orderId || '';
    if (track) {
      if (orderId) { track.href = 'order.html?id=' + encodeURIComponent(orderId); track.hidden = false; }
      else track.hidden = true;
    }
    scrollToEl(msgDone, 'center');
  }
  function showFallback(msg) {
    if (!msgFallback) return;
    msgFallback.hidden = false;
    var t = $('#fb-text'); if (t) t.textContent = msg;
    var mail = $('#fb-mail');
    if (mail) {
      var p = lastPayload || collectPayload();
      var email = P.email || '';
      if (email) {
        mail.href = 'mailto:' + email + '?subject=' + encodeURIComponent((p['称呼'] ? p['称呼'] + ' 的接单咨询' : '接单咨询')) + '&body=' + encodeURIComponent(makeSummary(p));
        mail.hidden = false;
      } else mail.hidden = true;
    }
    scrollToEl(msgFallback, 'nearest');
  }
  function validateForm() {
    var errs = [];
    if (mName) {
      if (!mName.value.trim()) { mName.classList.add('invalid'); errs.push('称呼'); } else mName.classList.remove('invalid');
    }
    if (mContact) {
      if (!mContact.value.trim()) { mContact.classList.add('invalid'); errs.push('联系方式'); } else mContact.classList.remove('invalid');
    }
    if (mDesc) {
      if (mDesc.value.trim().length < 5) { mDesc.classList.add('invalid'); errs.push('需求说明（至少写几个字）'); } else mDesc.classList.remove('invalid');
    }
    return errs;
  }
  if (mDesc && mCount) {
    mDesc.addEventListener('input', function () { mCount.textContent = mDesc.value.length + ' / 1000'; });
    mCount.textContent = mDesc.value.length + ' / 1000';
  }
  [mName, mContact].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', function () { if (el.value.trim()) el.classList.remove('invalid'); });
  });
  if (mDesc) mDesc.addEventListener('input', function () { if (mDesc.value.trim().length >= 5) mDesc.classList.remove('invalid'); });

  /* ---------- 自动接单：浏览器端加密 + 投递订单箱 ---------- */
  function bufToB64(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function newOrderId() {
    var a = new Uint8Array(16);
    window.crypto.getRandomValues(a);
    var h = '';
    for (var i = 0; i < a.length; i++) h += ('0' + a[i].toString(16)).slice(-2);
    return h;
  }
  function sealAndPublish(order) {
    var box = P.orderBox, subtle = window.crypto.subtle, enc = new TextEncoder();
    return subtle.importKey('jwk', box.publicKey, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']).then(function (pub) {
      return subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']).then(function (ck) {
        var iv = window.crypto.getRandomValues(new Uint8Array(12));
        return subtle.exportKey('raw', ck).then(function (raw) {
          return Promise.all([
            subtle.encrypt({ name: 'AES-GCM', iv: iv }, ck, enc.encode(JSON.stringify(order))),
            subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw)
          ]).then(function (r) {
            var env = { v: 1, id: order.id, k: bufToB64(r[1]), iv: bufToB64(iv), ct: bufToB64(r[0]) };
            var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
            var tm = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
            return fetch(String(box.ntfy || 'https://ntfy.envs.net').replace(/\/+$/, '') + '/' + encodeURIComponent(box.topic), {
              method: 'POST', body: JSON.stringify(env), signal: ctrl ? ctrl.signal : undefined
            }).then(function (res) {
              if (tm) clearTimeout(tm);
              if (!res.ok) throw new Error('HTTP ' + res.status);
              return { id: order.id };
            }, function (err) { if (tm) clearTimeout(tm); throw err; });
          });
        });
      });
    });
  }

  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var hp = form.querySelector('input[name="_honey"]');
      if (hp && hp.value) return;
      var errs = validateForm();
      if (errs.length) {
        if (mStatus) { mStatus.textContent = '还差一点：' + errs.join('、'); mStatus.className = 'mf-status err'; }
        var firstInv = form.querySelector('.invalid');
        if (firstInv) firstInv.focus();
        return;
      }
      lastPayload = collectPayload();
      var box = (P && P.orderBox) ? P.orderBox : null;
      if (box && box.topic && box.publicKey && window.crypto && window.crypto.subtle) {
        var order = {
          id: newOrderId(),
          ts: Date.now(),
          name: lastPayload['称呼'],
          contact: lastPayload['联系方式'],
          service: mSvc ? mSvc.value : '',
          serviceLabel: lastPayload['咨询方向'],
          budget: lastPayload['预算'],
          desc: lastPayload['需求说明'],
          page: location.href.split('#')[0]
        };
        if (mSubmit) { mSubmit.disabled = true; mSubmit.textContent = '发送中…'; }
        if (mStatus) { mStatus.textContent = ''; mStatus.className = 'mf-status'; }
        sealAndPublish(order).then(function (res) {
          lastOrder = order;
          showDone(res.id);
        }).catch(function (err) {
          var why = (err && err.name === 'AbortError') ? '网络超时' : (err && err.message ? err.message : '网络问题');
          showFallback('需求单没发出去（' + why + '）——内容我都帮你留着了，可以直接复制后微信发我，或点“用邮件发送”。');
        }).then(function () {
          if (mSubmit) { mSubmit.disabled = false; mSubmit.textContent = '发送留言 →'; }
        });
        return;
      }
      var endpoint = P.formEndpoint || '';
      if (!endpoint) {
        if (mStatus) { mStatus.textContent = ''; mStatus.className = 'mf-status'; }
        showFallback('留言服务还没配置好——内容我都帮你留着了，先复制下来直接微信发我吧。');
        return;
      }
      if (mSubmit) { mSubmit.disabled = true; mSubmit.textContent = '发送中…'; }
      if (mStatus) { mStatus.textContent = ''; mStatus.className = 'mf-status'; }
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(lastPayload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        return r.json().catch(function () { return { success: r.ok }; }).then(function (data) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return data;
        });
      }).then(function (data) {
        var ok = !!(data && (data.success === true || data.success === 'true' || data.ok === true));
        if (!ok) throw new Error((data && data.message) || '表单服务返回失败');
        showDone();
      }).catch(function (err) {
        var why = (err && err.name === 'AbortError') ? '网络超时' : (err && err.message ? err.message : '网络问题');
        showFallback('留言没发出去（' + why + '）——内容我都帮你留着了，可以直接复制后微信发我，或点“用邮件发送”。');
      }).then(function () {
        if (timer) clearTimeout(timer);
        if (mSubmit) { mSubmit.disabled = false; mSubmit.textContent = '发送留言 →'; }
      });
    });
    var mCopy = $('#m-copy');
    if (mCopy) mCopy.addEventListener('click', function () {
      var p = lastPayload || collectPayload();
      copyText(makeSummary(p), function () { toast('留言内容已复制 ✓'); }, function () { toast('复制失败，手动选中复制吧'); });
    });
    var fbCopy = $('#fb-copy');
    if (fbCopy) fbCopy.addEventListener('click', function () {
      var p = lastPayload || collectPayload();
      copyText(makeSummary(p), function () { toast('留言内容已复制 ✓，去微信发我吧'); }, function () { toast('复制失败，手动选中复制吧'); });
    });
    var mAgain = $('#m-again');
    if (mAgain) mAgain.addEventListener('click', function () {
      if (msgDone) msgDone.hidden = true;
      if (msgFallback) msgFallback.hidden = true;
      form.hidden = false;
      form.reset();
      lastPayload = null;
      if (mStatus) { mStatus.textContent = ''; mStatus.className = 'mf-status'; }
      if (mCount && mDesc) mCount.textContent = mDesc.value.length + ' / 1000';
      $$('.invalid', form).forEach(function (el) { el.classList.remove('invalid'); });
      if (mName) mName.focus();
    });
  }
})();
