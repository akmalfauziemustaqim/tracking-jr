let semuaDataJR = [];
let isAdminMode = false;

document.addEventListener('DOMContentLoaded', async () => {
  await initLayout('tracking-jr');
  const session = await cekSesiAdmin();
  isAdminMode = Boolean(session);

  await muatDataJR();
  aktifkanRealtimeJR();

  document.getElementById('searchInput').addEventListener('input', renderTabelJR);
  document.getElementById('statusFilter').addEventListener('change', renderTabelJR);
  document.getElementById('btnRefresh').addEventListener('click', muatDataJR);
});

async function muatDataJR() {
  const { data, error } = await db
    .from('tracking_jr')
    .select('*')
    .order('tanggal_dibuat', { ascending: false });

  if (error) {
    console.error('Gagal mengambil data tracking_jr:', error);
    document.getElementById('jrTableBody').innerHTML = `
      <tr><td colspan="7" style="text-align:center; color:#dc2626; padding:20px;">
        Gagal memuat data dari database.
      </td></tr>`;
    return;
  }

  semuaDataJR = data || [];
  renderTabelJR();
}

function aktifkanRealtimeJR() {
  db.channel('tracking-jr-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tracking_jr' }, () => {
      muatDataJR();
    })
    .subscribe();
}

function formatTanggalID(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHTML(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, function (m) {
    if (m === '&') return '&';
    if (m === '<') return '<';
    if (m === '>') return '>';
    if (m === '"') return '"';
    if (m === "'") return '';
    return m;
  });
}

