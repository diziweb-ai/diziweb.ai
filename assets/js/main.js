/* ==========================================================================
   Diziweb.pro — Shared Frontend Interactivity
   Accessible, lightweight, zero external dependencies.
   ========================================================================== */

(function () {
  'use strict';

  // 1. Sticky Header Effect
  const header = document.querySelector('.site-header');
  const backToTop = document.querySelector('.back-to-top');

  function handleScroll() {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('scrolled', y > 20);
    }
    if (backToTop) {
      backToTop.classList.toggle('show', y > 480);
    }
  }
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 2. Mobile Navigation Drawer
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileDrawer = document.querySelector('.mobile-drawer');

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
        mobileDrawer.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.focus();
      }
    });
  }

  // 3. Scroll Reveal Animations
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length > 0) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }

  // 4. Animated Stat Counters
  const counters = document.querySelectorAll('[data-count]');
  function animateCounter(el) {
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 1400;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(eased * target);
      el.textContent = current.toLocaleString() + suffix;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target.toLocaleString() + suffix;
      }
    }
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window && counters.length > 0) {
    const counterObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((c) => counterObserver.observe(c));
  }

  // 5. FAQ Accordion
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const btn = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    if (!btn || !answer) return;

    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      // Close siblings for tidy UX
      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove('open');
          const ob = other.querySelector('.faq-question');
          const oa = other.querySelector('.faq-answer');
          if (ob) ob.setAttribute('aria-expanded', 'false');
          if (oa) oa.style.maxHeight = null;
        }
      });

      item.classList.toggle('open', !isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
      answer.style.maxHeight = !isOpen ? answer.scrollHeight + 'px' : null;
    });
  });

  // 6. Portfolio Filter Buttons (with keyboard aria-pressed, smooth transition & live count)
  const filterButtons = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');
  const statusCountEl = document.getElementById('portfolioFilterStatus');
  if (filterButtons.length > 0 && projectCards.length > 0) {
    filterButtons.forEach((b) => {
      b.setAttribute('aria-pressed', String(b.classList.contains('active')));
    });
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');
        filterButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');

        let visibleCount = 0;
        projectCards.forEach((card) => {
          const categories = (card.getAttribute('data-category') || '').split(' ');
          const match = filter === 'all' || categories.includes(filter);
          if (match) {
            card.classList.remove('hidden');
            visibleCount++;
            requestAnimationFrame(() => card.classList.remove('is-filtering'));
          } else {
            card.classList.add('is-filtering');
            card.classList.add('hidden');
          }
        });
        if (statusCountEl) {
          statusCountEl.textContent =
            'Showing ' + visibleCount + ' solution concept' + (visibleCount === 1 ? '' : 's') +
            (filter === 'all' ? ' across all categories.' : ' in ' + btn.textContent.trim() + '.');
        }
      });
    });
  }

  // 7. Contact Form Client-Side Validation & LIVE Save to Admin Leads Inbox
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    const alertBox = document.getElementById('formAlert');
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = contactForm.querySelector('#fullName').value.trim();
      const email = contactForm.querySelector('#email').value.trim();
      const companyEl = contactForm.querySelector('#company');
      const company = companyEl ? companyEl.value.trim() : '';
      const service = contactForm.querySelector('#service').value;
      const message = contactForm.querySelector('#message').value.trim();
      const consent = contactForm.querySelector('#privacyConsent').checked;

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!name || !emailRegex.test(email) || !service || message.length < 15 || !consent) {
        alertBox.className = 'form-alert error';
        alertBox.textContent =
          'Please complete all required fields with a valid email, a short project description (at least 15 characters), and accept the Privacy Policy.';
        return;
      }

      const submitBtn = contactForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }

      let savedId = '';
      if (window.DiziwebStore) {
        const rec = window.DiziwebStore.addLead({
          name, email, company, service, message, source: 'Contact Form', budget: 'To be discussed'
        });
        savedId = rec.id;
      }

      const safeName = name.replace(/[<>&"']/g, '');
      const safeService = service.replace(/[<>&"']/g, '');
      const mailtoHref = 'mailto:diziweb.ai@gmail.com?subject=' +
        encodeURIComponent('Project Inquiry: ' + service + ' (' + name + ')') +
        '&body=' + encodeURIComponent('Name: ' + name + '\nEmail: ' + email + (company ? '\nCompany: ' + company : '') + '\nService: ' + service + '\n\n' + message);

      alertBox.className = 'form-alert success';
      alertBox.innerHTML =
        'Thank you, <strong>' + safeName + '</strong>! Your inquiry regarding <strong>' + safeService +
        '</strong> has been saved locally' + (savedId ? ' (Ref: <strong>' + savedId + '</strong>)' : '') +
        '. Because static previews may not send email automatically, please also <a href="' + mailtoHref +
        '" style="text-decoration:underline;color:#065f46;font-weight:700;">send via Email App →</a> or message us on WhatsApp.';
      contactForm.reset();

      if (submitBtn) {
        setTimeout(() => {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send Inquiry';
        }, 1200);
      }
    });
  }

  // 8. GDPR / Google Policy Friendly Cookie Consent Banner
  const COOKIE_KEY = 'diziweb_cookie_consent_v1';
  const banner = document.getElementById('cookieBanner');

  function showCookieBanner() {
    if (banner) banner.classList.add('show');
  }
  function hideCookieBanner() {
    if (banner) banner.classList.remove('show');
  }

  if (banner && !localStorage.getItem(COOKIE_KEY)) {
    setTimeout(showCookieBanner, 900);
  }

  const acceptBtn = document.getElementById('cookieAccept');
  const declineBtn = document.getElementById('cookieDecline');
  if (acceptBtn) {
    acceptBtn.addEventListener('click', () => {
      localStorage.setItem(COOKIE_KEY, 'accepted');
      hideCookieBanner();
    });
  }
  if (declineBtn) {
    declineBtn.addEventListener('click', () => {
      localStorage.setItem(COOKIE_KEY, 'essential-only');
      hideCookieBanner();
    });
  }

  // Allow users to reopen cookie settings from footer link
  document.querySelectorAll('[data-open-cookies]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      showCookieBanner();
    });
  });

  // 9. Dynamic Current Year
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // 10. Animated Glossy Floating Bubbles (exact 1:1 placement & gentle bob from video)
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const bubbleLayer = document.createElement('div');
    bubbleLayer.className = 'bubble-layer';
    bubbleLayer.setAttribute('aria-hidden', 'true');

    // Positioned across corners, edges & mid-depth just like diziweb-expensive-customer.mp4
    const bubbles = [
      // Large hero corner & side bubbles
      { top: '76%', left: '-3%', size: 175, dur: 11, delay: -1, dx: 18, dy: -22, op: 0.9 },
      { top: '60%', right: '-3%', size: 155, dur: 12, delay: -3, dx: -16, dy: -20, op: 0.88 },
      { top: '20%', right: '-2%', size: 125, dur: 10, delay: -2, dx: -14, dy: 18, op: 0.86 },
      { top: '34%', left: '-2.5%', size: 108, dur: 9.5, delay: -4, dx: 14, dy: -18, op: 0.84 },
      // Medium floating accents
      { top: '8%', left: '14%', size: 74, dur: 8.5, delay: -1.5, dx: 12, dy: -16, op: 0.78 },
      { top: '4%', right: '18%', size: 82, dur: 9, delay: -5, dx: -14, dy: 14, op: 0.82 },
      { top: '55%', left: '12%', size: 58, dur: 10.5, delay: -2.5, dx: 16, dy: -14, op: 0.72 },
      { top: '70%', right: '22%', size: 48, dur: 8, delay: -3.5, dx: -12, dy: -15, op: 0.65 },
      // Small soft depth bubbles
      { top: '16%', left: '46%', size: 32, dur: 7.5, delay: -1, dx: 10, dy: -12, op: 0.55 },
      { top: '42%', right: '34%', size: 28, dur: 8.5, delay: -4.5, dx: -10, dy: 12, op: 0.45 },
      { top: '84%', left: '44%', size: 38, dur: 9.5, delay: -2, dx: 12, dy: -14, op: 0.52 },
      { top: '28%', left: '28%', size: 24, dur: 7, delay: -3, dx: -8, dy: -10, op: 0.42 }
    ];

    bubbles.forEach((b) => {
      const el = document.createElement('span');
      el.className = 'bubble';
      el.style.top = b.top;
      if (b.left !== undefined) el.style.left = b.left;
      if (b.right !== undefined) el.style.right = b.right;
      el.style.width = b.size + 'px';
      el.style.height = b.size + 'px';
      el.style.setProperty('--dur', b.dur + 's');
      el.style.setProperty('--delay', b.delay + 's');
      el.style.setProperty('--dx', b.dx + 'px');
      el.style.setProperty('--dy', b.dy + 'px');
      el.style.setProperty('--op', String(b.op));
      bubbleLayer.appendChild(el);
    });

    document.body.prepend(bubbleLayer);
  }

  // 11. Live CMS Sync: Announcement Bar, WhatsApp Button & Interactive Cost Estimator
  if (window.DiziwebStore) {
    const state = window.DiziwebStore.loadState();
    const s = state.settings;

    // A) Top Announcement Bar
    if (s.announcementEnabled && s.announcementText) {
      const bar = document.createElement('div');
      bar.className = 'announce-bar';
      const safeText = s.announcementText.replace(/[<>&"']/g, '');
      bar.innerHTML = safeText + ' <a href="' + (s.announcementLink || 'contact.html') + '">Get Started →</a>';
      document.body.prepend(bar);
    }

    // B) Floating WhatsApp Button + Header Quick Project Cost Estimator Button
    const fabStack = document.createElement('div');
    fabStack.className = 'fab-stack';
    fabStack.innerHTML = (s.whatsapp
      ? '<a href="https://wa.me/' + s.whatsapp.replace(/\D/g, '') + '?text=Hi%20Diziweb.pro!%20I%20want%20to%20discuss%20a%20project." target="_blank" rel="noopener noreferrer" class="fab-btn fab-whatsapp" aria-label="Chat on WhatsApp">' +
        '💬 <span class="fab-label">WhatsApp</span></a>'
      : '');
    document.body.appendChild(fabStack);

    // Inject Cost Estimator button directly into Header (.nav-actions) & Mobile Drawer
    const navActions = document.querySelector('.nav-actions');
    if (navActions && !document.getElementById('openEstimatorBtn')) {
      const estBtn = document.createElement('button');
      estBtn.type = 'button';
      estBtn.id = 'openEstimatorBtn';
      estBtn.className = 'nav-est-btn';
      estBtn.setAttribute('aria-label', 'Open Quick Project Cost Estimator');
      estBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8.01" y2="10"/><line x1="12" y1="10" x2="12.01" y2="10"/><line x1="16" y1="10" x2="16.01" y2="10"/><line x1="8" y1="14" x2="8.01" y2="14"/><line x1="12" y1="14" x2="12.01" y2="14"/><line x1="16" y1="14" x2="16.01" y2="14"/><line x1="8" y1="18" x2="16" y2="18"/></svg><span class="est-label-full"> Cost Estimator</span>';
      navActions.insertBefore(estBtn, navActions.firstChild);
    }
    const mobileDrawerEl = document.getElementById('mobileDrawer');
    if (mobileDrawerEl && !document.getElementById('openEstimatorMobileBtn')) {
      const estMobBtn = document.createElement('button');
      estMobBtn.type = 'button';
      estMobBtn.id = 'openEstimatorMobileBtn';
      estMobBtn.className = 'nav-est-btn nav-est-mobile-btn';
      estMobBtn.innerHTML = '🧮 Quick Cost Estimator';
      mobileDrawerEl.appendChild(estMobBtn);
    }

    // C) Interactive Project Cost Estimator Modal (saves leads directly to Admin Inbox!)
    const estBackdrop = document.createElement('div');
    estBackdrop.className = 'est-backdrop';
    estBackdrop.id = 'estBackdrop';
    estBackdrop.setAttribute('role', 'dialog');
    estBackdrop.setAttribute('aria-modal', 'true');
    estBackdrop.innerHTML =
      '<div class="est-modal">' +
        '<div class="est-head">' +
          '<div><h3 style="margin:0;">Quick Project Cost Estimator</h3><small style="color:#64748b;">Get an instant estimate &amp; send it straight to our team</small></div>' +
          '<button type="button" class="est-close" id="estClose" aria-label="Close estimator">×</button>' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="estType">Project Type</label>' +
          '<select id="estType" class="form-control">' +
            '<option value="25000" data-label="Custom Business Website">Custom Business Website (from ₹25K)</option>' +
            '<option value="55000" data-label="Mobile &amp; Web App">Mobile &amp; Web App (from ₹55K)</option>' +
            '<option value="85000" data-label="SaaS Platform">SaaS Platform (from ₹85K)</option>' +
            '<option value="75000" data-label="CRM &amp; ERP System">CRM &amp; ERP System (from ₹75K)</option>' +
            '<option value="60000" data-label="AI Automation &amp; Chatbot">AI Automation &amp; RAG Assistant (from ₹60K)</option>' +
            '<option value="15000" data-label="Meta Ads (Facebook &amp; Instagram)">Meta Ads — Facebook &amp; Instagram (from ₹15K/mo)</option>' +
          '</select>' +
        '</div>' +
        '<label style="font-size:0.9rem;font-weight:600;color:#0a162e;">Add-on Features</label>' +
        '<div class="est-options">' +
          '<label class="est-chip"><input type="checkbox" value="15000" data-feat="Admin Panel" /> Admin Panel (+₹15K)</label>' +
          '<label class="est-chip"><input type="checkbox" value="12000" data-feat="Auth &amp; Roles" /> Auth &amp; Roles (+₹12K)</label>' +
          '<label class="est-chip"><input type="checkbox" value="15000" data-feat="Payment / GST Billing" /> Payments / GST (+₹15K)</label>' +
          '<label class="est-chip"><input type="checkbox" value="18000" data-feat="Analytics Dashboard" /> Analytics Dashboard (+₹18K)</label>' +
          '<label class="est-chip"><input type="checkbox" value="10000" data-feat="Technical SEO Setup" /> Technical SEO (+₹10K)</label>' +
          '<label class="est-chip"><input type="checkbox" value="20000" data-feat="AI Chatbot Integration" /> AI Integration (+₹20K)</label>' +
        '</div>' +
        '<div class="est-result">' +
          '<div><small style="color:#94a3b8;display:block;">Indicative Estimate Only</small><strong id="estTotal">₹25K – ₹32K</strong></div>' +
          '<div style="text-align:right;"><small style="color:#94a3b8;display:block;">Est. Timeline</small><span id="estWeeks" style="font-weight:700;color:#34d399;">2–3 Weeks</span></div>' +
        '</div>' +
        '<p style="font-size:0.78rem;color:#64748b;margin:-10px 0 14px;">*Indicative non-binding range. Final quote is shared after a free discovery call.</p>' +
        '<form id="estLeadForm">' +
          '<div class="form-grid">' +
            '<div class="form-group"><label for="estName">Your Name *</label><input id="estName" class="form-control" required placeholder="Full name" /></div>' +
            '<div class="form-group"><label for="estEmail">Email / Phone *</label><input id="estEmail" class="form-control" required placeholder="you@company.com" /></div>' +
          '</div>' +
          '<div style="display:flex;gap:10px;">' +
            '<button type="submit" class="btn btn-primary" style="flex:1;">Request Exact Quote →</button>' +
            '<button type="button" id="estResetBtn" class="btn btn-secondary">Reset</button>' +
          '</div>' +
          '<div id="estAlert" class="form-alert"></div>' +
        '</form>' +
      '</div>';
    document.body.appendChild(estBackdrop);

    function calcEstimate() {
      const sel = document.getElementById('estType');
      let base = parseInt(sel.value, 10) || 25000;
      const checked = Array.from(estBackdrop.querySelectorAll('.est-chip input:checked'));
      checked.forEach((c) => { base += parseInt(c.value, 10) || 0; });
      const lowK = Math.round(base / 1000);
      const highK = Math.round((base * 1.25) / 1000);
      const weeks = Math.max(2, Math.round(base / 18000));
      document.getElementById('estTotal').textContent = '₹' + lowK + 'K – ₹' + highK + 'K';
      document.getElementById('estWeeks').textContent = weeks + '–' + (weeks + 1) + ' Weeks';
      return {
        label: sel.options[sel.selectedIndex].dataset.label,
        budget: '₹' + lowK + 'K – ₹' + highK + 'K',
        features: checked.map((c) => c.dataset.feat)
      };
    }

    function openEstimatorModal() {
      calcEstimate();
      estBackdrop.classList.add('open');
      const sel = document.getElementById('estType');
      if (sel) sel.focus();
    }
    const headerEstBtn = document.getElementById('openEstimatorBtn');
    const mobileEstBtn = document.getElementById('openEstimatorMobileBtn');
    if (headerEstBtn) headerEstBtn.addEventListener('click', openEstimatorModal);
    if (mobileEstBtn) mobileEstBtn.addEventListener('click', () => {
      const md = document.getElementById('mobileDrawer');
      if (md) md.classList.remove('open');
      openEstimatorModal();
    });
    document.getElementById('estClose').addEventListener('click', () => {
      estBackdrop.classList.remove('open');
      if (headerEstBtn) headerEstBtn.focus();
    });
    estBackdrop.addEventListener('click', (e) => {
      if (e.target === estBackdrop) estBackdrop.classList.remove('open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && estBackdrop.classList.contains('open')) {
        estBackdrop.classList.remove('open');
        if (headerEstBtn) headerEstBtn.focus();
      }
    });
    document.getElementById('estType').addEventListener('change', calcEstimate);
    estBackdrop.querySelectorAll('.est-chip input').forEach((cb) => cb.addEventListener('change', calcEstimate));
    document.getElementById('estResetBtn').addEventListener('click', () => {
      document.getElementById('estType').selectedIndex = 0;
      estBackdrop.querySelectorAll('.est-chip input').forEach((cb) => { cb.checked = false; });
      document.getElementById('estAlert').className = 'form-alert';
      calcEstimate();
    });

    document.getElementById('estLeadForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('estName').value.trim();
      const email = document.getElementById('estEmail').value.trim();
      const est = calcEstimate();
      const rec = window.DiziwebStore.addLead({
        name,
        email,
        service: est.label,
        budget: est.budget,
        source: 'Cost Estimator',
        message: 'Requested quote for ' + est.label + (est.features.length ? ' with: ' + est.features.join(', ') : '.')
      });
      const alertBox = document.getElementById('estAlert');
      alertBox.className = 'form-alert success';
      alertBox.innerHTML = 'Quote request <strong>' + rec.id + '</strong> saved! View it live inside <a href="admin.html" style="text-decoration:underline;color:#065f46;">Admin Panel</a>.';
      e.target.reset();
    });

    // D) Sync Dynamic FAQs on homepage if modified in Admin
    const faqList = document.querySelector('.faq-list');
    if (faqList && state.faqs && state.faqs.length > 0 && localStorage.getItem(window.DiziwebStore.STORAGE_KEY)) {
      faqList.innerHTML = state.faqs.map((f) =>
        '<div class="faq-item">' +
          '<button class="faq-question" aria-expanded="false">' +
            '<span>' + f.question.replace(/[<>&]/g, '') + '</span>' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
          '</button>' +
          '<div class="faq-answer"><div class="faq-answer-inner">' + f.answer.replace(/[<>&]/g, '') + '</div></div>' +
        '</div>'
      ).join('');
      // Re-bind accordion click handlers
      const items = faqList.querySelectorAll('.faq-item');
      items.forEach((item) => {
        const btn = item.querySelector('.faq-question');
        const ans = item.querySelector('.faq-answer');
        btn.addEventListener('click', () => {
          const open = item.classList.contains('open');
          items.forEach((o) => {
            o.classList.remove('open');
            o.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
            o.querySelector('.faq-answer').style.maxHeight = null;
          });
          item.classList.toggle('open', !open);
          btn.setAttribute('aria-expanded', String(!open));
          ans.style.maxHeight = !open ? ans.scrollHeight + 'px' : null;
        });
      });
    }

    // E) Sync Footer Email dynamically from Admin Settings
    document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
      if (a.textContent.trim().includes('@') && s.email) {
        a.href = 'mailto:' + s.email;
        a.textContent = s.email;
      }
    });
  }
  // 12. Header "Services" Hover Mega Menu (Zerozilla-style 3-column dropdown)
  const navServicesLink = document.querySelector('.nav-links a[href="services.html"]');
  if (navServicesLink && !navServicesLink.parentElement.classList.contains('nav-services-wrap')) {
    const wrap = document.createElement('div');
    wrap.className = 'nav-services-wrap';
    navServicesLink.parentNode.insertBefore(wrap, navServicesLink);
    wrap.appendChild(navServicesLink);

    // Add crisp chevron caret
    const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    caret.setAttribute('class', 'caret');
    caret.setAttribute('viewBox', '0 0 24 24');
    caret.setAttribute('fill', 'none');
    caret.setAttribute('stroke', 'currentColor');
    caret.setAttribute('stroke-width', '2.5');
    caret.innerHTML = '<polyline points="6 9 12 15 18 9"/>';
    navServicesLink.appendChild(caret);

    const mega = document.createElement('div');
    mega.className = 'mega-menu';
    mega.setAttribute('role', 'region');
    mega.setAttribute('aria-label', 'Services Menu');
    mega.innerHTML =
      '<div class="mega-grid">' +
        '<div class="mega-col">' +
          '<h5>Launch &amp; Growth</h5>' +
          '<ul>' +
            '<li><a href="service-website-development.html">Website Development</a></li>' +
            '<li><a href="service-admin-panel-development.html">Admin Panel &amp; CRM</a></li>' +
            '<li><a href="service-branding-identity.html">Branding &amp; Logo Design</a></li>' +
            '<li><a href="service-seo-aeo-geo-sxo.html">SEO, AEO, GEO &amp; SXO</a></li>' +
            '<li><a href="service-google-search-console.html">Google Search Console</a></li>' +
            '<li><a href="service-google-business-profile.html">Google Business (GMB)</a></li>' +
            '<li><a href="service-meta-ads.html">Meta Ads (FB &amp; Insta)</a></li>' +
          '</ul>' +
        '</div>' +
        '<div class="mega-col">' +
          '<h5>Development &amp; Modernisation</h5>' +
          '<ul>' +
            '<li><a href="service-product-development.html">Product Development</a></li>' +
            '<li><a href="service-software-development.html">Software Development</a></li>' +
            '<li><a href="service-application-modernization.html">Application Modernization</a></li>' +
            '<li><a href="service-web-mobile-development.html">Web &amp; Mobile Development</a></li>' +
            '<li><a href="service-ecommerce-development.html">Ecommerce Development</a></li>' +
            '<li><a href="service-experience-design.html">Experience Design</a></li>' +
          '</ul>' +
        '</div>' +
        '<div class="mega-col">' +
          '<h5>AI, Data &amp; Cloud</h5>' +
          '<ul>' +
            '<li><a href="service-ai-automation.html">AI &amp; Intelligent Automation</a></li>' +
            '<li><a href="service-data-bi-analytics.html">Data, BI &amp; Analytics</a></li>' +
            '<li><a href="service-cloud-devops.html">Cloud &amp; DevOps</a></li>' +
            '<li><a href="service-enterprise-integrations.html">Enterprise Applications &amp; Integrations</a></li>' +
          '</ul>' +
        '</div>' +
        '<div class="mega-col">' +
          '<h5>Quality, Security &amp; Support</h5>' +
          '<ul>' +
            '<li><a href="service-quality-development.html">Quality Development</a></li>' +
            '<li><a href="service-cybersecurity-vapt.html">Cybersecurity &amp; VAPT</a></li>' +
            '<li><a href="service-managed-teams.html">Managed Development Teams</a></li>' +
            '<li><a href="service-application-support.html">Application Support &amp; Maintenance</a></li>' +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="mega-footer">' +
        '<span>Need a technology partner for a complex challenge?</span>' +
        '<a href="contact.html">Discuss Your Project ↗</a>' +
      '</div>';

    wrap.appendChild(mega);

    let closeTimer = null;
    const alignMega = () => {
      if (header) {
        mega.style.top = Math.round(header.getBoundingClientRect().bottom + 4) + 'px';
      }
    };
    const openMega = () => {
      clearTimeout(closeTimer);
      alignMega();
      wrap.classList.add('mega-open');
    };
    const scheduleClose = () => {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => wrap.classList.remove('mega-open'), 240);
    };

    wrap.addEventListener('mouseenter', openMega);
    wrap.addEventListener('mouseleave', scheduleClose);
    mega.addEventListener('mouseenter', openMega);
    mega.addEventListener('mouseleave', scheduleClose);
    wrap.addEventListener('focusin', openMega);
    window.addEventListener('scroll', () => {
      if (wrap.classList.contains('mega-open')) alignMega();
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') wrap.classList.remove('mega-open');
    });
    alignMega();
  }
  // 13. Mobile Drawer Expandable Services Accordion (all 14 dedicated pages!)
  const mobileSvcLink = document.querySelector('#mobileDrawer a[href="services.html"]');
  if (mobileSvcLink && !mobileSvcLink.parentElement.classList.contains('mobile-svc-row')) {
    const row = document.createElement('div');
    row.className = 'mobile-svc-row';
    mobileSvcLink.parentNode.insertBefore(row, mobileSvcLink);
    row.appendChild(mobileSvcLink);

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'mobile-svc-toggle';
    toggleBtn.setAttribute('aria-label', 'Show all services');
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>';
    row.appendChild(toggleBtn);

    const panel = document.createElement('div');
    panel.className = 'mobile-svc-panel';
    panel.innerHTML =
      '<div class="mobile-svc-group">' +
        '<h6>Launch &amp; Growth</h6>' +
        '<a href="service-website-development.html">Website Development</a>' +
        '<a href="service-admin-panel-development.html">Admin Panel &amp; CRM</a>' +
        '<a href="service-branding-identity.html">Branding &amp; Logo Design</a>' +
        '<a href="service-seo-aeo-geo-sxo.html">SEO, AEO, GEO &amp; SXO</a>' +
        '<a href="service-google-search-console.html">Google Search Console</a>' +
        '<a href="service-google-business-profile.html">Google Business (GMB)</a>' +
        '<a href="service-meta-ads.html">Meta Ads (Facebook &amp; Instagram)</a>' +
      '</div>' +
      '<div class="mobile-svc-group">' +
        '<h6>Development &amp; Modernisation</h6>' +
        '<a href="service-product-development.html">Product Development</a>' +
        '<a href="service-software-development.html">Software Development</a>' +
        '<a href="service-application-modernization.html">Application Modernization</a>' +
        '<a href="service-web-mobile-development.html">Web &amp; Mobile Development</a>' +
        '<a href="service-ecommerce-development.html">Ecommerce Development</a>' +
        '<a href="service-experience-design.html">Experience Design</a>' +
      '</div>' +
      '<div class="mobile-svc-group">' +
        '<h6>AI, Data &amp; Cloud</h6>' +
        '<a href="service-ai-automation.html">AI &amp; Intelligent Automation</a>' +
        '<a href="service-data-bi-analytics.html">Data, BI &amp; Analytics</a>' +
        '<a href="service-cloud-devops.html">Cloud &amp; DevOps</a>' +
        '<a href="service-enterprise-integrations.html">Enterprise Applications &amp; Integrations</a>' +
      '</div>' +
      '<div class="mobile-svc-group">' +
        '<h6>Quality, Security &amp; Managed Services</h6>' +
        '<a href="service-quality-development.html">Quality Development</a>' +
        '<a href="service-cybersecurity-vapt.html">Cybersecurity &amp; VAPT</a>' +
        '<a href="service-managed-teams.html">Managed Development Teams</a>' +
        '<a href="service-application-support.html">Application Support &amp; Maintenance</a>' +
      '</div>';

    row.insertAdjacentElement('afterend', panel);

    toggleBtn.addEventListener('click', () => {
      const open = panel.classList.toggle('open');
      toggleBtn.classList.toggle('open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
    });

    panel.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (mobileDrawer) mobileDrawer.classList.remove('open');
        if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
  // 14. Studio-Grade Motion Suite (Scroll Progress, Staggered Reveals & 3D Tilt)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    // A) Top Gradient Scroll Progress Bar
    const progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.prepend(progressBar);

    const updateProgress = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      progressBar.style.width = pct.toFixed(2) + '%';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    // B) Staggered Card Reveal inside Grids
    const staggerGroups = document.querySelectorAll('.grid-2, .grid-3, .grid-4, .process-grid, .industry-grid');
    if ('IntersectionObserver' in window) {
      const childObs = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.querySelectorAll('.reveal-child').forEach((child) => {
                child.classList.add('in-view');
              });
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );

      staggerGroups.forEach((group) => {
        const items = Array.from(group.children);
        items.forEach((el, idx) => {
          el.classList.add('reveal-child');
          el.style.setProperty('--stagger', Math.min(idx * 65, 420) + 'ms');
        });
        childObs.observe(group);
      });
    }

    // C) Subtle Pointer 3D Tilt on Desktop Cards & Hero Visual
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const tiltTargets = document.querySelectorAll('.card, .showcase-card-dark, .hero-image-card');
      tiltTargets.forEach((el) => {
        el.classList.add('tilt-card');
        el.addEventListener('mousemove', (e) => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform =
            'perspective(900px) rotateX(' + (-y * 4.5).toFixed(2) + 'deg) rotateY(' + (x * 4.5).toFixed(2) + 'deg) translateY(-4px)';
        });
        el.addEventListener('mouseleave', () => {
          el.style.transform = '';
        });
      });
    }
    // D) Dynamic Animated Hero Headline Rotator
    const heroRotator = document.getElementById('heroRotator');
    if (heroRotator) {
      const phrases = (heroRotator.dataset.phrases || '').split('|').filter(Boolean);
      if (phrases.length > 1) {
        let pIdx = 0;
        setInterval(() => {
          heroRotator.classList.add('is-swapping');
          setTimeout(() => {
            pIdx = (pIdx + 1) % phrases.length;
            heroRotator.textContent = phrases[pIdx];
            heroRotator.classList.remove('is-swapping');
          }, 360);
        }, 2800);
      }
    }
  }

  // E) Attractive Customer Services Promo Popup (shown once per session on public pages)
  const PROMO_KEY = 'diziweb_services_promo_seen_v1';
  if (!sessionStorage.getItem(PROMO_KEY) && !location.pathname.includes('admin.html')) {
    const promoBackdrop = document.createElement('div');
    promoBackdrop.className = 'promo-backdrop';
    promoBackdrop.id = 'svcPromoBackdrop';
    promoBackdrop.setAttribute('role', 'dialog');
    promoBackdrop.setAttribute('aria-modal', 'true');
    promoBackdrop.setAttribute('aria-label', 'Featured Diziweb.pro Services');
    promoBackdrop.innerHTML =
      '<div class="promo-modal">' +
        '<button type="button" class="promo-close" id="promoCloseBtn" aria-label="Close popup">×</button>' +
        '<div class="promo-eyebrow">✨ Grow Faster with Diziweb.pro</div>' +
        '<h3>Launch Your Brand, Website &amp; Lead Machine</h3>' +
        '<p class="promo-sub">Everything your business needs under one roof — modern code, automation, Google visibility, and high-converting Meta Ads.</p>' +
        '<div class="promo-grid">' +
          '<a href="service-meta-ads.html" class="promo-card">' +
            '<strong>Meta Ads (FB &amp; Insta) <span class="promo-new-tag">New</span></strong>' +
            '<span>Targeted lead-gen, Pixel/CAPI setup &amp; retargeting ads.</span>' +
          '</a>' +
          '<a href="service-website-development.html" class="promo-card">' +
            '<strong>Website &amp; E-Commerce</strong>' +
            '<span>Fast, mobile-first sites built to convert visitors into leads.</span>' +
          '</a>' +
          '<a href="service-admin-panel-development.html" class="promo-card">' +
            '<strong>Admin Panel &amp; CRM</strong>' +
            '<span>Manage leads, staff, orders &amp; analytics from one dashboard.</span>' +
          '</a>' +
          '<a href="service-seo-aeo-geo-sxo.html" class="promo-card">' +
            '<strong>SEO, AEO, GEO &amp; SXO</strong>' +
            '<span>Rank on Google, ChatGPT, Gemini &amp; local map searches.</span>' +
          '</a>' +
        '</div>' +
        '<div class="promo-actions">' +
          '<button type="button" class="btn btn-primary" id="promoEstBtn">Calculate Project Cost →</button>' +
          '<a href="https://wa.me/919466903690?text=Hi%20Diziweb.pro!%20I%20want%20a%20free%20consultation%20for%20my%20business." target="_blank" rel="noopener noreferrer" class="btn btn-secondary">WhatsApp Free Call</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(promoBackdrop);

    function closePromo() {
      promoBackdrop.classList.remove('open');
      sessionStorage.setItem(PROMO_KEY, '1');
    }

    document.getElementById('promoCloseBtn').addEventListener('click', closePromo);
    promoBackdrop.addEventListener('click', (e) => {
      if (e.target === promoBackdrop) closePromo();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && promoBackdrop.classList.contains('open')) closePromo();
    });
    document.getElementById('promoEstBtn').addEventListener('click', () => {
      closePromo();
      const estBtn = document.getElementById('openEstimatorBtn');
      if (estBtn) estBtn.click();
    });

    setTimeout(() => {
      if (!document.querySelector('.est-backdrop.open')) {
        promoBackdrop.classList.add('open');
      }
    }, 6500);
  }
})();
