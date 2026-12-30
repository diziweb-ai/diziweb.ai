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

  // Deep built-in bilingual (English + Hinglish) knowledge base covering all 21 services & FAQs
  const SMART_KB = [
    {
      keys: ['meta ads', 'facebook ads', 'instagram ads', 'fb ads', 'insta ads', 'paid ads', 'social media ads', 'campaign', 'cpl', 'roas', 'pixel', 'capi', 'retargeting'],
      en: '**Meta Ads (Facebook & Instagram)** (`service-meta-ads.html`):\n• Campaign setup, Pixel/CAPI tracking, audience testing, WhatsApp Click-to-Chat & lead-gen funnels.\n• Management starts around **₹15K/month** *(ad spend paid directly to Meta so you own 100% of your data)*.\n• Setup time: **3–5 days**. Want a custom ad plan? Share your business & city!',
      hi: '**Meta Ads (Facebook & Instagram)** (`service-meta-ads.html`):\n• Lead-gen, WhatsApp Click-to-Chat, Pixel/CAPI setup, audience testing aur retargeting campaigns.\n• Management **₹15K/month** se start *(ad spend seedha Meta ko pay hota hai — data 100% aapka rehta hai)*.\n• Setup time: **3–5 din**. Apna business type aur city batayein, exact plan share kar dunga!'
    },
    {
      keys: ['seo', 'aeo', 'geo', 'sxo', 'rank', 'ranking', 'traffic', 'google rank', 'chatgpt rank', 'ai search', 'backlink', 'keyword'],
      en: '**SEO, AEO, GEO & SXO Setup** (`service-seo-aeo-geo-sxo.html`):\n• Rank on Google Search (**SEO**), AI Overviews/answers (**AEO**), ChatGPT/Gemini/Perplexity (**GEO**), plus fast conversion UX (**SXO**).\n• Includes schema markup, `sitemap.xml`, `robots.txt`, `llms.txt`, and Core Web Vitals tuning.\n• Typical setup: **7–14 days**.',
      hi: '**SEO, AEO, GEO & SXO Setup** (`service-seo-aeo-geo-sxo.html`):\n• Google (**SEO**), AI Answers (**AEO**), ChatGPT/Gemini (**GEO**) aur better conversion UX (**SXO**) ke liye complete setup.\n• Technical schema, `sitemap.xml`, `llms.txt` aur speed optimization included.\n• Typical timeline: **7–14 din**.'
    },
    {
      keys: ['gmb', 'google business', 'google my business', 'maps', 'local seo', 'near me', 'review', 'map listing'],
      en: '**Google Business Profile (GMB)** (`service-google-business-profile.html`):\n• Complete Maps listing setup, keyword-rich categories, services catalog, Q&A, branding visuals, and review-growth workflow.\n• Typical delivery: **3–7 days**.',
      hi: '**Google Business Profile (GMB)** (`service-google-business-profile.html`):\n• Google Maps listing setup, categories, services, photos, local SEO aur review system complete ready.\n• Typical delivery: **3–7 din**.'
    },
    {
      keys: ['gsc', 'search console', 'analytics', 'ga4', 'indexing', 'sitemap', 'crawl'],
      en: '**Google Search Console & Analytics (GA4)** (`service-google-search-console.html`):\n• Property verification, sitemap submission, indexing error fixes, Core Web Vitals check, and GA4 conversion tracking.\n• Typical delivery: **1–3 days**.',
      hi: '**Google Search Console & GA4 Analytics** (`service-google-search-console.html`):\n• Domain verification, sitemap submit, indexing errors fix, aur GA4 lead tracking setup.\n• Typical delivery: **1–3 din**.'
    },
    {
      keys: ['admin panel', 'crm', 'erp', 'dashboard', 'inventory', 'billing', 'gst', 'portal', 'staff panel', 'lead management'],
      en: '**Admin Panel, CRM & ERP Development** (`service-admin-panel-development.html`):\n• Custom role-based dashboards with leads inbox, orders, GST billing, staff controls, database sync, and OTP security.\n• Indicative range: **from ₹75K** *(timeline: 10–21+ days)* depending on modules.',
      hi: '**Custom Admin Panel, CRM & ERP** (`service-admin-panel-development.html`):\n• Leads inbox, staff roles, orders/billing, live database sync aur secure OTP login wala complete dashboard.\n• Starting range: **₹75K se** *(timeline: 10–21+ din)* — exact quote Cost Estimator se check karein!'
    },
    {
      keys: ['ecommerce', 'e-commerce', 'online store', 'shop', 'shopping', 'cart', 'razorpay', 'payment gateway', 'shopify', 'woocommerce'],
      en: '**E-Commerce Development** (`service-ecommerce-development.html`):\n• Mobile-first online stores with product filters, cart/checkout, Razorpay/Stripe payments, GST invoices, order tracking & admin panel.\n• See our reference concept **VeloCart** on `portfolio.html`.',
      hi: '**E-Commerce Store Development** (`service-ecommerce-development.html`):\n• Complete online store: product catalog, cart, checkout, payment gateway (Razorpay/UPI), GST billing aur admin panel.\n• Reference concept: **VeloCart** (`portfolio.html`).'
    },
    {
      keys: ['website', 'web design', 'web development', 'landing page', 'business site', 'site banwana', 'website banani'],
      en: '**Website Design & Development** (`service-website-development.html`):\n• Fast, responsive, SEO/AEO-ready business websites built with modern code (100% client IP ownership).\n• Indicative range: **from ₹25K** *(timeline: 7–14 days)*. Try the **Cost Estimator** button in the header!',
      hi: '**Website Design & Development** (`service-website-development.html`):\n• Fast, mobile-friendly aur SEO-ready business website with clean code & 100% ownership.\n• Starting range: **₹25K se** *(timeline: 7–14 din)*. Header mein **Cost Estimator** button se instant estimate dekh sakte hain!'
    },
    {
      keys: ['mobile app', 'android', 'ios', 'flutter', 'app banwana', 'app development', 'react native', 'play store'],
      en: '**Web & Mobile App Development** (`service-web-mobile-development.html`):\n• Cross-platform iOS & Android apps (Flutter / React Native) plus scalable backend APIs and admin panels.\n• Indicative range: **from ₹55K** *(non-binding estimate; exact quote after discovery call)*.',
      hi: '**Web & Mobile App Development** (`service-web-mobile-development.html`):\n• Android & iOS apps (Flutter / React Native) with backend API aur admin panel.\n• Starting range: **₹55K se** *(final quote requirements dekh kar)*. Apna app idea batayein!'
    },
    {
      keys: ['logo', 'branding', 'brand identity', 'visiting card', 'palette', 'typography', 'graphic'],
      en: '**Branding & Logo Design** (`service-branding-identity.html`):\n• Custom logo marks, typography, color systems, social kits, and clean brand guidelines built for digital trust.\n• Typical delivery: **5–10 days**.',
      hi: '**Branding & Logo Design** (`service-branding-identity.html`):\n• Professional logo, brand colors, typography, social media kit aur brand guidelines.\n• Typical delivery: **5–10 din**.'
    },
    {
      keys: ['ai', 'chatbot', 'automation', 'rag', 'llm', 'agent', 'workflow', 'openai', 'gemini', 'whatsapp bot'],
      en: '**AI & Intelligent Automation** (`service-ai-automation.html`):\n• Private RAG knowledge assistants, document parsing, lead-capture chatbots, and workflow automation agents.\n• Indicative range: **from ₹60K** depending on integrations and guardrails.',
      hi: '**AI & Intelligent Automation** (`service-ai-automation.html`):\n• Custom AI chatbots, document parsing, RAG assistants aur automated business workflows.\n• Starting range: **₹60K se** (integrations ke hisab se).'
    },
    {
      keys: ['saas', 'software', 'product development', 'mvp', 'startup', 'multi-tenant', 'custom software'],
      en: '**Product & SaaS Software Development** (`service-product-development.html` & `service-software-development.html`):\n• End-to-end MVPs, multi-tenant SaaS platforms, API ecosystems, and custom business software.\n• Indicative range: **from ₹85K** for SaaS platforms.',
      hi: '**Product & SaaS Software Development** (`service-product-development.html`):\n• Startup MVPs, multi-tenant SaaS platforms, custom APIs aur scalable software.\n• Starting range: **₹85K se**.'
    },
    {
      keys: ['cloud', 'devops', 'vercel', 'aws', 'docker', 'ci/cd', 'hosting', 'deploy', 'server', 'ssl'],
      en: '**Cloud & DevOps** (`service-cloud-devops.html`):\n• CI/CD automation, cloud deployment (Vercel / AWS), SSL, CDN performance, database setup, and backup strategies.',
      hi: '**Cloud & DevOps** (`service-cloud-devops.html`):\n• Cloud deployment (Vercel/AWS), CI/CD, SSL, CDN speed, database aur backup setup.'
    },
    {
      keys: ['security', 'vapt', 'cybersecurity', 'hack', 'owasp', 'audit', 'qa', 'testing', 'bug'],
      en: '**Quality & Cybersecurity (VAPT)** (`service-cybersecurity-vapt.html` & `service-quality-development.html`):\n• Automated QA, performance audits, OWASP security reviews, auth hardening, and vulnerability assessments.',
      hi: '**QA Testing & Cybersecurity (VAPT)** (`service-cybersecurity-vapt.html`):\n• Automated QA, speed audits, OWASP security check aur vulnerability testing.'
    },
    {
      keys: ['data', 'bi', 'power bi', 'reporting', 'kpi', 'pipeline', 'sql', 'database'],
      en: '**Data, BI & Analytics** (`service-data-bi-analytics.html`):\n• Structured PostgreSQL/SQL pipelines, executive KPI dashboards, and automated decision-support reporting.',
      hi: '**Data, BI & Analytics** (`service-data-bi-analytics.html`):\n• SQL/PostgreSQL pipelines, live KPI dashboards aur business reporting setup.'
    },
    {
      keys: ['ui', 'ux', 'design', 'figma', 'wireframe', 'prototype', 'redesign'],
      en: '**Experience Design (UI/UX)** (`service-experience-design.html`):\n• User research, Figma wireframes, interactive prototypes, accessible design systems, and high-converting interfaces.',
      hi: '**UI/UX Experience Design** (`service-experience-design.html`):\n• Wireframes, Figma prototypes, modern design system aur conversion-focused UI.'
    },
    {
      keys: ['support', 'maintenance', 'modernization', 'legacy', 'upgrade', 'integration', 'api', 'managed team', 'dedicated'],
      en: 'We also offer **Application Modernization** (`service-application-modernization.html`), **Support & Maintenance** (`service-application-support.html`), **Enterprise Integrations** (`service-enterprise-integrations.html`), and **Managed Teams** (`service-managed-teams.html`).',
      hi: 'Hum **Application Modernization**, **Support & Maintenance**, **API/Enterprise Integrations**, aur **Dedicated Managed Teams** bhi provide karte hain — details `services.html` par dekhein!'
    },
    {
      keys: ['price', 'cost', 'budget', 'quote', 'charge', 'fees', 'rate', 'kitna', 'kharcha', 'paise', 'rupee', 'inr'],
      en: '**Indicative Starting Ranges** *(non-binding — final quote after discovery call)*:\n• Website: **from ₹25K** · Mobile/Web App: **from ₹55K**\n• AI Automation: **from ₹60K** · CRM/ERP: **from ₹75K**\n• SaaS Platform: **from ₹85K** · Meta Ads: **from ₹15K/mo**\n\nClick **Cost Estimator** in the top header for a quick custom estimate!',
      hi: '**Starting Indicative Ranges** *(exact quote free call ke baad)*:\n• Website: **₹25K se** · Mobile/Web App: **₹55K se**\n• AI Automation: **₹60K se** · CRM/ERP: **₹75K se**\n• SaaS Platform: **₹85K se** · Meta Ads: **₹15K/mo se**\n\nTop header mein **Cost Estimator** button se apna instant estimate check karein!'
    },
    {
      keys: ['time', 'timeline', 'delivery', 'days', 'week', 'deadline', 'kitne din', 'kab tak', 'duration'],
      en: '**Typical Delivery Timelines:**\n• GSC / Analytics: **1–3 days** · GMB: **3–7 days**\n• Meta Ads Setup: **3–5 days** · Branding: **5–10 days**\n• Website / SEO Setup: **7–14 days** · Admin/SaaS/CRM: **10–21+ days**',
      hi: '**Typical Delivery Timelines:**\n• GSC / Analytics: **1–3 din** · GMB: **3–7 din**\n• Meta Ads Setup: **3–5 din** · Branding: **5–10 din**\n• Website / SEO Setup: **7–14 din** · Admin/SaaS/CRM: **10–21+ din**'
    },
    {
      keys: ['founder', 'sunil', 'owner', 'who are you', 'about', 'kaun', 'company', 'team', 'experience'],
      en: '**Diziweb.pro** is a founder-led software & digital growth studio founded by **Sunil Prajapati** (4+ years full-stack experience in React, Next.js, Node.js, TypeScript, PostgreSQL, Flutter, SaaS, CRM/ERP & AI automation). Read more on `about.html`.',
      hi: '**Diziweb.pro** ke founder **Sunil Prajapati** hain (4+ saal ka experience — React, Next.js, Node.js, TypeScript, PostgreSQL, Flutter, SaaS, CRM/ERP & AI). Full details `about.html` par dekhein.'
    },
    {
      keys: ['portfolio', 'work', 'project', 'example', 'demo', 'case study', 'sample'],
      en: 'Explore our **6 solution concepts & reference architectures** on `portfolio.html`: **SignFlow AI**, **OpsPulse**, **CampusBridge**, **DocuSense**, **VeloCart**, and **PassGrid** *(clearly labeled as reference architectures until client case studies are published)*.',
      hi: 'Hamare **6 solution concepts & reference architectures** `portfolio.html` par dekhein: **SignFlow AI**, **OpsPulse**, **CampusBridge**, **DocuSense**, **VeloCart**, aur **PassGrid**.'
    },
    {
      keys: ['domain', 'check domain', '.com', '.pro', '.in', 'available', 'domain name'],
      en: 'Check domain availability live on our homepage: `index.html#domain-checker` (supports `.com`, `.ai`, `.in`, `.co`, `.io`, `.net`, `.org`, `.tech`).',
      hi: 'Homepage par live domain availability check karein: `index.html#domain-checker` (`.com`, `.ai`, `.in`, `.co`, `.io`, `.net`, `.org`, `.tech`).'
    },
    {
      keys: ['contact', 'call', 'phone', 'number', 'whatsapp', 'email', 'mail', 'timing', 'hours', 'open', 'office', 'baat', 'sampark'],
      en: '**Contact Diziweb.pro:**\n• WhatsApp / Call: **+91 94669 03690**\n• Email: **diziweb.ai@gmail.com**\n• Hours: **Mon–Sat, 9:30 AM–6:30 PM IST**\n• Form: `contact.html` — or drop your phone/email right here!',
      hi: '**Diziweb.pro Contact Details:**\n• WhatsApp / Call: **+91 94669 03690**\n• Email: **diziweb.ai@gmail.com**\n• Timing: **Mon–Sat, 9:30 AM–6:30 PM IST**\n• Form: `contact.html` — ya apna number/email yahi bhej dein!'
    },
    {
      keys: ['ownership', 'ip', 'source code', 'rights', 'nda', 'privacy', 'legal', 'contract', 'refund'],
      en: 'Clients retain **100% IP ownership** of custom code & deliverables upon project completion. We follow secure coding, least-privilege access, and clear privacy terms (`privacy-policy.html`, `terms.html`).',
      hi: 'Project complete hone par custom code aur deliverables ki **100% IP ownership** aapki hoti hai. Security aur privacy terms `privacy-policy.html` aur `terms.html` par dekh sakte hain.'
    },
    {
      keys: ['hi', 'hello', 'hey', 'namaste', 'hii', 'hlo', 'good morning', 'good evening', 'help', 'start'],
      en: 'Hi! 👋 I’m **DiziAI** from Diziweb.pro. Ask me anything about **Websites, Admin/CRM, Mobile Apps, AI Automation, SEO/AEO/GEO, Meta Ads (FB & Insta), pricing, or timelines**!',
      hi: 'Namaste! 👋 Main **DiziAI** hoon (Diziweb.pro). Mujhse **Website, Admin/CRM, Mobile App, AI Automation, SEO/AEO/GEO, Meta Ads (FB & Insta), pricing ya timeline** — kuch bhi pooch sakte hain!'
    },
    {
      keys: ['thanks', 'thank you', 'thx', 'dhanyavad', 'shukriya', 'ok', 'great', 'nice', 'awesome', 'bye'],
      en: 'You’re welcome! 😊 Whenever you’re ready to start, drop your **phone/email** here or message us on WhatsApp (**+91 94669 03690**).',
      hi: 'Shukriya! 😊 Jab bhi start karna ho, apna **number/email** yahan share karein ya WhatsApp (**+91 94669 03690**) par message karein.'
    }
  ];

  const HINGLISH_REGEX = /\b(hai|hain|kar|karo|karna|chahiye|kitna|kitne|batao|bata|kaise|kya|kab|kaun|mera|mere|apna|hum|mujhe|aap|yaar|bhai|nahi|nhi|banwana|banani|paisa|paise|kharcha|din|saal|sampark|baat|dhanyavad|shukriya|namaste|wala|wali|se|mein|ko|ke|ki)\b/i;
  const chatHistory = [];

  function findReply(msg, liveCfg) {
    const lower = msg.toLowerCase();
    const isHinglish = HINGLISH_REGEX.test(lower);

    // 1. Auto-detect phone or email -> capture lead immediately in Neon DB!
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
      return isHinglish
        ? 'Thank you! Aapki request (**Ref: ' + rec.id + '**) hamari team inbox mein save ho gayi hai. Sunil Prajapati jaldi **' + contact + '** par contact karenge!'
        : 'Thank you! I’ve saved your request (**Ref: ' + rec.id + '**) in our team inbox. Sunil Prajapati will reach out shortly on **' + contact + '**!';
    }

    // 2. Check custom Admin-configured rules first (so Admin overrides always work)
    const rules = Array.isArray(liveCfg.rules) ? liveCfg.rules : [];
    let bestCustom = null;
    let bestCustomScore = 0;
    for (const r of rules) {
      const kws = String(r.keywords || '')
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      let score = 0;
      for (const kw of kws) {
        if (lower.includes(kw)) score += kw.length > 4 ? 3 : 1.5;
      }
      if (score > bestCustomScore) {
        bestCustomScore = score;
        bestCustom = r;
      }
    }

    // 3. Score built-in Smart Knowledge Base (30+ English/Hinglish topics)
    let bestSmart = null;
    let bestSmartScore = 0;
    for (const item of SMART_KB) {
      let score = 0;
      for (const kw of item.keys) {
        if (lower.includes(kw)) score += kw.length > 5 ? 3 : (kw.includes(' ') ? 3.5 : 1.5);
      }
      if (score > bestSmartScore) {
        bestSmartScore = score;
        bestSmart = item;
      }
    }

    if (bestSmart && bestSmartScore >= bestCustomScore) {
      return isHinglish ? bestSmart.hi : bestSmart.en;
    }
    if (bestCustom) {
      return bestCustom.reply;
    }

    return isHinglish
      ? 'Main aapki madad **Websites, Admin/CRM, Mobile Apps, AI Automation, SEO/AEO/GEO, Meta Ads (FB & Insta)**, pricing aur timelines mein kar sakta hoon! Exact answer ke liye apna sawal thoda detail mein likhein, ya **phone/email** share karein — hamari team direct call karegi.'
      : (liveCfg.fallbackReply || 'I can help with **Websites, Admin/CRM, Mobile Apps, AI Automation, SEO/AEO/GEO, Meta Ads (FB & Insta)**, pricing, and timelines! Share a bit more detail or drop your **email/phone** for a direct callback.');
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
        '<div><strong>' + esc(botName) + '</strong><small id="aiStatusLabel"><span class="ai-online"></span> Smart AI · English &amp; Hinglish</small></div>' +
      '</div>' +
      '<button type="button" class="ai-close" id="aiChatClose" aria-label="Close AI Support">×</button>' +
    '</div>' +
    '<div class="ai-body" id="aiChatBody">' +
      '<div class="ai-msg bot">' + formatReply(cfg.greeting || 'Hi! 👋 I’m DiziAI — ask me about websites, admin panels, branding, SEO/AEO/GEO/SXO, Search Console, GMB, Meta Ads (FB & Insta), pricing, or timelines!') + '</div>' +
      '<div class="ai-chips" id="aiQuickChips">' +
        '<button type="button" data-ai-q="Website package details">Website</button>' +
        '<button type="button" data-ai-q="Admin panel &amp; CRM details">Admin Panel</button>' +
        '<button type="button" data-ai-q="Meta Ads Facebook and Instagram details">Meta Ads</button>' +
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

  async function handleSend(text) {
    const clean = text.trim();
    if (!clean) return;
    appendMsg('user', esc(clean));
    inputEl.value = '';
    chatHistory.push({ role: 'user', text: clean });
    if (chatHistory.length > 10) chatHistory.splice(0, chatHistory.length - 10);

    const typing = appendMsg('bot typing', '<span></span><span></span><span></span>');
    const freshCfg = store.loadState().aiSupport || cfg;

    // 1. Always capture email/phone locally + Neon DB first
    const hasContact = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(clean) ||
      /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/.test(clean);

    let reply = '';
    if (!hasContact && typeof fetch === 'function' && !String(location.port || '').match(/^(8080|5500|3000)$/)) {
      try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 8000);
        const resp = await fetch('/api/ai-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: clean, history: chatHistory.slice(0, -1) }),
          signal: controller.signal
        });
        clearTimeout(tid);
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.live && data.reply) {
            reply = data.reply;
            const statusLbl = document.getElementById('aiStatusLabel');
            if (statusLbl) statusLbl.innerHTML = '<span class="ai-online"></span> Live AI Connected';
          }
        }
      } catch {
        // Fallback silently to smart built-in knowledge base
      }
    }

    if (!reply) {
      await new Promise((r) => setTimeout(r, 300));
      reply = findReply(clean, freshCfg);
    }

    typing.remove();
    appendMsg('bot', formatReply(reply));
    chatHistory.push({ role: 'bot', text: reply });
    logChat(clean, reply);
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
