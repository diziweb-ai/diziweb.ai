/* ==========================================================================
   Diziweb.pro — Managed AI Support Assistant Widget
   Fully configurable from Admin Panel (greeting, fallback, Q&A rules, ON/OFF).
   Auto-captures emails/phones straight into Admin Leads Inbox & logs chats.
   ========================================================================== */

(function () {
  'use strict';

  if (!window.DiziwebStore) return;
  const store = window.DiziwebStore;
  const state = store.loadState();
  const cfg = state.aiSupport || {};
  if (cfg.enabled === false) return;

  const settings = state.settings || {};
  const waNumber = String(settings.whatsapp || '919466903690').replace(/\D/g, '');
  const botName = cfg.botName || 'DiziAI Support';

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function formatReply(text) {
    return esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<a href="$1" style="color:#2563eb;text-decoration:underline;">$1</a>')
      .replace(/\n/g, '<br>');
  }

  function findReply(msg, liveCfg) {
    const lower = msg.toLowerCase();
    // Auto-detect phone or email -> capture lead immediately!
    const emailMatch = msg.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const phoneMatch = msg.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/);
    if (emailMatch || phoneMatch) {
      const contact = (emailMatch && emailMatch[0]) || (phoneMatch && phoneMatch[0]);
      const rec = store.addLead({
        name: 'AI Chat Visitor',
        email: contact,
        service: 'AI Support Inquiry',
        budget: 'To be discussed',
        source: 'AI Support Chat',
        message: 'Visitor shared contact in AI Support chat: ' + msg
      });
      return 'Thank you! I’ve saved your request (**Ref: ' + rec.id + '**) in our team inbox. Sunil Prajapati will reach out shortly on **' + contact + '**! You can also message us directly on WhatsApp.';
    }

    const rules = Array.isArray(liveCfg.rules) ? liveCfg.rules : [];
    let best = null;
    let bestScore = 0;
    for (const r of rules) {
      const kws = String(r.keywords || '')
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      let score = 0;
      for (const kw of kws) {
        if (lower.includes(kw)) score += kw.length > 4 ? 2 : 1;
      }
      if (score > bestScore) {
        bestScore = score;
        best = r;
      }
    }
    return best ? best.reply : (liveCfg.fallbackReply || 'Thanks for reaching out! Please share your phone or email, or connect on WhatsApp.');
  }

  function logChat(userMsg, botMsg) {
    const st = store.loadState();
    if (!st.aiSupport) st.aiSupport = { enabled: true, rules: [], chats: [] };
    if (!Array.isArray(st.aiSupport.chats)) st.aiSupport.chats = [];
    st.aiSupport.chats.unshift({
      id: 'CH-' + Date.now().toString().slice(-6),
      userMessage: userMsg,
      botReply: botMsg,
      page: location.pathname.split('/').pop() || 'index.html',
      status: 'Open',
      createdAt: new Date().toISOString()
    });
    if (st.aiSupport.chats.length > 100) st.aiSupport.chats = st.aiSupport.chats.slice(0, 100);
    store.saveState(st);
  }

  // Build Floating Toggle Button + Chat Window
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'ai-fab';
  launcher.id = 'aiChatLauncher';
  launcher.setAttribute('aria-label', 'Open AI Support Chat');
  launcher.innerHTML =
    '<span class="ai-fab-dot" aria-hidden="true"></span>' +
    '<svg class="ai-fab-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" fill="currentColor" fill-opacity="0.22"/>' +
      '<path d="M19 3v4M17 5h4M5 17v2M4 18h2"/>' +
    '</svg>' +
    '<span class="ai-fab-label"><span class="ai-fab-short">AI</span><span class="ai-fab-full"> Support</span></span>';

  const panel = document.createElement('aside');
  panel.className = 'ai-panel';
  panel.id = 'aiChatPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', botName);
  panel.innerHTML =
    '<div class="ai-head">' +
      '<div class="ai-head-left">' +
        '<div class="ai-avatar" aria-hidden="true">🤖</div>' +
        '<div><strong>' + esc(botName) + '</strong><small><span class="ai-online"></span> Keyword-Guided · Human Handoff</small></div>' +
      '</div>' +
      '<button type="button" class="ai-close" id="aiChatClose" aria-label="Close AI Support">×</button>' +
    '</div>' +
    '<div class="ai-body" id="aiChatBody">' +
      '<div class="ai-msg bot">' + formatReply(cfg.greeting || 'Hi! How can I help you today?') + '</div>' +
      '<div class="ai-chips" id="aiQuickChips">' +
        '<button type="button" data-ai-q="Website package details">Website</button>' +
        '<button type="button" data-ai-q="Admin panel &amp; CRM details">Admin Panel</button>' +
        '<button type="button" data-ai-q="Branding &amp; logo design">Branding</button>' +
        '<button type="button" data-ai-q="SEO AEO GEO SXO setup">SEO/AEO/GEO</button>' +
        '<button type="button" data-ai-q="GMB &amp; Search Console">GMB &amp; GSC</button>' +
        '<button type="button" data-ai-q="Pricing and delivery timeline">Pricing</button>' +
      '</div>' +
    '</div>' +
    '<form class="ai-foot" id="aiChatForm">' +
      '<input id="aiChatInput" type="text" placeholder="Ask anything or leave phone/email..." autocomplete="off" required />' +
      '<button type="submit" aria-label="Send message">➤</button>' +
    '</form>' +
    '<div class="ai-subfoot">' +
      '<a href="https://wa.me/' + waNumber + '?text=Hi%20Diziweb.pro!%20I%20need%20support." target="_blank" rel="noopener noreferrer">Talk to Human on WhatsApp →</a>' +
    '</div>';

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  const bodyEl = document.getElementById('aiChatBody');
  const formEl = document.getElementById('aiChatForm');
  const inputEl = document.getElementById('aiChatInput');

  function appendMsg(role, html) {
    const div = document.createElement('div');
    div.className = 'ai-msg ' + role;
    div.innerHTML = html;
    bodyEl.appendChild(div);
    bodyEl.scrollTop = bodyEl.scrollHeight;
    return div;
  }

  function handleSend(text) {
    const clean = text.trim();
    if (!clean) return;
    appendMsg('user', esc(clean));
    inputEl.value = '';

    const typing = appendMsg('bot typing', '<span></span><span></span><span></span>');
    setTimeout(() => {
      typing.remove();
      const freshCfg = store.loadState().aiSupport || cfg;
      const reply = findReply(clean, freshCfg);
      appendMsg('bot', formatReply(reply));
      logChat(clean, reply);
    }, 420);
  }

  launcher.addEventListener('click', () => {
    const open = panel.classList.toggle('open');
    if (open) setTimeout(() => inputEl.focus(), 180);
  });
  document.getElementById('aiChatClose').addEventListener('click', () => panel.classList.remove('open'));
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend(inputEl.value);
  });
  document.getElementById('aiQuickChips').querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => handleSend(btn.getAttribute('data-ai-q')));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('open')) panel.classList.remove('open');
  });
})();
