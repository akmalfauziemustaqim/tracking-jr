document.addEventListener('DOMContentLoaded', async () => {
  await initLayout('index');
  await muatStatistikJR();
});

async function muatStatistikJR() {
  const { data, error } = await db
    .from('tracking_jr')
    .select('status_print, diserahkan_maintenance, jr_selesai');

  if (error || !data) {
    console.error('Gagal memuat statistik JR:', error);
    return;
  }

  const total = data.length;
  const menungguPrint = data.filter(item => !item.status_print && !item.diserahkan_maintenance).length;
  const sudahDiprint = data.filter(item => item.status_print && !item.diserahkan_maintenance).length;
  const diserahkan = data.filter(item => item.diserahkan_maintenance).length;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statWaiting').textContent = menungguPrint;
  document.getElementById('statPrinted').textContent = sudahDiprint;
  document.getElementById('statMaintenance').textContent = diserahkan;
}