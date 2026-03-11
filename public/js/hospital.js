/* ============================================================
   BLOOD LINK — HOSPITAL PORTAL JS
   ============================================================ */

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const token = Auth.getToken();
    const role  = Auth.getRole();
  
    if (token && role === 'hospital') {
      const user = Auth.getUser();
      if (user && user.onboarding_done) {
        showDashboard();
      } else {
        showOnboarding();
      }
    } else {
      showAuthScreen();
    }
  });
  
  // ── SCREEN SWITCHERS ──────────────────────────────────────────
  function showAuthScreen() {
    document.getElementById('screen-auth').style.display = 'grid';
    document.getElementById('screen-onboarding').style.display = 'none';
    document.getElementById('screen-dashboard').style.display = 'none';
  }
  
  function showOnboarding() {
    document.getElementById('screen-auth').style.display = 'none';
    document.getElementById('screen-onboarding').style.display = 'flex';
    document.getElementById('screen-dashboard').style.display = 'none';
  }
  
  function showDashboard() {
    document.getElementById('screen-auth').style.display = 'none';
    document.getElementById('screen-onboarding').style.display = 'none';
    document.getElementById('screen-dashboard').style.display = 'grid';
  
    const user = Auth.getUser();
    const emailEl = document.getElementById('sidebar-email');
    if (emailEl && user) emailEl.textContent = user.email;
  
    loadRequests();
  }
  
  // ── TAB SWITCH ────────────────────────────────────────────────
  function switchTab(tab) {
    const tabs = document.querySelectorAll('.auth-tab');
    tabs.forEach((t, i) => t.classList.toggle('active', (i === 0) === (tab === 'login')));
    document.getElementById('form-login').style.display  = tab === 'login'  ? 'flex' : 'none';
    document.getElementById('form-signup').style.display = tab === 'signup' ? 'flex' : 'none';
  }
  
  // ── LOGIN ─────────────────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-login');
    setButtonLoading(btn, true);
  
    try {
      const data = await apiFetch('/auth/hospital/login', {
        method: 'POST',
        body: JSON.stringify({
          email:    document.getElementById('login-email').value.trim(),
          password: document.getElementById('login-password').value,
        }),
      });
  
      Auth.setToken(data.token);
      Auth.setRole('hospital');
      Auth.setUser({ ...data.user, onboarding_done: data.onboarding_done });
  
      showToast('Welcome back!', 'success');
      data.onboarding_done ? showDashboard() : showOnboarding();
  
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false, 'SIGN IN');
    }
  }
  
  // ── SIGNUP ────────────────────────────────────────────────────
  async function handleSignup(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-signup');
  
    const pw1 = document.getElementById('signup-password').value;
    const pw2 = document.getElementById('signup-confirm').value;
    if (pw1 !== pw2) { showToast('Passwords do not match.', 'error'); return; }
  
    setButtonLoading(btn, true);
    try {
      const data = await apiFetch('/auth/hospital/register', {
        method: 'POST',
        body: JSON.stringify({
          email:    document.getElementById('signup-email').value.trim(),
          password: pw1,
        }),
      });
  
      Auth.setToken(data.token);
      Auth.setRole('hospital');
      Auth.setUser({ ...data.user, onboarding_done: false });
  
      showToast('Account created! Set up your hospital profile.', 'success');
      showOnboarding();
  
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false, 'CREATE ACCOUNT');
    }
  }
  
  // ── ONBOARDING ────────────────────────────────────────────────
  function goToStep(n) {
    if (n === 2) {
      const name    = document.getElementById('ob-name').value.trim();
      const contact = document.getElementById('ob-contact').value.trim();
      if (!name)    { showToast('Please enter your hospital name.', 'error'); return; }
      if (!contact) { showToast('Please enter a contact number.', 'error'); return; }
    }
  
    document.querySelectorAll('.onboarding-step').forEach(s => s.classList.remove('active'));
    document.getElementById(`step-${n}`).classList.add('active');
  
    for (let i = 1; i <= 2; i++) {
      document.getElementById(`dot-${i}`).classList.toggle('done', i <= n);
    }
  }
  
  function detectLocation() {
    if (!navigator.geolocation) { showToast('Geolocation not supported.', 'error'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        document.getElementById('ob-lat').value = pos.coords.latitude.toFixed(6);
        document.getElementById('ob-lng').value = pos.coords.longitude.toFixed(6);
        showToast('Location detected!', 'success');
      },
      () => showToast('Could not detect location. Please enter manually.', 'error')
    );
  }
  
  async function submitOnboarding() {
    const lat = parseFloat(document.getElementById('ob-lat').value);
    const lng = parseFloat(document.getElementById('ob-lng').value);
    if (!lat || !lng) { showToast('Please enter your location.', 'error'); return; }
  
    const btn = document.getElementById('btn-onboard-submit');
    setButtonLoading(btn, true);
  
    try {
      await apiFetch('/hospitals/profile', {
        method: 'PUT',
        body: JSON.stringify({
          hospital_name:  document.getElementById('ob-name').value.trim(),
          contact_number: document.getElementById('ob-contact').value.trim(),
          latitude:       lat,
          longitude:      lng,
        }),
      });
  
      const user = Auth.getUser();
      Auth.setUser({ ...user, onboarding_done: true });
  
      showToast('Hospital profile saved!', 'success');
      showDashboard();
  
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false, 'COMPLETE SETUP →');
    }
  }
  
  // ── DASHBOARD NAV ─────────────────────────────────────────────
  function showSection(name, btn) {
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById(`section-${name}`).classList.add('active');
    if (btn) btn.classList.add('active');
    if (name === 'requests') loadRequests();
  }
  
  // ── LOAD REQUESTS ─────────────────────────────────────────────
  async function loadRequests() {
    const grid = document.getElementById('requests-grid');
    grid.innerHTML = `<div style="color:var(--muted);padding:40px 0;grid-column:1/-1;text-align:center"><span class="loader"></span></div>`;
  
    try {
      const data = await apiFetch('/hospitals/requests');
      const requests = data.data || [];
  
      if (!requests.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1">
            <div class="empty-icon">📋</div>
            <div class="empty-title">NO REQUESTS YET</div>
            <p class="empty-sub">You haven't posted any blood requests.<br/>
              <button class="btn btn-primary btn-sm" style="margin-top:16px" onclick="showSection('create', document.querySelectorAll('.nav-item')[1])">
                + CREATE FIRST REQUEST
              </button>
            </p>
          </div>`;
        return;
      }
  
      grid.innerHTML = requests.map(r => buildHospitalCard(r)).join('');
  
    } catch (err) {
      grid.innerHTML = `<div style="color:var(--muted);padding:40px 0;grid-column:1/-1;text-align:center">${err.message}</div>`;
      showToast(err.message, 'error');
    }
  }
  
  function buildHospitalCard(r) {
    const urgencyClass = r.urgency_level === 'Emergency' ? 'urgency-emergency' : 'urgency-standard';
    const statusClass  = r.status === 'Fulfilled' ? 'status-fulfilled' : 'status-active';
    const statusLabel  = r.status_label || (r.status === 'Fulfilled' ? 'Accepted' : 'Not Yet Accepted');
  
    return `
      <div class="request-card fade-up">
        <div class="card-blood-badge">${r.blood_group}</div>
        <span class="card-urgency ${urgencyClass}">${r.urgency_level.toUpperCase()}</span>
  
        <div class="card-hospital-name">${r.blood_group} Blood Needed</div>
        <div class="card-meta">
          <span>💉 ${r.units_needed} unit(s) requested</span>
          ${r.notes ? `<span>📝 ${r.notes}</span>` : ''}
        </div>
  
        <div class="card-footer" style="flex-direction:column;gap:12px;align-items:stretch">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="card-date">${timeAgo(r.created_at)}</span>
            <span class="status-badge ${statusClass}">${statusLabel.toUpperCase()}</span>
          </div>
          <button
            class="btn btn-danger btn-sm btn-full"
            onclick="promptDelete('${r.request_id}', event)"
            ${r.status === 'Fulfilled' ? '' : ''}
          >
            🗑 DELETE REQUEST
          </button>
        </div>
      </div>`;
  }
  
  // ── CREATE REQUEST ────────────────────────────────────────────
  async function createRequest(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-create');
    setButtonLoading(btn, true);
  
    try {
      const data = await apiFetch('/hospitals/requests', {
        method: 'POST',
        body: JSON.stringify({
          blood_group:   document.getElementById('req-blood-group').value,
          urgency_level: document.getElementById('req-urgency').value,
          units_needed:  parseInt(document.getElementById('req-units').value) || 1,
          notes:         document.getElementById('req-notes').value.trim(),
        }),
      });
  
      showToast('Request posted! Eligible donors can now see it.', 'success');
  
      // Reset form
      document.getElementById('form-create-request').reset();
  
      // Switch to requests view
      showSection('requests', document.querySelectorAll('.nav-item')[0]);
  
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false, 'POST REQUEST');
    }
  }
  
  // ── DELETE REQUEST ────────────────────────────────────────────
  let pendingDeleteId = null;
  
  function promptDelete(requestId, e) {
    e.stopPropagation();
    pendingDeleteId = requestId;
    openModal('modal-delete');
  }
  
  async function confirmDelete() {
    if (!pendingDeleteId) return;
  
    const btn = document.getElementById('btn-confirm-delete');
    setButtonLoading(btn, true);
  
    try {
      await apiFetch(`/hospitals/requests/${pendingDeleteId}`, { method: 'DELETE' });
      showToast('Request deleted.', 'success');
      closeModal('modal-delete');
      loadRequests();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false, 'DELETE');
      pendingDeleteId = null;
    }
  }