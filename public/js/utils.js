/* ============================================================
   BLOOD LINK — SHARED UTILITIES
   API layer, JWT token management, toasts, helpers
   ============================================================ */

   const API_BASE = '/api';

   // ── TOKEN MANAGEMENT ─────────────────────────────────────────
   const Auth = {
     setToken(token) { localStorage.setItem('bl_token', token); },
     getToken()      { return localStorage.getItem('bl_token'); },
     removeToken()   { localStorage.removeItem('bl_token'); },
   
     setUser(user)   { localStorage.setItem('bl_user', JSON.stringify(user)); },
     getUser()       {
       try { return JSON.parse(localStorage.getItem('bl_user')); }
       catch { return null; }
     },
     removeUser()    { localStorage.removeItem('bl_user'); },
   
     setRole(role)   { localStorage.setItem('bl_role', role); },
     getRole()       { return localStorage.getItem('bl_role'); },
     removeRole()    { localStorage.removeItem('bl_role'); },
   
     logout() {
       this.removeToken();
       this.removeUser();
       this.removeRole();
       window.location.href = '/';
     },
   
     requireAuth(expectedRole) {
       const token = this.getToken();
       const role  = this.getRole();
       if (!token) { window.location.href = '/'; return false; }
       if (expectedRole && role !== expectedRole) { window.location.href = '/'; return false; }
       return true;
     }
   };
   
   // ── API FETCH WRAPPER ─────────────────────────────────────────
   async function apiFetch(path, options = {}) {
     const token = Auth.getToken();
   
     const headers = {
       'Content-Type': 'application/json',
       ...(token ? { Authorization: `Bearer ${token}` } : {}),
       ...(options.headers || {}),
     };
   
     const res = await fetch(API_BASE + path, { ...options, headers });
     const data = await res.json().catch(() => ({}));
   
     if (!res.ok) {
       throw new Error(data.message || `HTTP ${res.status}`);
     }
   
     return data;
   }
   
   // ── TOAST NOTIFICATIONS ───────────────────────────────────────
   function showToast(message, type = 'info') {
     let container = document.getElementById('toast-container');
     if (!container) {
       container = document.createElement('div');
       container.id = 'toast-container';
       container.className = 'toast-container';
       document.body.appendChild(container);
     }
   
     const icons = { success: '✓', error: '✕', info: 'ℹ' };
   
     const toast = document.createElement('div');
     toast.className = `toast ${type}`;
     toast.innerHTML = `<span>${icons[type] || icons.info}</span> ${message}`;
     container.appendChild(toast);
   
     setTimeout(() => {
       toast.style.animation = 'slideIn 0.3s ease reverse';
       setTimeout(() => toast.remove(), 300);
     }, 3500);
   }
   
   // ── BUTTON LOADING STATE ──────────────────────────────────────
   function setButtonLoading(btn, loading, text = '') {
     if (loading) {
       btn.disabled = true;
       btn.dataset.originalText = btn.innerHTML;
       btn.innerHTML = `<span class="loader"></span>`;
     } else {
       btn.disabled = false;
       btn.innerHTML = text || btn.dataset.originalText || text;
     }
   }
   
   // ── DATE HELPERS ──────────────────────────────────────────────
   function timeAgo(dateStr) {
     const d = new Date(dateStr);
     const now = new Date();
     const mins = Math.floor((now - d) / 60000);
     if (mins < 1)   return 'just now';
     if (mins < 60)  return `${mins}m ago`;
     if (mins < 1440) return `${Math.floor(mins/60)}h ago`;
     return `${Math.floor(mins/1440)}d ago`;
   }
   
   function formatDate(dateStr) {
     if (!dateStr) return 'Never';
     return new Date(dateStr).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
   }
   
   // ── MODAL HELPERS ─────────────────────────────────────────────
   function openModal(id) {
     const m = document.getElementById(id);
     if (m) m.classList.add('open');
   }
   
   function closeModal(id) {
     const m = document.getElementById(id);
     if (m) m.classList.remove('open');
   }
   
   // Close modals on overlay click
   document.addEventListener('click', (e) => {
     if (e.target.classList.contains('modal-overlay')) {
       e.target.classList.remove('open');
     }
   });