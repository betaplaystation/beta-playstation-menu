/* Beta Playstation V67 — Hesabi Kapat / Odeme Al penceresinde Adisyon butonu ve acilir icerik paneli.
   Salt okunur: veritabani yazma, odeme veya hesap kapatma mantigini degistirmez. */
(() => {
  'use strict';

  const dialog = document.getElementById('receiptDialog');
  const embedded = document.getElementById('embeddedPayment');
  const form = document.getElementById('paymentForm');
  const tableNameEl = document.getElementById('paymentTableName');
  const grossEl = form?.querySelector('.payment-gross');
  const summaryEl = document.getElementById('paymentSummary');
  if (!dialog || !embedded || !form || !tableNameEl || !grossEl) return;
  if (document.getElementById('betaPayAdisyonBtn')) return;

  const formatMoney = (v) =>
    typeof money === 'function'
      ? money(v)
      : new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(v) || 0);

  const formatDuration = (sec) => {
    if (typeof fmtTime === 'function') return fmtTime(sec);
    const n = Math.max(0, Math.floor(Number(sec) || 0));
    const h = String(Math.floor(n / 3600)).padStart(2, '0');
    const m = String(Math.floor((n % 3600) / 60)).padStart(2, '0');
    const s = String(n % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  // "Masa: ..." satirini flex sarmalayiciya alip sagina Adisyon butonunu yerlestir.
  const tableParagraph = tableNameEl.closest('p') || tableNameEl;
  const metaRow = document.createElement('div');
  metaRow.className = 'v67-pay-meta-row';
  tableParagraph.parentNode.insertBefore(metaRow, tableParagraph);
  metaRow.appendChild(tableParagraph);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'betaPayAdisyonBtn';
  btn.className = 'v67-adisyon-btn';
  btn.hidden = true;
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'betaPayAdisyonPanel');
  btn.title = 'Bu masanın adisyon içeriğini göster / gizle';

  const btnLabel = document.createElement('span');
  btnLabel.textContent = '🧾 Adisyon';
  const btnBadge = document.createElement('span');
  btnBadge.className = 'v67-adisyon-badge';
  btnBadge.textContent = 'Ürün yok';
  const btnArrow = document.createElement('span');
  btnArrow.className = 'v67-adisyon-arrow';
  btnArrow.setAttribute('aria-hidden', 'true');
  btnArrow.textContent = '▾';
  btn.append(btnLabel, btnBadge, btnArrow);
  metaRow.appendChild(btn);

  // Acilir Adisyon Icerigi paneli (Guncel hesap tutari kutusunun hemen ustunde)
  const panel = document.createElement('div');
  panel.id = 'betaPayAdisyonPanel';
  panel.className = 'v67-adisyon-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Adisyon İçeriği');

  const panelHead = document.createElement('div');
  panelHead.className = 'v67-panel-head';
  const panelTitle = document.createElement('strong');
  panelTitle.textContent = '🧾 Adisyon İçeriği';
  const panelClose = document.createElement('button');
  panelClose.type = 'button';
  panelClose.className = 'v67-panel-close';
  panelClose.textContent = '✕ Gizle';
  panelHead.append(panelTitle, panelClose);

  const panelBody = document.createElement('div');
  panelBody.id = 'betaPayAdisyonBody';
  panelBody.className = 'v67-panel-body';

  panel.append(panelHead, panelBody);
  grossEl.parentNode.insertBefore(panel, grossEl);

  // Enter tusunun receiptDialog'daki hizli hesap kapatma kisayolunu tetiklemesini engelle.
  const guardEnter = (event) => {
    if (event.key === 'Enter') event.stopPropagation();
  };
  btn.addEventListener('keydown', guardEnter);
  panel.addEventListener('keydown', guardEnter);

  const addLine = (container, text, amountText, subText = '', extraClass = '') => {
    const row = document.createElement('div');
    row.className = 'v67-line' + (extraClass ? ' ' + extraClass : '');
    const left = document.createElement('span');
    left.className = 'v67-line-label';
    left.textContent = text;
    if (subText) {
      const sub = document.createElement('small');
      sub.className = 'v67-line-sub';
      sub.textContent = subText;
      left.appendChild(sub);
    }
    const right = document.createElement('strong');
    right.textContent = amountText;
    row.append(left, right);
    container.appendChild(row);
    return row;
  };

  function getSnapshot() {
    if (typeof receiptSnapshot === 'undefined' || !receiptSnapshot) return null;
    if (typeof receiptClosed !== 'undefined' && receiptClosed) return null;
    return receiptSnapshot;
  }

  function renderPanel() {
    const r = getSnapshot();
    panelBody.replaceChildren();
    if (!r) {
      const p = document.createElement('p');
      p.className = 'v67-empty';
      p.textContent = 'Adisyon bilgisi bulunamadı.';
      panelBody.appendChild(p);
      return;
    }

    panelTitle.textContent = `🧾 ${r.name || 'Masa'} · Adisyon İçeriği`;

    // Ozet etiketleri
    const meta = document.createElement('div');
    meta.className = 'v67-meta-row';
    const startStr = r.started
      ? new Date(r.started).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      : '—';
    const chips = [
      `${Number(r.controllers) || 1} Kol`,
      r.mode === 'timed' ? 'Süreli' : 'Süresiz',
      `Süre: ${formatDuration(r.seconds)}`,
      `Açılış: ${startStr}`
    ];
    for (const c of chips) {
      const chip = document.createElement('span');
      chip.className = 'v67-meta-chip';
      chip.textContent = c;
      meta.appendChild(chip);
    }
    panelBody.appendChild(meta);

    // Oyun ucreti satiri
    addLine(panelBody, '🎮 Oyun ücreti', formatMoney(r.game), '', 'v67-game-line');

    // Kol / masa degisiklikleri varsa goster
    if (Array.isArray(r.segments) && r.segments.length > 1) {
      const segTitle = document.createElement('div');
      segTitle.className = 'v67-section-title';
      segTitle.textContent = 'Oyun / Masa / Kol Değişiklikleri';
      panelBody.appendChild(segTitle);

      const segWrap = document.createElement('div');
      segWrap.className = 'v67-seg-list';
      r.segments.forEach((seg, idx) => {
        const tName =
          typeof state !== 'undefined' && Array.isArray(state.tables)
            ? state.tables.find((t) => t.id === seg.table_id)?.name || 'Masa'
            : 'Masa';
        const timeText = seg.started_at
          ? new Date(seg.started_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
          : '';
        addLine(
          segWrap,
          `${idx ? 'Değişiklik' : 'Başlangıç'} · ${timeText} · ${tName} · ${Number(seg.controllers)} kol`,
          `${formatMoney(seg.hourly_price)}/saat`
        );
      });
      panelBody.appendChild(segWrap);
    }

    // Urunler (QR + Kasa Adisyonu)
    const items = Array.isArray(r.items) ? r.items : [];
    const qrItems = items.filter((i) => i.source === 'qr');
    const manualItems = items.filter((i) => i.source === 'manual');

    if (!qrItems.length && !manualItems.length) {
      const empty = document.createElement('p');
      empty.className = 'v67-empty';
      empty.textContent = 'Bu hesapta ürün siparişi veya kasa adisyonu bulunmuyor.';
      panelBody.appendChild(empty);
    } else {
      const renderGroup = (heading, list) => {
        if (!list.length) return;
        const h = document.createElement('div');
        h.className = 'v67-section-title';
        h.textContent = heading;
        panelBody.appendChild(h);
        for (const item of list) {
          const qty = Number(item.qty) || 0;
          const unit = Number(item.price) || 0;
          addLine(
            panelBody,
            `${qty} × ${item.name || 'Ürün'}`,
            formatMoney(qty * unit),
            `${formatMoney(unit)} / adet`
          );
        }
      };
      renderGroup('📱 QR Siparişleri', qrItems);
      renderGroup('🧾 Kasa Adisyonu', manualItems);
    }

    // Alt toplamlar
    const totals = document.createElement('div');
    totals.className = 'v67-totals';
    addLine(totals, 'Ürünler toplamı', formatMoney(r.orders));
    const acc = typeof receiptAccount !== 'undefined' ? receiptAccount : null;
    if (Number(acc?.advance?.amount || 0) > 0) {
      const methodLabel = acc.advance.method === 'card' ? 'Kart' : 'Nakit';
      addLine(totals, `Açılışta alınan (${methodLabel})`, `− ${formatMoney(acc.advance.amount)}`);
    }
    if (Number(acc?.partial || 0) > 0) {
      addLine(totals, 'Kısmi tahsilat', `− ${formatMoney(acc.partial)}`);
    }
    addLine(totals, 'GENEL TOPLAM', formatMoney(r.total), '', 'v67-grand');
    panelBody.appendChild(totals);
  }

  function setExpanded(open) {
    panel.hidden = !open;
    btn.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btnArrow.textContent = open ? '▴' : '▾';
    if (open) {
      renderPanel();
      panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function syncSummaryRow() {
    if (!summaryEl) return;
    const r = typeof receiptSnapshot !== 'undefined' ? receiptSnapshot : null;
    if (!r || embedded.hidden) return;
    const firstLine = summaryEl.querySelector('.payment-line');
    if (!firstLine) return;
    let row = summaryEl.querySelector('#v67SummaryAdisyonRow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'v67SummaryAdisyonRow';
      row.className = 'payment-line v67-summary-adisyon';
      const lbl = document.createElement('span');
      lbl.textContent = 'Adisyon toplamı';
      const val = document.createElement('strong');
      val.id = 'v67SummaryAdisyonVal';
      row.append(lbl, val);
      const isGrossFirst = (firstLine.textContent || '').includes('Hesap tutarı');
      firstLine.insertAdjacentElement(isGrossFirst ? 'afterend' : 'beforebegin', row);
    }
    const valEl = row.querySelector('#v67SummaryAdisyonVal');
    if (valEl) valEl.textContent = formatMoney(r.orders);
  }

  function syncState(resetCollapse = false) {
    const r = getSnapshot();
    const visible = Boolean(r && !embedded.hidden);
    btn.hidden = !visible;
    if (!visible) {
      setExpanded(false);
      syncSummaryRow();
      return;
    }
    const items = Array.isArray(r.items) ? r.items : [];
    const qtySum = items.reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
    btnBadge.textContent = qtySum > 0 ? `${qtySum} ürün · ${formatMoney(r.orders)}` : 'Ürün yok';
    if (resetCollapse) {
      setExpanded(false);
    } else if (!panel.hidden) {
      renderPanel();
    }
    syncSummaryRow();
  }

  btn.addEventListener('click', () => {
    if (btn.hidden) return;
    setExpanded(panel.hidden);
  });

  panelClose.addEventListener('click', () => {
    setExpanded(false);
  });

  dialog.addEventListener('close', () => {
    setExpanded(false);
  });

  // Mevcut masalar.js fonksiyonlarini bozmadan senkronize ol
  if (typeof fillPendingPayment === 'function') {
    const origFillPending = fillPendingPayment;
    fillPendingPayment = function (...args) {
      const out = origFillPending.apply(this, args);
      syncState(true);
      return out;
    };
  }
  if (typeof fillPayment === 'function') {
    const origFillPayment = fillPayment;
    fillPayment = function (...args) {
      const out = origFillPayment.apply(this, args);
      syncState(true);
      return out;
    };
  }

  if (typeof updatePaymentPreview === 'function') {
    const origUpdatePreview = updatePaymentPreview;
    updatePaymentPreview = function (...args) {
      const out = origUpdatePreview.apply(this, args);
      syncSummaryRow();
      return out;
    };
  }

  const observer = new MutationObserver(() => syncState(true));
  observer.observe(embedded, { attributes: true, attributeFilter: ['hidden'] });
  if (summaryEl) {
    const summaryObserver = new MutationObserver(() => {
      if (!summaryEl.querySelector('#v67SummaryAdisyonRow')) syncSummaryRow();
    });
    summaryObserver.observe(summaryEl, { childList: true });
  }
  syncState(true);
})();
