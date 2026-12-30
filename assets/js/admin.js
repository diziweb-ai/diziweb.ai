/* ==========================================================================
   Diziweb.pro — Admin Control Center JavaScript
   Full CRUD for Leads, Services, Portfolio, FAQs, Settings + CSV/JSON Backup.
   ========================================================================== */

(function () {
  'use strict';

  const AUTH_KEY = 'diziweb_admin_session';
  const store = window.DiziwebStore;

  const loginShell = document.getElementById('loginShell');
  const adminApp = document.getElementById('adminApp');
  const otpStepEmail = document.getElementById('otpStepEmail');
  const otpStepCode = document.getElementById('otpStepCode');
  const loginEmailInput = document.getElementById('loginEmail');
  const otpInput = document.getElementById('otpInput');
  const sendOtpBtn = document.getElementById('sendOtpBtn');
  const verifyOtpBtn = document.getElementById('verifyOtpBtn');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const changeEmailBtn = document.getElementById('changeEmailBtn');
  const otpSentNote = document.getElementById('otpSentNote');
  const loginStatus = document.getElementById('loginStatus');
  const loginError = document.getElementById('loginError');
  const loginCodeStatus = document.getElementById('loginCodeStatus');
  const loginCodeError = document.getElementById('loginCodeError');
  const sidebar = document.getElementById('sidebar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const pageTitle = document.getElementById('pageTitle');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const toastEl = document.getElementById('toast');

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.add('open');
  }

  function closeModal() {
    modalBackdrop.classList.remove('open');
    modalBody.innerHTML = '';
  }

  document.getElementById('modalClose').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  // Neon PostgreSQL Email OTP Authentication
  let resendTimer = null;
  let activeOtpEmail = 'diziweb.pro@gmail.com';

  function setMsg(el, msg) {
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.style.display = 'block';
    } else {
      el.textContent = '';
      el.style.display = 'none';
    }
  }

  function clearResendTimer() {
    if (resendTimer) {
      clearInterval(resendTimer);
      resendTimer = null;
    }
  }

  function startResendCooldown(seconds) {
    clearResendTimer();
    let left = seconds || 45;
    if (!resendOtpBtn) return;
    resendOtpBtn.disabled = true;
    resendOtpBtn.textContent = `Resend OTP (${left}s)`;
    resendTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearResendTimer();
        resendOtpBtn.disabled = false;
        resendOtpBtn.textContent = 'Resend OTP';
      } else {
        resendOtpBtn.textContent = `Resend OTP (${left}s)`;
      }
    }, 1000);
  }

  function setAuthed(val, token) {
    if (val) {
      if (token) localStorage.setItem(AUTH_KEY, token);
      loginShell.classList.add('hidden');
      adminApp.classList.remove('hidden');
      clearResendTimer();
      renderAll();
      if (store && typeof store.syncFromServer === 'function') {
        store.syncFromServer().then((merged) => {
          if (merged) renderAll();
        });
      }
    } else {
      localStorage.removeItem(AUTH_KEY);
      adminApp.classList.add('hidden');
      loginShell.classList.remove('hidden');
      otpStepCode.classList.add('hidden');
      otpStepEmail.classList.remove('hidden');
      if (otpInput) otpInput.value = '';
    }
  }

  async function requestOtp(email, isResend) {
    const statusTarget = isResend ? loginCodeStatus : loginStatus;
    const errorTarget = isResend ? loginCodeError : loginError;
    const btn = isResend ? resendOtpBtn : sendOtpBtn;

    setMsg(loginError, '');
    setMsg(loginStatus, '');
    setMsg(loginCodeError, '');
    setMsg(loginCodeStatus, '');

    if (btn) btn.disabled = true;
    const origLabel = btn ? btn.textContent : '';
    if (btn) btn.textContent = isResend ? 'Sending...' : 'Sending OTP...';

    try {
      const resp = await fetch('/api/auth-send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.sent) {
        throw new Error(data.error || 'Could not send OTP. Please check Neon & SMTP/Resend settings on Vercel.');
      }

      activeOtpEmail = email;
      otpStepEmail.classList.add('hidden');
      otpStepCode.classList.remove('hidden');
      if (otpSentNote) {
        otpSentNote.innerHTML = `6-digit OTP sent to <strong>${esc(email)}</strong>. Valid for 10 minutes (also check Spam/Promotions).`;
      }
      setMsg(loginCodeStatus, data.message || `6-digit OTP sent to ${email}.`);
      startResendCooldown(45);
      if (otpInput) {
        otpInput.value = '';
        otpInput.focus();
      }
    } catch (err) {
      setMsg(errorTarget, err.message || 'Unable to reach /api/auth-send-otp. Deploy to Vercel with DATABASE_URL and SMTP/Resend env vars.');
    } finally {
      if (btn && (!isResend || !resendTimer)) {
        btn.disabled = false;
        btn.textContent = origLabel;
      }
    }
  }

  otpStepEmail.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = loginEmailInput.value.trim().toLowerCase();
    if (!email) {
      setMsg(loginError, 'Please enter the authorized admin email.');
      return;
    }
    requestOtp(email, false);
  });

  if (resendOtpBtn) {
    resendOtpBtn.addEventListener('click', () => {
      if (resendOtpBtn.disabled) return;
      requestOtp(activeOtpEmail || loginEmailInput.value.trim().toLowerCase(), true);
    });
  }

  if (changeEmailBtn) {
    changeEmailBtn.addEventListener('click', () => {
      clearResendTimer();
      setMsg(loginCodeError, '');
      setMsg(loginCodeStatus, '');
      otpStepCode.classList.add('hidden');
      otpStepEmail.classList.remove('hidden');
      sendOtpBtn.disabled = false;
      sendOtpBtn.textContent = 'Send 6-Digit OTP →';
      loginEmailInput.focus();
    });
  }

  if (otpInput) {
    otpInput.addEventListener('input', () => {
      otpInput.value = otpInput.value.replace(/\D/g, '').slice(0, 6);
    });
  }

  otpStepCode.addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg(loginCodeError, '');
    setMsg(loginCodeStatus, '');

    const otp = (otpInput.value || '').replace(/\D/g, '');
    if (otp.length !== 6) {
      setMsg(loginCodeError, 'Please enter the exact 6-digit OTP.');
      return;
    }

    verifyOtpBtn.disabled = true;
    verifyOtpBtn.textContent = 'Verifying...';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      const resp = await fetch('/api/auth-verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: activeOtpEmail, otp }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.authenticated) {
        throw new Error(data.error || 'Invalid or expired OTP.');
      }

      setAuthed(true, data.token || '');
      showToast('Signed in via Neon Email OTP!');
    } catch (err) {
      if (err && err.name === 'AbortError') {
        setMsg(loginCodeError, 'Verification timed out (server took too long). Please click Verify & Sign In again.');
      } else {
        setMsg(loginCodeError, err.message || 'Verification failed. Please try again.');
      }
    } finally {
      verifyOtpBtn.disabled = false;
      verifyOtpBtn.textContent = 'Verify & Sign In';
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    const token = localStorage.getItem(AUTH_KEY) || '';
    try {
      await fetch('/api/auth-logout', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
    } catch {
      // ignore network errors on logout and clear local session
    }
    setAuthed(false);
    showToast('Signed out safely.');
  });

  async function checkExistingSession() {
    const token = localStorage.getItem(AUTH_KEY) || '';
    try {
      const resp = await fetch('/api/auth-check', {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data.authenticated) {
        setAuthed(true);
        return;
      }
      if (token) localStorage.removeItem(AUTH_KEY);
    } catch {
      // API not reachable (e.g. local static preview without Vercel serverless)
    }
    setAuthed(false);
  }

  // Tabs Navigation
  const tabTitles = {
    overview: 'Dashboard Overview',
    leads: 'Leads & Contact Form Inbox',
    services: 'Services Manager',
    portfolio: 'Solutions & Portfolio Manager',
    faqs: 'FAQs Manager',
    aisupport: 'AI Support Assistant & Auto-Reply',
    settings: 'Site Settings & Backup'
  };

  function switchTab(tab) {
    document.querySelectorAll('.side-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === 'tab-' + tab);
    });
    pageTitle.textContent = tabTitles[tab] || 'Dashboard';
    sidebar.classList.remove('open');
  }

  document.querySelectorAll('.side-link').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.jump));
  });
  mobileMenuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));

  // Render All Views
  function renderAll() {
    const state = store.loadState();
    renderOverview(state);
    renderLeads(state);
    renderServices(state);
    renderPortfolio(state);
    renderFaqs(state);
    renderAiSupport(state);
    renderSettings(state);

    const newCount = state.leads.filter((l) => l.status === 'New').length;
    document.getElementById('newLeadsBadge').textContent = newCount;
    document.getElementById('servicesCount').textContent = state.services.length;
    document.getElementById('portfolioCount').textContent = state.portfolio.length;
    document.getElementById('faqsCount').textContent = state.faqs.length;
    const aiBadge = document.getElementById('aiChatsBadge');
    if (aiBadge) aiBadge.textContent = ((state.aiSupport && state.aiSupport.chats) || []).filter((c) => c.status !== 'Resolved').length;
  }

  // Overview
  function renderOverview(state) {
    const total = state.leads.length;
    const newLeads = state.leads.filter((l) => l.status === 'New').length;
    const won = state.leads.filter((l) => l.status === 'Won').length;
    const conv = total ? Math.round((won / total) * 100) : 0;

    document.getElementById('kpiTotalLeads').textContent = total;
    document.getElementById('kpiNewLeadsNote').textContent = newLeads + ' new awaiting follow-up';
    document.getElementById('kpiWonLeads').textContent = won;
    document.getElementById('kpiConvRate').textContent = conv + '% conversion rate';
    document.getElementById('kpiServices').textContent = state.services.filter((s) => s.active !== false).length;
    document.getElementById('kpiPortfolio').textContent = state.portfolio.filter((p) => p.active !== false).length;

    const recent = state.leads.slice(0, 5);
    document.getElementById('recentLeadsBody').innerHTML = recent.length
      ? recent.map((l) => `
        <tr>
          <td><strong>${esc(l.name)}</strong><br><small style="color:#64748b">${esc(l.email)}</small></td>
          <td>${esc(l.service)}</td>
          <td>${esc(l.source)}</td>
          <td><span class="status-badge status-${esc(l.status)}">${esc(l.status)}</span></td>
        </tr>`).join('')
      : '<tr><td colspan="4" style="text-align:center;color:#64748b;">No leads yet.</td></tr>';

    const statuses = [
      { key: 'New', cls: '' },
      { key: 'Contacted', cls: 'amber' },
      { key: 'Proposal', cls: '' },
      { key: 'Won', cls: 'green' },
      { key: 'Closed', cls: 'slate' }
    ];
    document.getElementById('pipelineBars').innerHTML = statuses.map((st) => {
      const cnt = state.leads.filter((l) => l.status === st.key).length;
      const pct = total ? Math.round((cnt / total) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-meta"><span>${st.key}</span><span>${cnt} (${pct}%)</span></div>
          <div class="bar-track"><div class="bar-fill ${st.cls}" style="width:${pct}%"></div></div>
        </div>`;
    }).join('');
  }

  // Leads Table
  function renderLeads(state) {
    const q = (document.getElementById('leadSearch').value || '').toLowerCase();
    const filter = document.getElementById('leadStatusFilter').value;
    const rows = state.leads.filter((l) => {
      const statusOk = filter === 'ALL' || l.status === filter;
      const textOk = !q || [l.id, l.name, l.email, l.company, l.service, l.message].join(' ').toLowerCase().includes(q);
      return statusOk && textOk;
    });

    const tbody = document.getElementById('leadsTableBody');
    tbody.innerHTML = rows.length ? rows.map((l) => `
      <tr>
        <td><code>${esc(l.id)}</code></td>
        <td>
          <strong>${esc(l.name)}</strong><br>
          <small style="color:#64748b">${esc(l.email)}${l.company ? ' · ' + esc(l.company) : ''}</small>
        </td>
        <td>${esc(l.service)}<br><small style="color:#059669;font-weight:600">${esc(l.budget)}</small></td>
        <td>${esc(l.source)}</td>
        <td>
          <select class="select" data-lead-status="${esc(l.id)}" style="padding:5px 8px;font-size:0.8rem;">
            ${['New', 'Contacted', 'Proposal', 'Won', 'Closed'].map((s) =>
              `<option value="${s}" ${l.status === s ? 'selected' : ''}>${s}</option>`
            ).join('')}
          </select>
        </td>
        <td style="white-space:nowrap;font-size:0.8rem;color:#64748b;">${formatDate(l.createdAt)}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline btn-sm" data-view-lead="${esc(l.id)}">View</button>
          <button class="btn btn-danger btn-sm" data-del-lead="${esc(l.id)}">Delete</button>
        </td>
      </tr>`).join('')
      : '<tr><td colspan="7" style="text-align:center;color:#64748b;padding:24px;">No matching leads found.</td></tr>';

    tbody.querySelectorAll('[data-lead-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const st = store.loadState();
        const lead = st.leads.find((x) => x.id === sel.dataset.leadStatus);
        if (lead) {
          lead.status = sel.value;
          store.saveState(st, { sync: false });
          fetch('/api/leads', {
            method: 'PATCH',
            headers: store.getAuthHeaders ? store.getAuthHeaders() : { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: lead.id, status: lead.status })
          }).catch(() => {});
          renderAll();
          showToast(`Lead ${lead.id} updated to ${lead.status}`);
        }
      });
    });

    tbody.querySelectorAll('[data-view-lead]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = store.loadState();
        const l = st.leads.find((x) => x.id === btn.dataset.viewLead);
        if (!l) return;
        openModal(`Lead Details — ${l.id}`, `
          <div style="display:grid;gap:10px;font-size:0.9rem;margin-bottom:16px;">
            <div><strong>Name:</strong> ${esc(l.name)}</div>
            <div><strong>Email:</strong> <a href="mailto:${esc(l.email)}" style="color:#2563eb;">${esc(l.email)}</a></div>
            <div><strong>Company:</strong> ${esc(l.company || '—')}</div>
            <div><strong>Service:</strong> ${esc(l.service)} (${esc(l.budget)})</div>
            <div><strong>Source:</strong> ${esc(l.source)} · ${formatDate(l.createdAt)}</div>
            <div style="padding:12px;border-radius:10px;background:#f4f8ff;"><strong>Message:</strong><br>${esc(l.message)}</div>
          </div>
          <form id="leadNoteForm">
            <div class="field">
              <label for="leadNotesInput">Internal Admin Notes</label>
              <textarea id="leadNotesInput" class="textarea">${esc(l.notes)}</textarea>
            </div>
            <div style="display:flex;gap:10px;">
              <button type="submit" class="btn btn-primary btn-sm">Save Note</button>
              <a href="mailto:${esc(l.email)}?subject=Re:%20Your%20Diziweb.pro%20Inquiry" class="btn btn-outline btn-sm">Reply via Email</a>
            </div>
          </form>
        `);
        document.getElementById('leadNoteForm').addEventListener('submit', (e) => {
          e.preventDefault();
          l.notes = document.getElementById('leadNotesInput').value.trim();
          store.saveState(st, { sync: false });
          fetch('/api/leads', {
            method: 'PATCH',
            headers: store.getAuthHeaders ? store.getAuthHeaders() : { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: l.id, notes: l.notes })
          }).catch(() => {});
          closeModal();
          showToast('Lead notes saved to database.');
        });
      });
    });

    tbody.querySelectorAll('[data-del-lead]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm('Delete this lead permanently?')) return;
        const delId = btn.dataset.delLead;
        const st = store.loadState();
        st.leads = st.leads.filter((x) => x.id !== delId);
        store.saveState(st, { sync: false });
        fetch('/api/leads?id=' + encodeURIComponent(delId), {
          method: 'DELETE',
          headers: store.getAuthHeaders ? store.getAuthHeaders() : { 'Content-Type': 'application/json' }
        }).catch(() => {});
        renderAll();
        showToast('Lead deleted from database.');
      });
    });
  }

  document.getElementById('leadSearch').addEventListener('input', () => renderLeads(store.loadState()));
  document.getElementById('leadStatusFilter').addEventListener('change', () => renderLeads(store.loadState()));

  function openAddLeadModal() {
    openModal('Add Manual Lead', `
      <form id="addLeadForm">
        <div class="form-row">
          <div class="field"><label>Client Name *</label><input name="name" class="input" required /></div>
          <div class="field"><label>Email *</label><input name="email" type="email" class="input" required /></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Company</label><input name="company" class="input" /></div>
          <div class="field"><label>Budget</label><input name="budget" class="input" placeholder="₹50K – ₹1L" /></div>
        </div>
        <div class="field"><label>Service *</label><input name="service" class="input" value="Web &amp; Mobile Development" required /></div>
        <div class="field"><label>Inquiry / Notes *</label><textarea name="message" class="textarea" required></textarea></div>
        <button type="submit" class="btn btn-primary">Save Lead</button>
      </form>
    `);
    document.getElementById('addLeadForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      store.addLead({
        name: fd.get('name'),
        email: fd.get('email'),
        company: fd.get('company'),
        budget: fd.get('budget'),
        service: fd.get('service'),
        message: fd.get('message'),
        source: 'Manual Entry'
      });
      closeModal();
      renderAll();
      showToast('New lead added to inbox.');
    });
  }
  document.getElementById('addLeadBtn').addEventListener('click', openAddLeadModal);
  document.getElementById('quickAddLeadBtn').addEventListener('click', openAddLeadModal);

  // Export Leads CSV
  function exportLeadsCsv() {
    const state = store.loadState();
    const headers = ['ID', 'Name', 'Email', 'Company', 'Service', 'Budget', 'Source', 'Status', 'Message', 'Notes', 'CreatedAt'];
    const csvRows = [headers.join(',')].concat(state.leads.map((l) =>
      headers.map((h) => {
        const key = h === 'CreatedAt' ? 'createdAt' : h.toLowerCase();
        return '"' + String(l[key] || '').replace(/"/g, '""') + '"';
      }).join(',')
    ));
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'diziweb-leads-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    showToast('Leads CSV exported.');
  }
  document.getElementById('exportCsvBtn').addEventListener('click', exportLeadsCsv);
  document.getElementById('exportCsvTopBtn').addEventListener('click', exportLeadsCsv);

  // Services Manager
  function renderServices(state) {
    const grid = document.getElementById('servicesGrid');
    grid.innerHTML = state.services.map((s) => `
      <div class="item-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="status-badge ${s.active !== false ? 'status-Won' : 'status-Closed'}">${s.active !== false ? 'Active' : 'Hidden'}</span>
          <small style="color:#64748b;font-weight:600;">${esc(s.category)}</small>
        </div>
        <h4>${esc(s.title)}</h4>
        <p>${esc(s.shortDesc)}</p>
        <div class="item-card-actions">
          <button class="btn btn-outline btn-sm" data-edit-service="${esc(s.id)}">Edit</button>
          <button class="btn btn-outline btn-sm" data-toggle-service="${esc(s.id)}">${s.active !== false ? 'Hide' : 'Show'}</button>
          <button class="btn btn-danger btn-sm" data-del-service="${esc(s.id)}">Delete</button>
        </div>
      </div>`).join('');

    grid.querySelectorAll('[data-edit-service]').forEach((btn) => {
      btn.addEventListener('click', () => openServiceModal(btn.dataset.editService));
    });
    grid.querySelectorAll('[data-toggle-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = store.loadState();
        const s = st.services.find((x) => x.id === btn.dataset.toggleService);
        if (s) {
          s.active = s.active === false;
          store.saveState(st);
          renderAll();
          showToast('Service visibility updated.');
        }
      });
    });
    grid.querySelectorAll('[data-del-service]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm('Delete this service?')) return;
        const st = store.loadState();
        st.services = st.services.filter((x) => x.id !== btn.dataset.delService);
        store.saveState(st);
        renderAll();
        showToast('Service removed.');
      });
    });
  }

  function openServiceModal(id) {
    const st = store.loadState();
    const existing = id ? st.services.find((x) => x.id === id) : null;
    openModal(existing ? 'Edit Service' : 'Add Service', `
      <form id="serviceForm">
        <div class="field"><label>Service Title *</label><input name="title" class="input" value="${esc(existing?.title)}" required /></div>
        <div class="field"><label>Category *</label><input name="category" class="input" value="${esc(existing?.category || 'Development')}" required /></div>
        <div class="field"><label>Short Description *</label><textarea name="shortDesc" class="textarea" required>${esc(existing?.shortDesc)}</textarea></div>
        <div class="field"><label>Tags (comma separated)</label><input name="tags" class="input" value="${esc((existing?.tags || []).join(', '))}" /></div>
        <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Create Service'}</button>
      </form>
    `);
    document.getElementById('serviceForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const data = {
        id: existing ? existing.id : 'srv-' + Date.now(),
        title: fd.get('title').trim(),
        category: fd.get('category').trim(),
        shortDesc: fd.get('shortDesc').trim(),
        tags: fd.get('tags').split(',').map((t) => t.trim()).filter(Boolean),
        icon: existing?.icon || 'code',
        active: existing ? existing.active : true
      };
      if (existing) {
        const idx = st.services.findIndex((x) => x.id === existing.id);
        st.services[idx] = data;
      } else {
        st.services.push(data);
      }
      store.saveState(st);
      closeModal();
      renderAll();
      showToast(existing ? 'Service updated.' : 'Service created.');
    });
  }
  document.getElementById('addServiceBtn').addEventListener('click', () => openServiceModal(null));

  // Portfolio Manager
  function renderPortfolio(state) {
    const grid = document.getElementById('portfolioGrid');
    grid.innerHTML = state.portfolio.map((p) => `
      <div class="item-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="status-badge status-New">${esc(p.badge)}</span>
          <small style="color:#64748b;">${esc(p.category)}</small>
        </div>
        <h4>${esc(p.title)}</h4>
        <p><strong>${esc(p.subtitle)}</strong><br>${esc(p.description)}</p>
        <div class="item-card-actions">
          <button class="btn btn-outline btn-sm" data-edit-port="${esc(p.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" data-del-port="${esc(p.id)}">Delete</button>
        </div>
      </div>`).join('');

    grid.querySelectorAll('[data-edit-port]').forEach((btn) => {
      btn.addEventListener('click', () => openPortfolioModal(btn.dataset.editPort));
    });
    grid.querySelectorAll('[data-del-port]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm('Delete this portfolio solution?')) return;
        const st = store.loadState();
        st.portfolio = st.portfolio.filter((x) => x.id !== btn.dataset.delPort);
        store.saveState(st);
        renderAll();
        showToast('Solution deleted.');
      });
    });
  }

  function openPortfolioModal(id) {
    const st = store.loadState();
    const existing = id ? st.portfolio.find((x) => x.id === id) : null;
    openModal(existing ? 'Edit Solution' : 'Add Solution', `
      <form id="portfolioForm">
        <div class="form-row">
          <div class="field"><label>Title *</label><input name="title" class="input" value="${esc(existing?.title)}" required /></div>
          <div class="field"><label>Badge *</label><input name="badge" class="input" value="${esc(existing?.badge || 'SaaS')}" required /></div>
        </div>
        <div class="field"><label>Subtitle *</label><input name="subtitle" class="input" value="${esc(existing?.subtitle)}" required /></div>
        <div class="form-row">
          <div class="field"><label>Categories (space separated: ai saas web commerce)</label><input name="category" class="input" value="${esc(existing?.category || 'web saas')}" required /></div>
          <div class="field"><label>Banner Color</label>
            <select name="gradient" class="select">
              ${['g1','g2','g3','g4','g5','g6'].map((g) => `<option value="${g}" ${existing?.gradient === g ? 'selected' : ''}>Style ${g.toUpperCase()}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field"><label>Description *</label><textarea name="description" class="textarea" required>${esc(existing?.description)}</textarea></div>
        <div class="field"><label>Tags (comma separated)</label><input name="tags" class="input" value="${esc((existing?.tags || []).join(', '))}" /></div>
        <button type="submit" class="btn btn-primary">${existing ? 'Save Solution' : 'Add Solution'}</button>
      </form>
    `);
    document.getElementById('portfolioForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const data = {
        id: existing ? existing.id : 'sol-' + Date.now(),
        title: fd.get('title').trim(),
        badge: fd.get('badge').trim(),
        subtitle: fd.get('subtitle').trim(),
        category: fd.get('category').trim(),
        gradient: fd.get('gradient'),
        description: fd.get('description').trim(),
        tags: fd.get('tags').split(',').map((t) => t.trim()).filter(Boolean),
        active: true
      };
      if (existing) {
        const idx = st.portfolio.findIndex((x) => x.id === existing.id);
        st.portfolio[idx] = data;
      } else {
        st.portfolio.unshift(data);
      }
      store.saveState(st);
      closeModal();
      renderAll();
      showToast(existing ? 'Solution updated.' : 'Solution added.');
    });
  }
  document.getElementById('addPortfolioBtn').addEventListener('click', () => openPortfolioModal(null));

  // FAQs Manager
  function renderFaqs(state) {
    const list = document.getElementById('faqsList');
    list.innerHTML = state.faqs.map((f) => `
      <div class="item-card">
        <h4>${esc(f.question)}</h4>
        <p>${esc(f.answer)}</p>
        <div class="item-card-actions">
          <button class="btn btn-outline btn-sm" data-edit-faq="${esc(f.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" data-del-faq="${esc(f.id)}">Delete</button>
        </div>
      </div>`).join('');

    list.querySelectorAll('[data-edit-faq]').forEach((btn) => {
      btn.addEventListener('click', () => openFaqModal(btn.dataset.editFaq));
    });
    list.querySelectorAll('[data-del-faq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm('Delete this FAQ?')) return;
        const st = store.loadState();
        st.faqs = st.faqs.filter((x) => x.id !== btn.dataset.delFaq);
        store.saveState(st);
        renderAll();
        showToast('FAQ deleted.');
      });
    });
  }

  function openFaqModal(id) {
    const st = store.loadState();
    const existing = id ? st.faqs.find((x) => x.id === id) : null;
    openModal(existing ? 'Edit FAQ' : 'Add FAQ', `
      <form id="faqForm">
        <div class="field"><label>Question *</label><input name="question" class="input" value="${esc(existing?.question)}" required /></div>
        <div class="field"><label>Answer *</label><textarea name="answer" class="textarea" required>${esc(existing?.answer)}</textarea></div>
        <button type="submit" class="btn btn-primary">${existing ? 'Save FAQ' : 'Add FAQ'}</button>
      </form>
    `);
    document.getElementById('faqForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (existing) {
        existing.question = fd.get('question').trim();
        existing.answer = fd.get('answer').trim();
      } else {
        st.faqs.push({ id: 'faq-' + Date.now(), question: fd.get('question').trim(), answer: fd.get('answer').trim() });
      }
      store.saveState(st);
      closeModal();
      renderAll();
      showToast('FAQ saved.');
    });
  }
  document.getElementById('addFaqBtn').addEventListener('click', () => openFaqModal(null));

  // AI Support Manager
  function renderAiSupport(state) {
    const ai = state.aiSupport || { enabled: true, botName: 'DiziAI Support', greeting: '', fallbackReply: '', rules: [], chats: [] };
    const enEl = document.getElementById('aiEnabled');
    if (!enEl) return;
    enEl.checked = ai.enabled !== false;
    document.getElementById('aiBotName').value = ai.botName || 'DiziAI Support';
    document.getElementById('aiGreeting').value = ai.greeting || '';
    document.getElementById('aiFallback').value = ai.fallbackReply || '';

    const rulesList = document.getElementById('aiRulesList');
    const rules = Array.isArray(ai.rules) ? ai.rules : [];
    rulesList.innerHTML = rules.length ? rules.map((r) => `
      <div class="item-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="status-badge status-New">Keywords: ${esc(r.keywords)}</span>
        </div>
        <p>${esc(r.reply)}</p>
        <div class="item-card-actions">
          <button class="btn btn-outline btn-sm" data-edit-airule="${esc(r.id)}">Edit</button>
          <button class="btn btn-danger btn-sm" data-del-airule="${esc(r.id)}">Delete</button>
        </div>
      </div>`).join('')
      : '<p style="color:#64748b;">No auto-reply rules configured yet.</p>';

    rulesList.querySelectorAll('[data-edit-airule]').forEach((btn) => {
      btn.addEventListener('click', () => openAiRuleModal(btn.dataset.editAirule));
    });
    rulesList.querySelectorAll('[data-del-airule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!confirm('Delete this AI auto-reply rule?')) return;
        const st = store.loadState();
        st.aiSupport.rules = (st.aiSupport.rules || []).filter((x) => x.id !== btn.dataset.delAirule);
        store.saveState(st);
        renderAll();
        showToast('AI auto-reply rule deleted.');
      });
    });

    const chatsBody = document.getElementById('aiChatsBody');
    const chats = Array.isArray(ai.chats) ? ai.chats : [];
    chatsBody.innerHTML = chats.length ? chats.map((c) => `
      <tr>
        <td><code>${esc(c.id)}</code></td>
        <td><strong>${esc(c.userMessage)}</strong></td>
        <td style="font-size:0.82rem;color:#475569;max-width:260px;">${esc(String(c.botReply || '').slice(0, 140))}</td>
        <td>${esc(c.page || 'index.html')}</td>
        <td style="white-space:nowrap;font-size:0.78rem;color:#64748b;">${formatDate(c.createdAt)}</td>
        <td>
          <button class="btn btn-outline btn-sm" data-toggle-chat="${esc(c.id)}">${c.status === 'Resolved' ? '✓ Resolved' : 'Mark Resolved'}</button>
        </td>
      </tr>`).join('')
      : '<tr><td colspan="6" style="text-align:center;color:#64748b;padding:20px;">No visitor chats logged yet. Test the AI Support widget on your website!</td></tr>';

    chatsBody.querySelectorAll('[data-toggle-chat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = store.loadState();
        const ch = (st.aiSupport.chats || []).find((x) => x.id === btn.dataset.toggleChat);
        if (ch) {
          ch.status = ch.status === 'Resolved' ? 'Open' : 'Resolved';
          store.saveState(st);
          renderAll();
          showToast('Chat status updated.');
        }
      });
    });
  }

  function openAiRuleModal(id) {
    const st = store.loadState();
    const rules = (st.aiSupport && st.aiSupport.rules) || [];
    const existing = id ? rules.find((x) => x.id === id) : null;
    openModal(existing ? 'Edit Auto-Reply Rule' : 'Add Auto-Reply Rule', `
      <form id="aiRuleForm">
        <div class="field"><label>Trigger Keywords (comma separated) *</label><input name="keywords" class="input" placeholder="price, cost, quote" value="${esc(existing?.keywords)}" required /></div>
        <div class="field"><label>Auto-Reply Message * (supports **bold** and \`page.html\` links)</label><textarea name="reply" class="textarea" required>${esc(existing?.reply)}</textarea></div>
        <button type="submit" class="btn btn-primary">${existing ? 'Save Rule' : 'Create Rule'}</button>
      </form>
    `);
    document.getElementById('aiRuleForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (!st.aiSupport) st.aiSupport = { enabled: true, rules: [], chats: [] };
      if (!Array.isArray(st.aiSupport.rules)) st.aiSupport.rules = [];
      if (existing) {
        existing.keywords = fd.get('keywords').trim();
        existing.reply = fd.get('reply').trim();
      } else {
        st.aiSupport.rules.push({
          id: 'ai-' + Date.now(),
          keywords: fd.get('keywords').trim(),
          reply: fd.get('reply').trim()
        });
      }
      store.saveState(st);
      closeModal();
      renderAll();
      showToast('AI auto-reply rule saved.');
    });
  }

  const aiConfigForm = document.getElementById('aiConfigForm');
  if (aiConfigForm) {
    aiConfigForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const st = store.loadState();
      st.aiSupport = Object.assign({}, st.aiSupport || {}, {
        enabled: document.getElementById('aiEnabled').checked,
        botName: document.getElementById('aiBotName').value.trim() || 'DiziAI Support',
        greeting: document.getElementById('aiGreeting').value.trim(),
        fallbackReply: document.getElementById('aiFallback').value.trim()
      });
      store.saveState(st);
      showToast('AI Support settings saved!');
    });
  }
  const addAiRuleBtn = document.getElementById('addAiRuleBtn');
  if (addAiRuleBtn) addAiRuleBtn.addEventListener('click', () => openAiRuleModal(null));
  const clearAiChatsBtn = document.getElementById('clearAiChatsBtn');
  if (clearAiChatsBtn) {
    clearAiChatsBtn.addEventListener('click', () => {
      if (!confirm('Clear all AI chat logs?')) return;
      const st = store.loadState();
      if (st.aiSupport) st.aiSupport.chats = [];
      store.saveState(st);
      renderAll();
      showToast('AI chat logs cleared.');
    });
  }

  // Settings
  function renderSettings(state) {
    const s = state.settings;
    document.getElementById('setBrand').value = s.brandName || '';
    document.getElementById('setHandle').value = s.handle || '';
    document.getElementById('setEmail').value = s.email || '';
    document.getElementById('setPhone').value = s.phone || '';
    document.getElementById('setWhatsapp').value = s.whatsapp || '';
    document.getElementById('setLocation').value = s.location || '';
    document.getElementById('setAnnounceEnabled').checked = !!s.announcementEnabled;
    document.getElementById('setAnnounceText').value = s.announcementText || '';
    document.getElementById('setAdminEmail').value = s.adminEmail || '';
    document.getElementById('setAdminPassword').value = s.adminPassword || '';
  }

  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const st = store.loadState();
    st.settings = Object.assign({}, st.settings, {
      brandName: document.getElementById('setBrand').value.trim(),
      handle: document.getElementById('setHandle').value.trim(),
      email: document.getElementById('setEmail').value.trim(),
      phone: document.getElementById('setPhone').value.trim(),
      whatsapp: document.getElementById('setWhatsapp').value.replace(/\D/g, ''),
      location: document.getElementById('setLocation').value.trim(),
      announcementEnabled: document.getElementById('setAnnounceEnabled').checked,
      announcementText: document.getElementById('setAnnounceText').value.trim(),
      adminEmail: document.getElementById('setAdminEmail').value.trim(),
      adminPassword: document.getElementById('setAdminPassword').value
    });
    store.saveState(st);
    showToast('Settings saved & synced with live website!');
  });

  // Backup / Restore / Reset
  document.getElementById('backupBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(store.loadState(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'diziweb-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    showToast('Backup JSON downloaded.');
  });

  document.getElementById('restoreInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        store.saveState(parsed);
        renderAll();
        showToast('Backup restored successfully!');
      } catch {
        alert('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('resetBtn').addEventListener('click', () => {
    if (!confirm('Reset all leads, services, portfolio, FAQs, and settings back to defaults?')) return;
    store.resetState();
    renderAll();
    showToast('Reset to default demo data.');
  });

  // Cloud sync feedback toast
  window.addEventListener('diziweb:cloud-sync', (e) => {
    if (e.detail && e.detail.ok === false) {
      showToast('Warning: Could not sync to Neon DB (' + (e.detail.error || 'offline') + ').');
    }
  });

  // Listen for live updates & cross-tab sign-out/sign-in sync
  window.addEventListener('storage', (e) => {
    if (e.key === store.STORAGE_KEY && localStorage.getItem(AUTH_KEY)) {
      renderAll();
      showToast('Live update received!');
    }
    if (e.key === AUTH_KEY) {
      if (e.newValue) {
        setAuthed(true);
      } else {
        setAuthed(false);
      }
    }
  });

  // Init: verify live Neon session
  checkExistingSession();
})();
