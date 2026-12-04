async function initLayout(activePage) {
  const sidebarHTML = `
    <aside class="sidebar" id="appSidebar">
      <div class="sidebar-header">
        <div class="brand-logo">KIA</div>
        <div class="brand-text">
          <h2>System Portal</h2>
          <span>Operational & JR Monitor</span>
        </div>
        <button class="sidebar-close-btn" id="closeSidebarBtn" aria-label="Tutup Menu">×</button>
      </div>

      <div class="sidebar-section-label">MENU UTAMA</div>
      <nav class="sidebar-nav">
        <a href="./index.html" class="nav-item ${activePage === 'index' ? 'active' : ''}">
          <span class="nav-icon">▦</span>
          <span>Dashboard Utama</span>
        </a>
        <a href="./tracking-jr.html" class="nav-item ${activePage === 'tracking-jr' ? 'active' : ''}">
          <span class="nav-icon">☰</span>
          <span>Tracking JR</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <div class="role-badge" id="roleStatusBadge">Mode: Operator (Baca Saja)</div>
        <button id="btnOpenLogin" class="btn btn-outline-light btn-full">Login Admin</button>
        <button id="btnLogoutAdmin" class="btn btn-danger btn-full hidden">Logout Admin</button>
      </div>
    </aside>

    <div class="sidebar-overlay" id="sidebarOverlay"></div>

    <div class="modal-backdrop hidden" id="loginModal">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Login Administrator</h3>
          <button class="modal-close" id="closeLoginModal">×</button>
        </div>
        <form id="adminLoginForm">
          <div class="form-group">
            <label for="adminEmail">Email Admin</label>
            <input type="email" id="adminEmail" placeholder="admin@kia.co.id" required />
          </div>
          <div class="form-group">
            <label for="adminPassword">Password</label>
            <input type="password" id="adminPassword" placeholder="••••••••" required />
          </div>
          <p class="error-text hidden" id="loginErrorMsg"></p>
          <button type="submit" class="btn btn-primary btn-full" id="btnSubmitLogin">Masuk sebagai Admin</button>
        </form>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('afterbegin', sidebarHTML);

  const sidebar = document.getElementById('appSidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const openBtn = document.getElementById('openSidebarBtn');
  const closeBtn = document.getElementById('closeSidebarBtn');

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      sidebar.classList.add('open');
      overlay.classList.add('active');
    });
  }
  const closeSidebar = () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  };
  if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
  if (overlay) overlay.addEventListener('click', closeSidebar);

  const loginModal = document.getElementById('loginModal');
  const btnOpenLogin = document.getElementById('btnOpenLogin');
  const closeLoginModal = document.getElementById('closeLoginModal');
  const btnLogoutAdmin = document.getElementById('btnLogoutAdmin');
  const loginForm = document.getElementById('adminLoginForm');
  const loginErrorMsg = document.getElementById('loginErrorMsg');

  btnOpenLogin.addEventListener('click', () => {
    loginErrorMsg.classList.add('hidden');
    loginModal.classList.remove('hidden');
  });

  closeLoginModal.addEventListener('click', () => loginModal.classList.add('hidden'));

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnSubmit = document.getElementById('btnSubmitLogin');
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Memproses...';
    loginErrorMsg.classList.add('hidden');

    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;

    const { error } = await db.auth.signInWithPassword({ email, password });

    btnSubmit.disabled = false;
    btnSubmit.textContent = 'Masuk sebagai Admin';

    if (error) {
      loginErrorMsg.textContent = 'Login gagal: Email atau password salah.';
      loginErrorMsg.classList.remove('hidden');
    } else {
      loginModal.classList.add('hidden');
      window.location.reload();
    }
  });

  btnLogoutAdmin.addEventListener('click', async () => {
    await db.auth.signOut();
    window.location.reload();
  });

  const session = await cekSesiAdmin();
  const roleBadge = document.getElementById('roleStatusBadge');
  if (session) {
    roleBadge.textContent = `Admin: ${session.user.email}`;
    roleBadge.classList.add('is-admin');
    btnOpenLogin.classList.add('hidden');
    btnLogoutAdmin.classList.remove('hidden');
  }
}