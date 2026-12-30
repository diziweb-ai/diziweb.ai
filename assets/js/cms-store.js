/* ==========================================================================
   Diziweb.pro — Unified Local CMS & Leads Data Store
   Powers live Contact Form -> Admin Inbox, Services, Portfolio, FAQs & Settings.
   NOTE: Uses browser localStorage for instant zero-backend operation on static
   hosting or localhost. For multi-device production sync, swap the read/write
   helpers with your REST API (Node.js / PostgreSQL / Supabase / Firebase).
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'diziweb_cms_state_v3';

  const DEFAULT_STATE = {
    settings: {
      brandName: 'Diziweb.pro',
      email: 'diziweb.ai@gmail.com',
      phone: '+91 94669 03690',
      whatsapp: '919466903690',
      handle: '@diziweb.pro',
      location: 'India · Remote Worldwide',
      announcementEnabled: true,
      announcementText: '🚀 Book a Free Website, SaaS or AI Consultation — Get Your Custom Roadmap in 24 Hours!',
      announcementLink: 'contact.html',
      adminEmail: 'admin@diziweb.pro',
      adminPassword: 'Diziweb@2026'
    },
    services: [
      {
        id: 'product-engineering',
        title: 'Product & Software Development',
        shortDesc: 'Custom enterprise software, SaaS multi-tenant platforms, API ecosystems, and legacy application modernization.',
        category: 'Engineering',
        icon: 'code',
        active: true,
        tags: ['SaaS Multi-Tenancy', 'REST & GraphQL APIs', 'Legacy Modernization']
      },
      {
        id: 'web-mobile',
        title: 'Web & Mobile Development',
        shortDesc: 'Responsive web applications, headless e-commerce stores, CMS builds, and high-performance iOS & Android apps.',
        category: 'Platforms',
        icon: 'device',
        active: true,
        tags: ['React / Next.js', 'Flutter Apps', 'SEO Ready']
      },
      {
        id: 'ai-automation',
        title: 'AI & Intelligent Automation',
        shortDesc: 'Private knowledge assistants (RAG), workflow automation agents, document parsing, and predictive AI integrations.',
        category: 'Intelligence',
        icon: 'ai',
        active: true,
        tags: ['Enterprise RAG', 'Workflow Agents', 'LLM Guardrails']
      },
      {
        id: 'data-analytics',
        title: 'Data, BI & Analytics',
        shortDesc: 'Structured data pipelines, executive dashboards, real-time KPI tracking, and decision-support reporting.',
        category: 'Insights',
        icon: 'chart',
        active: true,
        tags: ['BI Dashboards', 'KPI Tracking', 'Role Analytics']
      },
      {
        id: 'cloud-devops',
        title: 'Cloud & DevOps',
        shortDesc: 'Automated CI/CD pipelines, containerized workloads, cloud cost optimization, monitoring, and disaster recovery.',
        category: 'Infrastructure',
        icon: 'cloud',
        active: true,
        tags: ['CI/CD Automation', 'CDN & SSL', 'Backup Strategy']
      },
      {
        id: 'qa-security',
        title: 'Quality Development & Security',
        shortDesc: 'Automated QA suites, performance benchmarking, OWASP security reviews, and vulnerability assessment readiness.',
        category: 'Assurance',
        icon: 'shield',
        active: true,
        tags: ['Automated QA', 'OWASP Reviews', 'Speed Audits']
      },
      {
        id: 'ui-ux',
        title: 'Experience Design (UI/UX)',
        shortDesc: 'Research-backed wireframes, interactive prototypes, accessible design systems, and conversion-focused interfaces.',
        category: 'Design',
        icon: 'palette',
        active: true,
        tags: ['Design Systems', 'Prototyping', 'WCAG AA']
      },
      {
        id: 'growth-teams',
        title: 'B2B Growth & Managed Teams',
        shortDesc: 'Technical SEO, B2B lead generation, content authority, plus dedicated full-stack and cloud developers on demand.',
        category: 'Growth',
        icon: 'users',
        active: true,
        tags: ['Technical SEO', 'Lead Generation', 'Dedicated Devs']
      },
      {
        id: 'meta-ads',
        title: 'Meta Ads (Facebook & Instagram)',
        shortDesc: 'ROI-focused Facebook & Instagram ad campaigns, pixel/CAPI tracking, high-converting creatives, retargeting, and lead-gen funnels.',
        category: 'Growth',
        icon: 'chart',
        active: true,
        tags: ['Facebook Ads', 'Instagram Ads', 'Lead Gen Funnels']
      }
    ],
    portfolio: [
      {
        id: 'signflow-ai',
        title: 'SignFlow AI',
        subtitle: 'Digital Document & E-Sign Workflows',
        category: 'ai saas',
        badge: 'AI & Compliance',
        gradient: 'g1',
        description: 'End-to-end approval pipelines with automated checklist verification, role-based access, tamper-evident audit logs, and API webhooks.',
        tags: ['Document AI', 'Audit Trail', 'REST APIs'],
        active: true
      },
      {
        id: 'opspulse',
        title: 'OpsPulse',
        subtitle: 'Unified Operations & SLA Console',
        category: 'saas',
        badge: 'Operations SaaS',
        gradient: 'g2',
        description: 'Centralized command workspace for task escalation, branch coordination, vendor management, and real-time operational reporting.',
        tags: ['Multi-Tenant', 'RBAC', 'Live Metrics'],
        active: true
      },
      {
        id: 'campusbridge',
        title: 'CampusBridge',
        subtitle: 'Employability & Placement Platform',
        category: 'web saas',
        badge: 'EdTech Portal',
        gradient: 'g3',
        description: 'Multi-role portal connecting students, institutions, and hiring teams with searchable skill directories and interview scheduling.',
        tags: ['Directory', 'Scheduling', 'Mobile First'],
        active: true
      },
      {
        id: 'docusense',
        title: 'DocuSense',
        subtitle: 'Private RAG Knowledge Assistant',
        category: 'ai web',
        badge: 'Knowledge AI',
        gradient: 'g4',
        description: 'Internal search and Q&A assistant grounded strictly in approved company manuals, SOPs, and support documentation with source citations.',
        tags: ['RAG Engine', 'Citations', 'Access Control'],
        active: true
      },
      {
        id: 'velocart',
        title: 'VeloCart',
        subtitle: 'High-Speed Headless Commerce',
        category: 'commerce web',
        badge: 'Headless Store',
        gradient: 'g5',
        description: 'Decoupled storefront optimized for Core Web Vitals, dynamic catalog filtering, SEO landing pages, and seamless checkout flows.',
        tags: ['Sub-Second UI', 'SEO Schema', 'Payments'],
        active: true
      },
      {
        id: 'passgrid',
        title: 'PassGrid',
        subtitle: 'Integrated Event & Ticketing Hub',
        category: 'web saas',
        badge: 'Events & Access',
        gradient: 'g6',
        description: 'Scalable booking engine supporting QR check-ins, tiered registrations, sponsor dashboards, and automated email confirmations.',
        tags: ['Ticketing', 'QR Check-In', 'Analytics'],
        active: true
      }
    ],
    faqs: [
      {
        id: 'faq-1',
        question: 'What core services does Diziweb.pro provide?',
        answer: 'We offer end-to-end product and software development, responsive web and mobile app development, AI and workflow automation, data and BI dashboards, cloud and DevOps infrastructure, QA and security reviews, UI/UX design, and B2B digital growth services.'
      },
      {
        id: 'faq-2',
        question: 'How do you ensure code ownership, privacy, and security?',
        answer: 'Upon agreed milestone completion, clients receive full ownership of custom source code and design assets created for their project. We follow secure development guidelines, least-privilege access, and clear privacy documentation aligned with global regulations.'
      },
      {
        id: 'faq-3',
        question: 'Can Diziweb.pro modernize our existing website or software platform?',
        answer: 'Yes. We perform architecture and Core Web Vitals audits, upgrade legacy frontends and APIs, migrate workloads safely to modern cloud setups, and improve conversion rates while preserving your SEO equity.'
      },
      {
        id: 'faq-4',
        question: 'How do we start a project with Diziweb.pro?',
        answer: 'Reach out through our Contact page, use the Cost Estimator, or write to diziweb.ai@gmail.com with a brief outline of your goals. We will respond with a tailored discovery agenda, timeline estimate, and recommended architecture approach.'
      }
    ],
    leads: [
      {
        id: 'LD-1001',
        name: 'Aarav Mehta',
        email: 'aarav@novatech.in',
        company: 'NovaTech Systems',
        service: 'SaaS Platform Development',
        budget: '₹1.5L – ₹3L',
        source: 'Contact Form',
        status: 'New',
        message: 'Looking for a multi-tenant SaaS billing and customer dashboard built with Next.js and PostgreSQL.',
        notes: 'High priority B2B lead — schedule discovery call.',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString()
      },
      {
        id: 'LD-1002',
        name: 'Priya Sharma',
        email: 'priya@urbanretail.co',
        company: 'Urban Retail',
        service: 'CRM & ERP Systems',
        budget: '₹80K – ₹1.5L',
        source: 'Cost Estimator',
        status: 'Contacted',
        message: 'We need a custom GST billing, inventory tracking, and lead pipeline CRM for 3 store branches.',
        notes: 'Sent initial scope PDF via email.',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString()
      },
      {
        id: 'LD-1003',
        name: 'Rohan Verma',
        email: 'rohan@medbridge.ai',
        company: 'MedBridge Health',
        service: 'Web & Mobile Development',
        budget: '₹50K – ₹80K',
        source: 'Contact Form',
        status: 'Won',
        message: 'Need a fast SEO-optimized marketing website with appointment inquiry flow and mobile-first UI.',
        notes: 'Kickoff completed, Milestone 1 in progress.',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString()
      }
    ],
    aiSupport: {
      enabled: true,
      botName: 'DiziAI Support',
      greeting: 'Hi! 👋 I’m DiziAI — Diziweb.pro’s instant support assistant. Ask me about websites, admin panels, branding, SEO/AEO/GEO/SXO, Search Console, GMB, Meta Ads (FB & Insta), pricing, or timelines!',
      fallbackReply: 'Thanks for asking! For exact details tailored to your business, drop your email/WhatsApp number here or tap below to chat directly with Sunil Prajapati on WhatsApp (+91 94669 03690).',
      rules: [
        {
          id: 'ai-1',
          keywords: 'website, web design, web development, site, landing page',
          reply: 'Our **Website Design & Development** package (typical delivery: **7–14 days**) includes custom responsive design, modern animations, domain/SSL setup, legal pages, WhatsApp chat, and technical SEO basics. Use the **Cost Estimator** on this site or visit `service-website-development.html`!'
        },
        {
          id: 'ai-2',
          keywords: 'admin, crm, dashboard, panel, leads, inbox',
          reply: 'Our **Custom Admin Panel & CRM** (**10–21 days**) lets you track contact leads, update services/portfolio/FAQs, manage site settings, export CSV/JSON backups, and sync with Neon PostgreSQL. Check `service-admin-panel-development.html`!'
        },
        {
          id: 'ai-3',
          keywords: 'logo, brand, branding, identity, mockup, favicon',
          reply: 'Our **Branding & Logo Design** package (**5–10 days**) delivers crisp vector logos, transparent favicons, color & typography systems, social media kits, and realistic branded laptop mockups. See `service-branding-identity.html`!'
        },
        {
          id: 'ai-4',
          keywords: 'seo, aeo, geo, sxo, rank, ranking, google, llms',
          reply: 'Our **SEO, AEO, GEO & SXO Setup** (**7–14 days**) covers Google technical SEO, FAQ/Service JSON-LD schema for Featured Snippets, `llms.txt` + AI crawler setup for ChatGPT/Perplexity/Gemini, and Core Web Vitals UX optimization!'
        },
        {
          id: 'ai-5',
          keywords: 'search console, gsc, sitemap, indexing, verify',
          reply: '**Google Search Console & Analytics Setup** (**1–3 days**) covers DNS/TXT ownership verification, XML sitemap submission, priority URL indexing, schema validation, and Bing Webmaster connection.'
        },
        {
          id: 'ai-6',
          keywords: 'gmb, google business, maps, local, review',
          reply: '**Google Business Profile (GMB) Setup** (**3–7 days**) optimizes your local Maps visibility, categories, services, branded visuals, posts, and 5-star review growth strategy.'
        },
        {
          id: 'ai-7',
          keywords: 'price, pricing, cost, budget, charge, quote, rate',
          reply: 'Pricing depends on scope & features — custom websites start around **₹25K+**, apps/SaaS/CRM from **₹55K+**, and setup services like Search Console/GMB are tailored quickly. Tap the **🧮 Cost Estimator** button on the bottom-left for an instant estimate!'
        },
        {
          id: 'ai-8',
          keywords: 'contact, phone, call, whatsapp, email, talk, sunil, founder',
          reply: 'You can reach **Sunil Prajapati** & the **Diziweb.pro** team directly via:\n• **WhatsApp / Call:** +91 94669 03690\n• **Email:** diziweb.ai@gmail.com\nOr simply type your phone/email here and we’ll save your callback request!'
        },
        {
          id: 'ai-9',
          keywords: 'time, timeline, delivery, days, how long',
          reply: 'Typical timelines:\n• **GSC / Analytics:** 1–3 days\n• **GMB Optimization:** 3–7 days\n• **Branding:** 5–10 days\n• **Website / SEO Setup:** 7–14 days\n• **Admin Panel / SaaS / CRM:** 10–21+ days'
        }
      ],
      chats: []
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = clone(DEFAULT_STATE);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      return {
        settings: Object.assign({}, DEFAULT_STATE.settings, parsed.settings || {}),
        services: Array.isArray(parsed.services) ? parsed.services : clone(DEFAULT_STATE.services),
        portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : clone(DEFAULT_STATE.portfolio),
        faqs: Array.isArray(parsed.faqs) ? parsed.faqs : clone(DEFAULT_STATE.faqs),
        leads: Array.isArray(parsed.leads) ? parsed.leads : clone(DEFAULT_STATE.leads),
        aiSupport: Object.assign({}, clone(DEFAULT_STATE.aiSupport), parsed.aiSupport || {})
      };
    } catch (e) {
      return clone(DEFAULT_STATE);
    }
  }

  const AUTH_KEY = 'diziweb_admin_session';

  function getAuthHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    try {
      const token = localStorage.getItem(AUTH_KEY) || '';
      if (token) headers.Authorization = 'Bearer ' + token;
    } catch {}
    return headers;
  }

  function isRemoteApiAvailable() {
    return typeof fetch === 'function' && !String(location.port || '').match(/^(8080|5500|3000)$/);
  }

  function saveState(state, opts) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent('diziweb:state-updated', { detail: state }));
      // Persist to Neon PostgreSQL API when deployed on Vercel/Node
      if (isRemoteApiAvailable() && (!opts || opts.sync !== false)) {
        const token = (() => { try { return localStorage.getItem(AUTH_KEY) || ''; } catch { return ''; } })();
        if (token) {
          fetch('/api/cms', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({
              settings: state.settings,
              services: state.services,
              portfolio: state.portfolio,
              faqs: state.faqs,
              aiSupport: state.aiSupport
            })
          })
            .then((r) => {
              if (!r.ok) throw new Error('HTTP ' + r.status);
              return r.json();
            })
            .then(() => {
              window.dispatchEvent(new CustomEvent('diziweb:cloud-sync', { detail: { ok: true } }));
            })
            .catch((err) => {
              console.warn('Neon CMS sync warning:', err && err.message);
              window.dispatchEvent(new CustomEvent('diziweb:cloud-sync', { detail: { ok: false, error: err && err.message } }));
            });
        }
      }
      return true;
    } catch (e) {
      console.error('Failed to save CMS state:', e);
      return false;
    }
  }

  async function syncFromServer() {
    if (!isRemoteApiAvailable()) return null;
    try {
      const resp = await fetch('/api/cms', {
        method: 'GET',
        headers: getAuthHeaders()
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      const current = loadState();
      const merged = {
        settings: Object.assign({}, current.settings, data.settings || {}),
        services: Array.isArray(data.services) && data.services.length ? data.services : current.services,
        portfolio: Array.isArray(data.portfolio) && data.portfolio.length ? data.portfolio : current.portfolio,
        faqs: Array.isArray(data.faqs) && data.faqs.length ? data.faqs : current.faqs,
        leads: Array.isArray(data.leads) ? data.leads : current.leads,
        aiSupport: data.aiSupport && typeof data.aiSupport === 'object'
          ? Object.assign({}, current.aiSupport, data.aiSupport, {
              chats: data.authenticated && Array.isArray(data.aiSupport.chats)
                ? data.aiSupport.chats
                : (current.aiSupport ? current.aiSupport.chats : [])
            })
          : current.aiSupport
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent('diziweb:state-updated', { detail: merged }));
      return merged;
    } catch (e) {
      return null;
    }
  }

  function addLead(lead) {
    const state = loadState();
    const num = 1001 + state.leads.length + Math.floor(Math.random() * 90);
    const record = {
      id: 'LD-' + num,
      name: (lead.name || 'Website Visitor').trim(),
      email: (lead.email || '').trim(),
      company: (lead.company || '').trim(),
      service: (lead.service || 'General Inquiry').trim(),
      budget: (lead.budget || 'Not specified').trim(),
      source: lead.source || 'Contact Form',
      status: lead.status || 'New',
      message: (lead.message || '').trim(),
      notes: (lead.notes || '').trim(),
      createdAt: new Date().toISOString()
    };
    state.leads.unshift(record);
    saveState(state, { sync: false });
    // Always persist lead directly to Neon Postgres serverless API
    if (isRemoteApiAvailable()) {
      fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record)
      }).catch(() => {});
    }
    return record;
  }

  function resetState() {
    const fresh = clone(DEFAULT_STATE);
    saveState(fresh);
    return fresh;
  }

  // Hydrate public site data from Neon PostgreSQL on page load
  if (typeof window !== 'undefined' && isRemoteApiAvailable()) {
    setTimeout(() => { syncFromServer(); }, 0);
  }

  global.DiziwebStore = {
    STORAGE_KEY,
    DEFAULT_STATE,
    loadState,
    saveState,
    syncFromServer,
    addLead,
    resetState,
    getAuthHeaders
  };
})(window);
