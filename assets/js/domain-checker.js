/* ==========================================================================
   Diziweb.pro — Live Domain Availability Checker
   Uses public ICANN RDAP (rdap.org) with Google DNS-over-HTTPS fallback.
   Zero API keys required; integrates directly with Diziweb Admin Leads Inbox.
   ========================================================================== */

(function () {
  'use strict';

  const container = document.getElementById('domainCheckerWidget');
  if (!container) return;

  const form = document.getElementById('domainCheckForm');
  const input = document.getElementById('domainInput');
  const btn = document.getElementById('domainCheckBtn');
  const resultsEl = document.getElementById('domainResults');
  const statusEl = document.getElementById('domainStatusMsg');

  const POPULAR_TLDS = ['.com', '.ai', '.in', '.co', '.io', '.net', '.org', '.tech'];

  function sanitizeName(raw) {
    return raw
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .replace(/[^a-z0-9.-]/g, '')
      .replace(/^\.+|\.+$/g, '');
  }

  async function checkSingleDomain(domain) {
    // 1. Try Google Public DNS-over-HTTPS first (fast, reliable CORS across all browsers)
    try {
      const dnsRes = await fetch(
        'https://dns.google/resolve?name=' + encodeURIComponent(domain) + '&type=NS',
        { method: 'GET' }
      );
      if (dnsRes.ok) {
        const data = await dnsRes.json();
        // Status 0 with Answer => Definitely registered / active DNS
        if (data.Status === 0 && Array.isArray(data.Answer) && data.Answer.length > 0) {
          return { domain, status: 'taken', via: 'DNS' };
        }
        // Check A record as extra confirmation if no NS returned
        if (data.Status === 3) {
          // Confirm via RDAP when possible (for parked/newly registered domains without NS)
          try {
            const rdapRes = await fetch('https://rdap.org/domain/' + encodeURIComponent(domain), {
              method: 'GET'
            });
            if (rdapRes.status === 200) {
              return { domain, status: 'taken', via: 'RDAP' };
            }
            if (rdapRes.status === 404) {
              return { domain, status: 'available', via: 'RDAP' };
            }
          } catch (_) {
            // Fall back to DNS NXDOMAIN result
          }
          return { domain, status: 'available', via: 'DNS' };
        }
      }
    } catch (_) {
      // Fallback to RDAP directly
    }

    try {
      const rdapRes = await fetch('https://rdap.org/domain/' + encodeURIComponent(domain), {
        method: 'GET'
      });
      if (rdapRes.status === 200) return { domain, status: 'taken', via: 'RDAP' };
      if (rdapRes.status === 404) return { domain, status: 'available', via: 'RDAP' };
    } catch (_) {
      // Unable to reach public lookup services
    }

    return { domain, status: 'unknown', via: 'Check' };
  }

  function renderResultCard(res) {
    const isAvail = res.status === 'available';
    const isTaken = res.status === 'taken';
    const badgeCls = isAvail ? 'dom-badge avail' : isTaken ? 'dom-badge taken' : 'dom-badge unknown';
    const badgeText = isAvail ? '✓ Available' : isTaken ? '✕ Taken' : '• Verify';

    return (
      '<div class="dom-card ' + (isAvail ? 'is-avail' : '') + '">' +
        '<div class="dom-card-left">' +
          '<span class="dom-name">' + res.domain + '</span>' +
          '<span class="' + badgeCls + '">' + badgeText + '</span>' +
        '</div>' +
        '<div class="dom-card-right">' +
          (isAvail
            ? '<button type="button" class="btn btn-primary btn-sm" data-claim-domain="' + res.domain + '">Book with Website →</button>'
            : isTaken
              ? '<a href="https://who.is/whois/' + encodeURIComponent(res.domain) + '" target="_blank" rel="noopener noreferrer" class="dom-whois">View WHOIS</a>'
              : '<button type="button" class="btn btn-secondary btn-sm" data-claim-domain="' + res.domain + '">Inquire →</button>') +
        '</div>' +
      '</div>'
    );
  }

  function bindClaimButtons() {
    resultsEl.querySelectorAll('[data-claim-domain]').forEach((b) => {
      b.addEventListener('click', () => {
        const domain = b.getAttribute('data-claim-domain');
        if (window.DiziwebStore) {
          const email = prompt('Enter your email or WhatsApp number to reserve ' + domain + ' with a Diziweb.pro website package:');
          if (email && email.trim()) {
            const rec = window.DiziwebStore.addLead({
              name: 'Domain Inquiry',
              email: email.trim(),
              service: 'Domain + Custom Website (' + domain + ')',
              budget: 'To be discussed',
              source: 'Domain Checker',
              message: 'User checked availability for ' + domain + ' and requested to book it with a custom website.'
            });
            b.textContent = '✓ Requested (' + rec.id + ')';
            b.disabled = true;
            statusEl.innerHTML =
              'Request <strong>' + rec.id + '</strong> saved for <strong>' + domain +
              '</strong>! View it inside <a href="admin.html" style="color:#38bdf8;text-decoration:underline;">Admin Panel</a>.';
            return;
          }
        }
        window.location.href = 'contact.html?domain=' + encodeURIComponent(domain);
      });
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cleaned = sanitizeName(input.value);
    if (!cleaned || cleaned.length < 2) {
      statusEl.textContent = 'Please enter a valid brand name or domain (e.g., mybrand or mybrand.com).';
      return;
    }

    let targets = [];
    if (cleaned.includes('.')) {
      const base = cleaned.split('.')[0];
      targets = [cleaned].concat(POPULAR_TLDS.map((t) => base + t).filter((d) => d !== cleaned).slice(0, 5));
    } else {
      targets = POPULAR_TLDS.map((t) => cleaned + t);
    }

    btn.disabled = true;
    btn.textContent = 'Checking...';
    statusEl.textContent = 'Checking live availability across ' + targets.length + ' extensions...';
    resultsEl.innerHTML = targets
      .map((d) => '<div class="dom-card loading"><span class="dom-name">' + d + '</span><span class="dom-badge">Checking…</span></div>')
      .join('');

    const results = await Promise.all(targets.map((d) => checkSingleDomain(d)));
    resultsEl.innerHTML = results.map(renderResultCard).join('');
    bindClaimButtons();

    const availCount = results.filter((r) => r.status === 'available').length;
    statusEl.innerHTML =
      'Done! <strong>' + availCount + '</strong> of ' + results.length +
      ' domain(s) look available right now. <small style="opacity:0.8;">(Live public DNS/RDAP check — final confirmation at checkout.)</small>';

    btn.disabled = false;
    btn.textContent = 'Check Availability';
  });

  // Quick-fill suggestion chips
  container.querySelectorAll('[data-suggest-domain]').forEach((chip) => {
    chip.addEventListener('click', () => {
      input.value = chip.getAttribute('data-suggest-domain');
      form.dispatchEvent(new Event('submit', { cancelable: true }));
    });
  });
})();
