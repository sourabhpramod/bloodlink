/* ============================================================
   BLOOD LINK — DONOR PORTAL JS
   ============================================================ */

// ── INIT ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // Set max date for last donation to today
    const maxDate = new Date().toISOString().split('T')[0];
    const lastDonEl = document.getElementById('ob-last-donation');
    if (lastDonEl) lastDonEl.max = maxDate;
  
    const token = Auth.getToken();
    const role  = Auth.getRole();
  
    if (token && role === 'donor') {
      // Already logged in — check if onboarding done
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
  
  // ── TAB SWITCH (Login / Signup) ───────────────────────────────
  function switchTab(tab) {
    const tabs = document.querySelectorAll('.auth-tab');
    tabs.forEach((t, i) => t.classList.toggle('active', (i === 0) === (tab === 'login')));
  
    document.getElementById('form-login').style.display = tab === 'login' ? 'flex' : 'none';
    document.getElementById('form-signup').style.display = tab === 'signup' ? 'flex' : 'none';
  }
  
  // ── LOGIN ─────────────────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-login');
    setButtonLoading(btn, true);
  
    try {
      const data = await apiFetch('/auth/donor/login', {
        method: 'POST',
        body: JSON.stringify({
          email:    document.getElementById('login-email').value.trim(),
          password: document.getElementById('login-password').value,
        }),
      });
  
      Auth.setToken(data.token);
      Auth.setRole('donor');
      Auth.setUser({ ...data.user, onboarding_done: data.onboarding_done });
  
      showToast('Welcome back!', 'success');
  
      if (data.onboarding_done) {
        showDashboard();
      } else {
        showOnboarding();
      }
  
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
      const data = await apiFetch('/auth/donor/register', {
        method: 'POST',
        body: JSON.stringify({
          email:    document.getElementById('signup-email').value.trim(),
          password: pw1,
        }),
      });
  
      Auth.setToken(data.token);
      Auth.setRole('donor');
      Auth.setUser({ ...data.user, onboarding_done: false });
  
      showToast('Account created! Let\'s set up your profile.', 'success');
      showOnboarding();
  
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false, 'CREATE ACCOUNT');
    }
  }
  
  // ── ONBOARDING STEPS ──────────────────────────────────────────
  function goToStep(n) {
    // Validate current step before advancing
    if (n === 2) {
      const name   = document.getElementById('ob-name').value.trim();
      const age    = parseInt(document.getElementById('ob-age').value);
      const weight = parseInt(document.getElementById('ob-weight').value);
      if (!name) { showToast('Please enter your name.', 'error'); return; }
      if (!age || age < 18) { showToast('You must be at least 18 years old.', 'error'); return; }
      if (!weight || weight < 45) { showToast('Weight must be at least 45kg to donate.', 'error'); return; }
    }
    if (n === 3) {
      const bg = document.getElementById('ob-blood-group').value;
      if (!bg) { showToast('Please select your blood group.', 'error'); return; }
    }
  
    document.querySelectorAll('.onboarding-step').forEach(s => s.classList.remove('active'));
    document.getElementById(`step-${n}`).classList.add('active');
  
    // Update dots
    for (let i = 1; i <= 3; i++) {
      document.getElementById(`dot-${i}`).classList.toggle('done', i <= n);
    }
  }
  
  function detectLocation() {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported by your browser.', 'error');
      return;
    }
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
  
    if (!lat || !lng) { showToast('Please enter your location coordinates.', 'error'); return; }
  
    const btn = document.getElementById('btn-onboard-submit');
    setButtonLoading(btn, true);
  
    try {
      const lastDonation = document.getElementById('ob-last-donation').value;
      await apiFetch('/donors/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name:               document.getElementById('ob-name').value.trim(),
          age:                parseInt(document.getElementById('ob-age').value),
          weight:             parseInt(document.getElementById('ob-weight').value),
          blood_group:        document.getElementById('ob-blood-group').value,
          last_donation_date: lastDonation || null,
          latitude:           lat,
          longitude:          lng,
        }),
      });
  
      // Update stored user to mark onboarding done
      const user = Auth.getUser();
      Auth.setUser({ ...user, onboarding_done: true });
  
      showToast('Profile saved! Welcome to Blood Link.', 'success');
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
    if (name === 'profile')  loadProfile();
  }
  
  // ── LOAD REQUESTS ─────────────────────────────────────────────
  async function loadRequests() {
    const grid = document.getElementById('requests-grid');
    grid.innerHTML = `<div style="color:var(--muted);padding:40px 0;grid-column:1/-1;text-align:center">
      <span class="loader"></span>
    </div>`;
  
    try {
      const data = await apiFetch('/donors/requests');
      const requests = data.data || [];
  
      if (!requests.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1">
            <div class="empty-icon">🩸</div>
            <div class="empty-title">ALL CLEAR</div>
            <p class="empty-sub">No matching blood requests in your area right now.<br/>Check back soon.</p>
          </div>`;
        return;
      }
  
      grid.innerHTML = requests.map(r => buildRequestCard(r)).join('');
  
    } catch (err) {
      grid.innerHTML = `<div style="color:var(--muted);padding:40px 0;grid-column:1/-1;text-align:center">${err.message}</div>`;
      showToast(err.message, 'error');
    }
  }
  
  function buildRequestCard(r) {
    const urgencyClass = r.urgency_level === 'Emergency' ? 'urgency-emergency' : 'urgency-standard';
    return `
      <div class="request-card fade-up" onclick="openRequestModal(${JSON.stringify(r).replace(/"/g, '&quot;')})">
        <div class="card-blood-badge">${r.blood_group}</div>
        <span class="card-urgency ${urgencyClass}">${r.urgency_level.toUpperCase()}</span>
        <div class="card-hospital-name">${r.hospital?.name || 'Hospital'}</div>
        <div class="card-meta">
          <span>📍 ${r.hospital?.coordinates ? 'Nearby location' : 'Location available'}</span>
          <span>🏥 ${r.units_needed} unit(s) needed</span>
          ${r.notes ? `<span>📝 ${r.notes}</span>` : ''}
        </div>
        <div class="card-footer">
          <span class="card-date">${timeAgo(r.created_at)}</span>
          <span class="status-badge status-active">OPEN</span>
        </div>
      </div>`;
  }
  
  // ── REQUEST DETAIL MODAL ──────────────────────────────────────
  let activeRequestId = null;
  
  function openRequestModal(r) {
    activeRequestId = r.request_id;
  
    document.getElementById('modal-blood-badge').textContent = r.blood_group;
    document.getElementById('modal-title').textContent = r.hospital?.name || 'Blood Request';
    document.getElementById('modal-subtitle').textContent =
      `${r.urgency_level} · ${timeAgo(r.created_at)}`;
  
    const urgencyClass = r.urgency_level === 'Emergency' ? 'urgency-emergency' : 'urgency-standard';
  
    document.getElementById('modal-details').innerHTML = `
      <div class="detail-row">
        <span class="detail-key">BLOOD GROUP</span>
        <span class="detail-val">${r.blood_group}</span>
      </div>
      <div class="detail-row">
        <span class="detail-key">URGENCY</span>
        <span class="detail-val"><span class="card-urgency ${urgencyClass}" style="position:static">${r.urgency_level}</span></span>
      </div>
      <div class="detail-row">
        <span class="detail-key">UNITS NEEDED</span>
        <span class="detail-val">${r.units_needed}</span>
      </div>
      <div class="detail-row">
        <span class="detail-key">HOSPITAL</span>
        <span class="detail-val">${r.hospital?.name || '—'}</span>
      </div>
      <div class="detail-row">
        <span class="detail-key">CONTACT</span>
        <span class="detail-val">${r.hospital?.contact || '—'}</span>
      </div>
      ${r.hospital?.coordinates ? `
      <div class="detail-row">
        <span class="detail-key">LOCATION</span>
        <span class="detail-val">${r.hospital.coordinates[1].toFixed(4)}, ${r.hospital.coordinates[0].toFixed(4)}</span>
      </div>` : ''}
      ${r.notes ? `
      <div class="detail-row">
        <span class="detail-key">NOTES</span>
        <span class="detail-val">${r.notes}</span>
      </div>` : ''}
      <div class="detail-row">
        <span class="detail-key">POSTED</span>
        <span class="detail-val">${formatDate(r.created_at)}</span>
      </div>
    `;
  
    document.getElementById('modal-actions').innerHTML = `
      <button class="btn btn-success" style="flex:1" onclick="respondToRequest('accept')">
        ✓ I CAN HELP
      </button>
      <button class="btn btn-danger" style="flex:1" onclick="respondToRequest('decline')">
        ✕ NOT AVAILABLE
      </button>
    `;
  
    openModal('modal-request');
  }
  
  async function respondToRequest(action) {
    if (!activeRequestId) return;
  
    const btns = document.querySelectorAll('#modal-actions .btn');
    btns.forEach(b => b.disabled = true);
  
    try {
      const data = await apiFetch(`/donors/requests/${activeRequestId}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
  
      showToast(data.message, 'success');
      closeModal('modal-request');
      loadRequests(); // refresh cards
  
    } catch (err) {
      showToast(err.message, 'error');
      btns.forEach(b => b.disabled = false);
    }
  }
  
  // ── LOAD PROFILE ──────────────────────────────────────────────
  async function loadProfile() {
    const container = document.getElementById('profile-content');
    container.innerHTML = `<div style="color:var(--muted);padding:40px 0;grid-column:1/-1;text-align:center"><span class="loader"></span></div>`;
  
    try {
      const data = await apiFetch('/donors/profile');
      const d = data.data;
      const elig = d.eligibility;
  
      container.innerHTML = `
        <!-- Eligibility Banner -->
        <div class="eligibility-banner ${elig.eligible ? 'eligible' : 'ineligible'}">
          <div class="eligibility-icon">${elig.eligible ? '✅' : '⏳'}</div>
          <div class="eligibility-text">
            <h3>${elig.eligible ? 'ELIGIBLE TO DONATE' : `${elig.days_left} DAYS REMAINING`}</h3>
            <p>${elig.eligible
              ? 'You are currently eligible. Requests in your area are shown on the dashboard.'
              : `You donated recently. You can donate again in ${elig.days_left} day(s).`
            }</p>
          </div>
        </div>
  
        <!-- Personal Info -->
        <div class="profile-card">
          <div class="profile-card-title">PERSONAL INFORMATION</div>
          <div class="profile-field">
            <span class="profile-field-label">FULL NAME</span>
            <span class="profile-field-val">${d.name || '—'}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-label">EMAIL</span>
            <span class="profile-field-val">${d.email || '—'}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-label">AGE</span>
            <span class="profile-field-val">${d.age ? d.age + ' years' : '—'}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-label">WEIGHT</span>
            <span class="profile-field-val">${d.weight ? d.weight + ' kg' : '—'}</span>
          </div>
        </div>
  
        <!-- Donation Info -->
        <div class="profile-card">
          <div class="profile-card-title">DONATION INFO</div>
          <div class="profile-field">
            <span class="profile-field-label">BLOOD GROUP</span>
            <span class="profile-field-val" style="font-family:var(--font-display);font-size:28px;color:var(--red)">${d.blood_group || '—'}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-label">LAST DONATION</span>
            <span class="profile-field-val">${formatDate(d.last_donation_date)}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-label">LOCATION (LAT, LNG)</span>
            <span class="profile-field-val">${d.location ? `${d.location[1]?.toFixed(4)}, ${d.location[0]?.toFixed(4)}` : '—'}</span>
          </div>
        </div>
      `;
  
    } catch (err) {
      container.innerHTML = `<div style="color:var(--muted);grid-column:1/-1">${err.message}</div>`;
    }
  }