function renderTabelJR() {
  const tbody = document.getElementById('jrTableBody');
  const keyword = document.getElementById('searchInput').value.toLowerCase().trim();
  const filterStatus = document.getElementById('statusFilter').value;

  const hasilFilter = semuaDataJR.filter((item) => {
    const cocokKeyword =
      (item.no_urut_form || '').toLowerCase().includes(keyword) ||
      (item.pemohon || '').toLowerCase().includes(keyword) ||
      (item.cost_center || '').toLowerCase().includes(keyword) ||
      (item.problem || '').toLowerCase().includes(keyword);

    if (!cocokKeyword) return false;

    if (filterStatus === 'waiting') return !item.status_print && !item.diserahkan_maintenance;
    if (filterStatus === 'printed') return item.status_print && !item.diserahkan_maintenance;
    if (filterStatus === 'maintenance') return item.diserahkan_maintenance;
    return true;
  });

  if (hasilFilter.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="7" style="text-align:center; color:#6b7280; padding:24px;">
        Tidak ada data JR yang sesuai filter.
      </td></tr>`;
    return;
  }

  tbody.innerHTML = hasilFilter.map((item) => {
    let statusBadgeHTML = '';
    if (item.diserahkan_maintenance) {
      statusBadgeHTML = `
        <span class="badge badge-maintenance">Sudah Diserahkan ke Maintenance</span>
        <span class="timestamp-sub">Diserahkan: ${formatTanggalID(item.waktu_serah_maintenance)}</span>
      `;
    } else if (item.status_print) {
      statusBadgeHTML = `
        <span class="badge badge-printed">Sudah Diprint (Posisi: Meja Admin)</span>
        <span class="timestamp-sub">Diprint: ${formatTanggalID(item.waktu_print)}</span>
      `;
    } else {
      statusBadgeHTML = `
        <span class="badge badge-waiting">Menunggu Print Admin</span>
        <span class="timestamp-sub">Posisi: Antrean Cetak Admin</span>
      `;
    }

    if (item.jr_selesai) {
      statusBadgeHTML += `
        <span class="timestamp-sub" style="color:#1d4ed8; font-weight:600;">
          ✓ JR Selesai (${formatTanggalID(item.waktu_jr_selesai)})
        </span>
      `;
    }

    const printBtnHTML = item.status_print
      ? `<button class="btn btn-print-done" ${!isAdminMode ? 'disabled' : ''} onclick="toggleStatusPrint(${item.id}, false)">✓ Sudah Diprint</button>`
      : `<button class="btn btn-print-action" ${!isAdminMode ? 'disabled' : ''} onclick="toggleStatusPrint(${item.id}, true)">Tandai Sudah Print</button>`;

    const kontrolAdminHTML = `
      <div class="control-box">
        <span class="kontrol-section-title">Kontrol Admin</span>
        ${printBtnHTML}
        <div class="maintenance-switch-wrapper">
          <label class="switch" title="${isAdminMode ? 'Geser untuk konfirmasi serah terima ke Maintenance' : 'Login Admin untuk mengubah status'}">
            <input
              type="checkbox"
              ${item.diserahkan_maintenance ? 'checked' : ''}
              ${!isAdminMode ? 'disabled' : ''}
              onchange="toggleMaintenance(${item.id}, this.checked)"
            />
            <span class="slider"></span>
          </label>
          <span class="switch-label ${item.diserahkan_maintenance ? 'active-text' : ''}">
            JR SUDAH DISERAHKAN MAINTENANCE
          </span>
        </div>
        ${!isAdminMode ? '<span style="font-size:10px; color:#9ca3af;">*Login Admin untuk ubah print/maintenance</span>' : ''}
      </div>
    `;

    const kontrolOperatorHTML = `
      <div class="control-box control-box-divider">
        <span class="kontrol-section-title">Kontrol Operator</span>
        <div class="maintenance-switch-wrapper">
          <label class="switch switch-operator" title="Geser jika JR sudah selesai dikerjakan">
            <input
              type="checkbox"
              ${item.jr_selesai ? 'checked' : ''}
              onchange="toggleJRSelesai(${item.id}, this.checked)"
            />
            <span class="slider"></span>
          </label>
          <span class="switch-label ${item.jr_selesai ? 'operator-active-text' : ''}">
            JR SUDAH SELESAI
          </span>
        </div>
      </div>
    `;

    return `
      <tr>
        <td class="jr-code">${escapeHTML(item.no_urut_form)}</td>
        <td style="white-space:nowrap;">${formatTanggalID(item.tanggal_dibuat)}</td>
        <td style="white-space:nowrap;">${escapeHTML(item.cost_center || '-')}</td>
        <td><strong>${escapeHTML(item.pemohon || '-')}</strong></td>
        <td class="problem-cell">${escapeHTML(item.problem || '-')}</td>
        <td>${statusBadgeHTML}</td>
        <td>
          <div class="controls-split">
            ${kontrolAdminHTML}
            ${kontrolOperatorHTML}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function toggleStatusPrint(id, statusBaru) {
  if (!isAdminMode) return;

  const updateData = {
    status_print: statusBaru,
    waktu_print: statusBaru ? new Date().toISOString() : null
  };

  const { error } = await db
    .from('tracking_jr')
    .update(updateData)
    .eq('id', id);

  if (error) {
    alert('Gagal memperbarui status print: ' + error.message);
  } else {
    await muatDataJR();
  }
}

async function toggleMaintenance(id, sudahDiserahkan) {
  if (!isAdminMode) return;

  const now = new Date().toISOString();
  const updateData = {
    diserahkan_maintenance: sudahDiserahkan,
    waktu_serah_maintenance: sudahDiserahkan ? now : null
  };

  if (sudahDiserahkan) {
    const target = semuaDataJR.find(x => x.id === id);
    if (target && !target.status_print) {
      updateData.status_print = true;
      updateData.waktu_print = now;
    }
  }

  const { error } = await db
    .from('tracking_jr')
    .update(updateData)
    .eq('id', id);

  if (error) {
    alert('Gagal memperbarui status serah terima maintenance: ' + error.message);
    await muatDataJR();
  } else {
    await muatDataJR();
  }
}

async function toggleJRSelesai(id, sudahSelesai) {
  const updateData = {
    jr_selesai: sudahSelesai,
    waktu_jr_selesai: sudahSelesai ? new Date().toISOString() : null
  };

  const { error } = await db
    .from('tracking_jr')
    .update(updateData)
    .eq('id', id);

  if (error) {
    alert('Gagal memperbarui status JR selesai: ' + error.message);
    await muatDataJR();
  } else {
    await muatDataJR();
  }
}