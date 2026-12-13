/* Beta Playstation V68 — Masa Ayarlari penceresine guvenli Masayi Sil (pasife alma) butonu.
   Acik hesabi olan masa silinemez; gecmis raporlar ve tahsilat kayitlari korunur. */
(() => {
  'use strict';

  const dialog = document.getElementById('tableDialog');
  const form = document.getElementById('tableForm');
  const tableIdInput = document.getElementById('tableId');
  const footer = form?.querySelector('.row.end');
  if (!dialog || !form || !tableIdInput || !footer) return;
  if (document.getElementById('betaDeleteTableBtn')) return;

  // Footer icindeki mevcut butonlari (Vazgec / Kaydet) sag gruba al, sola Masayi Sil ekle.
  footer.classList.add('v68-footer-row');
  const rightGroup = document.createElement('div');
  rightGroup.className = 'v68-footer-right';
  while (footer.firstChild) rightGroup.appendChild(footer.firstChild);

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.id = 'betaDeleteTableBtn';
  deleteBtn.textContent = '🗑️ Masayı Sil';
  deleteBtn.hidden = true;

  const note = document.createElement('p');
  note.id = 'betaDeleteTableNote';
  note.hidden = true;
  note.setAttribute('role', 'status');

  footer.append(deleteBtn, rightGroup);
  footer.parentNode.insertBefore(note, footer);

  let deleting = false;

  function findCurrentTable() {
    const id = tableIdInput.value?.trim();
    if (!id || typeof state === 'undefined' || !Array.isArray(state.tables)) return null;
    return state.tables.find((t) => String(t.id) === String(id)) || null;
  }

  function syncDeleteButton() {
    const t = findCurrentTable();
    if (!t) {
      deleteBtn.hidden = true;
      deleteBtn.disabled = false;
      note.hidden = true;
      note.textContent = '';
      return;
    }
    deleteBtn.hidden = false;
    const isOpen = typeof active === 'function' && Boolean(active(t));
    deleteBtn.disabled = deleting || isOpen;
    if (isOpen) {
      note.hidden = false;
      note.textContent = 'Bu masada açık hesap var. Masayı silmek için önce hesabı kapatmalısınız.';
    } else {
      note.hidden = true;
      note.textContent = '';
    }
  }

  async function deactivateTable(tableId) {
    // 1) Tercih edilen guvenli Sunucu RPC'si (admin kontrolu + acik hesap kilidi)
    const rpc = await db.rpc('cafe_delete_table_v68', { p_table_id: tableId });
    if (!rpc.error) return;

    // RPC henuz Supabase'de olusturulmamissa direkt RLS update dene
    const code = String(rpc.error.code || '');
    const text = String(rpc.error.message || '');
    const missingFn =
      code === 'PGRST202' ||
      code === '42883' ||
      text.toLowerCase().includes('could not find the function') ||
      text.toLowerCase().includes('does not exist');

    if (!missingFn) throw rpc.error;

    const direct = await db
      .from('cafe_tables')
      .update({ active: false })
      .eq('id', tableId)
      .select('id');

    if (direct.error) {
      throw new Error(
        'Masayı silmek için Supabase SQL Editor\'de "masa-sil-v68.sql" kodunu bir kez çalıştırmanız gerekiyor. (' +
          direct.error.message +
          ')'
      );
    }
    if (!Array.isArray(direct.data) || !direct.data.length) {
      throw new Error(
        'Masayı silmek için Supabase SQL Editor\'de "masa-sil-v68.sql" kodunu bir kez çalıştırmanız gerekiyor.'
      );
    }
  }

  deleteBtn.addEventListener('click', async () => {
    if (deleting) return;
    const t = findCurrentTable();
    if (!t) return;
    if (typeof active === 'function' && active(t)) {
      syncDeleteButton();
      alert('Bu masada açık hesap var. Önce hesabı kapatmalısınız.');
      return;
    }

    const ok = confirm(
      `"${t.name}" masası silinsin mi?\n\nMasa plandan kaldırılacak. Bu masaya ait geçmiş kapanış raporları ve tahsilat kayıtları korunur.`
    );
    if (!ok) return;

    deleting = true;
    deleteBtn.disabled = true;
    const origText = deleteBtn.textContent;
    deleteBtn.textContent = 'Siliniyor…';

    try {
      await deactivateTable(t.id);

      // Kayitli yerlesim pozisyonunu temizle
      if (typeof getGridPositions === 'function' && typeof setGridPositions === 'function') {
        const pos = getGridPositions();
        if (pos && Object.prototype.hasOwnProperty.call(pos, t.id)) {
          delete pos[t.id];
          setGridPositions(pos);
        }
      }
      if (typeof bulkSelected !== 'undefined' && bulkSelected?.delete) {
        bulkSelected.delete(t.id);
      }

      dialog.close();
      if (typeof reload === 'function') await reload(true);
      if (typeof msg === 'function') msg(`"${t.name}" masası silindi.`);
    } catch (err) {
      const message = 'Masa silinemedi: ' + (err?.message || err);
      if (typeof msg === 'function') msg(message, true);
      alert(message);
    } finally {
      deleting = false;
      deleteBtn.textContent = origText;
      syncDeleteButton();
    }
  });

  if (typeof editTable === 'function') {
    const origEdit = editTable;
    editTable = function (...args) {
      const out = origEdit.apply(this, args);
      syncDeleteButton();
      return out;
    };
  }

  const newTableBtn = document.getElementById('newTable');
  if (newTableBtn) {
    newTableBtn.addEventListener('click', () => setTimeout(syncDeleteButton, 0));
  }

  const observer = new MutationObserver(() => syncDeleteButton());
  observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  syncDeleteButton();
})();
