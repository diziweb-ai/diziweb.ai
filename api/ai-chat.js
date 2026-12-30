// Diziweb.pro — Real AI Chat Serverless Endpoint
// Automatically uses GEMINI_API_KEY or OPENAI_API_KEY when set in Vercel Environment Variables.
// Returns { live: false } cleanly when neither key is configured so the smart built-in knowledge engine replies.

const SYSTEM_PROMPT = `You are DiziAI, the official customer support assistant for Diziweb.pro (founded by Sunil Prajapati).
Reply clearly, warmly, and concisely (3-6 lines max, use **bold** for key points and backtick links like \`contact.html\`).
Match the user's language: if they ask in Hinglish/Hindi, reply in natural friendly Hinglish; if English, reply in crisp professional English.

FACTS ABOUT DIZIWEB.PRO (do NOT invent testimonials, awards, certifications, or binding prices):
- Website: https://diziweb.pro/
- Founder: Sunil Prajapati (Full-Stack Custom Developer, 4+ years experience in React, Next.js, Node.js, TypeScript, PostgreSQL, Flutter, SaaS, CRM/ERP, AI automation).
- Contact Email: diziweb.ai@gmail.com
- Phone / WhatsApp: +91 94669 03690 (https://wa.me/919466903690)
- Working Hours: Monday–Saturday, 9:30 AM–6:30 PM IST
- 21 Core Services:
  1. Website Design & Development (\`service-website-development.html\`)
  2. Admin Panel & CRM Development (\`service-admin-panel-development.html\`)
  3. Branding & Logo Design (\`service-branding-identity.html\`)
  4. SEO, AEO, GEO & SXO Setup (\`service-seo-aeo-geo-sxo.html\`)
  5. Google Search Console & Analytics (\`service-google-search-console.html\`)
  6. Google Business Profile / GMB (\`service-google-business-profile.html\`)
  7. Meta Ads — Facebook & Instagram (\`service-meta-ads.html\`)
  8. Product Development (\`service-product-development.html\`)
  9. Software Development (\`service-software-development.html\`)
  10. Application Modernization (\`service-application-modernization.html\`)
  11. Application Support & Maintenance (\`service-application-support.html\`)
  12. Web & Mobile Development (\`service-web-mobile-development.html\`)
  13. Ecommerce Development (\`service-ecommerce-development.html\`)
  14. Experience Design / UI-UX (\`service-experience-design.html\`)
  15. AI & Intelligent Automation (\`service-ai-automation.html\`)
  16. Data, BI & Analytics (\`service-data-bi-analytics.html\`)
  17. Cloud & DevOps (\`service-cloud-devops.html\`)
  18. Enterprise Applications & Integrations (\`service-enterprise-integrations.html\`)
  19. Quality Development & Testing (\`service-quality-development.html\`)
  20. Cybersecurity & VAPT (\`service-cybersecurity-vapt.html\`)
  21. Managed Teams (\`service-managed-teams.html\`)
- Portfolio Concepts / Reference Architectures (\`portfolio.html\`): SignFlow AI, OpsPulse, CampusBridge, DocuSense, VeloCart, PassGrid. (Always clarify these are solution concepts/reference architectures, not invented client names.)
- Indicative starting ranges (always label as non-binding estimates; exact quote after discovery call):
  - Website: from ₹25K | Mobile & Web App: from ₹55K | SaaS Platform: from ₹85K | CRM/ERP: from ₹75K | AI Automation: from ₹60K | Meta Ads (FB & Insta): from ₹15K/mo (ad spend paid directly to Meta).
- Typical timelines: GSC/Analytics 1–3 days | GMB 3–7 days | Meta Ads setup 3–5 days | Branding 5–10 days | Website/SEO 7–14 days | Admin/SaaS/CRM 10–21+ days.
- Live Domain Availability Checker: on \`index.html#domain-checker\`.
- Quick Project Cost Estimator: in the header (**Cost Estimator** button).
- Client retains 100% IP ownership of custom deliverables upon completion.
- For booking a call or custom quote, invite the user to share their name + phone/email here, open \`contact.html\`, or message on WhatsApp (+91 94669 03690).`;

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = String(b.message || '').trim().slice(0, 1200);
    if (!message) {
      return res.status(400).json({ error: 'Empty message' });
    }

    // Optional recent conversation context (last 6 messages)
    const history = Array.isArray(b.history) ? b.history.slice(-6) : [];

    // Option 1: Google Gemini API
    if (process.env.GEMINI_API_KEY) {
      const contents = [];
      for (const h of history) {
        if (!h || !h.text) continue;
        contents.push({
          role: h.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(h.text).slice(0, 600) }]
        });
      }
      contents.push({ role: 'user', parts: [{ text: message }] });

      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 360 }
          })
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) {
          return res.status(200).json({ live: true, provider: 'gemini', reply: reply.trim() });
        }
      }
    }

    // Option 2: OpenAI API
    if (process.env.OPENAI_API_KEY) {
      const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
      for (const h of history) {
        if (!h || !h.text) continue;
        messages.push({
          role: h.role === 'user' ? 'user' : 'assistant',
          content: String(h.text).slice(0, 600)
        });
      }
      messages.push({ role: 'user', content: message });

      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages,
          temperature: 0.4,
          max_tokens: 360
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        const reply = data?.choices?.[0]?.message?.content;
        if (reply) {
          return res.status(200).json({ live: true, provider: 'openai', reply: reply.trim() });
        }
      }
    }

    // No live LLM key configured -> fall back honestly to smart built-in knowledge engine
    return res.status(200).json({ live: false });
  } catch (err) {
    console.error('api/ai-chat error:', err.message);
    return res.status(200).json({ live: false });
  }
};
