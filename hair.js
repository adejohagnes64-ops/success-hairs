// Simple mobile nav toggle + scrollspy highlighting + contact/newsletter handlers
(function(){
    const navToggle = document.getElementById('navToggle');
    const primaryNav = document.getElementById('primaryNav');
    const navLinks = document.querySelectorAll('.primary-nav .nav-link');

    // Helper to close nav
    function closeNav() {
        if (!primaryNav) return;
        primaryNav.classList.remove('open');
        if (navToggle) {
            navToggle.classList.remove('open');
            navToggle.setAttribute('aria-expanded', 'false');
        }
    }

    // Toggle handler
    navToggle && navToggle.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const expanded = navToggle.getAttribute('aria-expanded') === 'true';
        navToggle.setAttribute('aria-expanded', String(!expanded));
        primaryNav.classList.toggle('open');
        navToggle.classList.toggle('open');
    });

    // Close mobile nav when a link is clicked
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            // only close if nav is currently open (mobile)
            if (primaryNav.classList.contains('open')) {
                closeNav();
            }
        });
    });

    // Close when clicking outside the nav on mobile
    document.addEventListener('click', (e) => {
        // If nav is not open or click inside nav or toggle, do nothing
        if (!primaryNav || !primaryNav.classList.contains('open')) return;
        const target = e.target;
        if (primaryNav.contains(target) || (navToggle && navToggle.contains(target))) return;
        closeNav();
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && primaryNav && primaryNav.classList.contains('open')) {
            closeNav();
        }
    });

    // Ensure nav closes when resizing to larger screens
    function onResize() {
        if (window.innerWidth > 920) {
            // remove mobile open state so desktop nav shows normally
            if (primaryNav && primaryNav.classList.contains('open')) {
                closeNav();
            }
        }
    }
    window.addEventListener('resize', onResize);

    // Scrollspy: highlight active section link
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    const offset = 120; // how far from top to consider "in view"
    function onScroll(){
        const scrollPos = window.scrollY;
        let currentId = sections[0] && sections[0].id;
        for (let sect of sections) {
            const top = sect.offsetTop - offset;
            if (scrollPos >= top) currentId = sect.id;
        }
        navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === ('#' + currentId)));
    }
    window.addEventListener('scroll', onScroll, {passive:true});
    document.addEventListener('DOMContentLoaded', onScroll);

    // Contact form handler (client-side only)
    const contactForm = document.getElementById('contactForm');
    const formNotice = document.getElementById('formNotice');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e){
            e.preventDefault();
            // Basic front-end validation
            const name = contactForm.name.value.trim();
            const email = contactForm.email.value.trim();
            const message = contactForm.message.value.trim();
            if (!name || !email || !message) {
                formNotice.textContent = 'Please complete all fields before sending.';
                return;
            }
            // Simulate send
            formNotice.textContent = 'Thanks — your message has been recorded. We will get back to you shortly.';
            contactForm.reset();
            setTimeout(() => formNotice.textContent = '', 6000);
        });
    }

    // Newsletter handler
    const newsletterForm = document.getElementById('newsletterForm');
    const newsletterNotice = document.getElementById('newsletterNotice');
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e){
            e.preventDefault();
            const emailInput = document.getElementById('newsletterEmail');
            if (!emailInput || !emailInput.value.trim()) {
                newsletterNotice.textContent = 'Enter a valid email address.';
                return;
            }
            newsletterNotice.textContent = 'Thanks — you are subscribed!';
            newsletterForm.reset();
            setTimeout(() => newsletterNotice.textContent = '', 5000);
        });
    }

})()

// Client-side form handlers for hair.html
// - Sends contact & newsletter forms to your Formspree endpoint.
// - Formspree endpoint and fallback email filled from your message:
//     CONTACT_ENDPOINT: https://formspree.io/f/xzznjjnr
//     FALLBACK_EMAIL: chiemeriejoseph@gmail.com
//
// Place this file next to hair.html (you already have <script src="hair.js"></script>).
(() => {
  // Your Formspree endpoint (provided)
  const CONTACT_ENDPOINT = 'https://formspree.io/f/xzznjjnr';
  // Use the same Formspree form for newsletter signups (optional)
  const NEWSLETTER_ENDPOINT = 'https://formspree.io/f/xzznjjnr';

  // Fallback mailto address if Formspree isn't used
  const FALLBACK_EMAIL = 'chiemeriejoseph@gmail.com';

  // DOM references
  const contactForm = document.getElementById('contactForm');
  const formNotice = document.getElementById('formNotice');
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterNotice = document.getElementById('newsletterNotice');

  // Helpers
  function setNotice(el, msg, isError = false) {
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? 'rgba(255,120,120,1)' : 'var(--muted)';
  }

  function encodeMailtoParams(params) {
    return Object.entries(params)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join('&');
  }

  async function postJson(url, data) {
    return fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  }

  // Contact form handler
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const name = (contactForm.name && contactForm.name.value || '').trim();
      const email = (contactForm.email && contactForm.email.value || '').trim();
      const message = (contactForm.message && contactForm.message.value || '').trim();

      if (!name || !email || !message) {
        setNotice(formNotice, 'Please fill all fields.', true);
        return;
      }

      // UI state
      const origBtnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      setNotice(formNotice, 'Sending message...');

      try {
        // Send to Formspree
        const payload = {
          name,
          email,
          message,
          _replyto: email,
          _subject: `Website contact from ${name}`
        };

        const res = await postJson(CONTACT_ENDPOINT, payload);
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          setNotice(formNotice, 'Message sent — we will get back to you shortly.');
          contactForm.reset();
        } else {
          // If Formspree returned an error (validation, spam filter, etc.) fall back to mailto
          console.error('Formspree response error', res.status, json);
          setNotice(formNotice, 'Failed to send via Formspree — opening email client as fallback...', true);

          // Fallback: open mail client
          const subject = `Website contact from ${name}`;
          const body = `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`;
          const mailto = `mailto:${FALLBACK_EMAIL}?${encodeMailtoParams({ subject, body })}`;
          window.location.href = mailto;
          contactForm.reset();
        }
      } catch (err) {
        console.error('Contact submit error', err);
        // Network error — open mail client as fallback
        setNotice(formNotice, 'Network error — opening your email client as a fallback.', true);
        const subject = `Website contact from ${name}`;
        const body = `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`;
        const mailto = `mailto:${FALLBACK_EMAIL}?${encodeMailtoParams({ subject, body })}`;
        window.location.href = mailto;
        contactForm.reset();
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = origBtnText; }
      }
    });
  }

  // Newsletter handler (simple email capture)
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletterEmail');
      const btn = newsletterForm.querySelector('button[type="submit"]');
      const email = (input && input.value || '').trim();
      if (!email) {
        setNotice(newsletterNotice, 'Please enter an email address.', true);
        return;
      }

      const origBtnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Subscribing...'; }
      setNotice(newsletterNotice, 'Subscribing...');

      try {
        // Send newsletter signup to the same Formspree form (adjust if you want a separate form)
        const payload = { email, _subject: 'Newsletter signup' };
        const res = await postJson(NEWSLETTER_ENDPOINT, payload);
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          setNotice(newsletterNotice, 'Subscribed — thanks! Expect occasional updates.');
          newsletterForm.reset();
        } else {
          console.error('Newsletter Formspree error', res.status, json);
          setNotice(newsletterNotice, 'Failed to subscribe. Please try again later.', true);
        }
      } catch (err) {
        console.error('Newsletter submit error', err);
        setNotice(newsletterNotice, 'Network error. Please try again later.', true);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = origBtnText; }
      }
    });
  }

  // Mobile nav toggle handling (keeps existing behavior consistent)
  const navToggle = document.getElementById('navToggle');
  const primaryNav = document.getElementById('primaryNav');
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('open');
      navToggle.classList.toggle('open', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // Close mobile nav when a nav link is clicked
  document.addEventListener('click', (ev) => {
    const target = ev.target;
    if (target.matches('.primary-nav a')) {
      if (primaryNav && primaryNav.classList.contains('open')) {
        primaryNav.classList.remove('open');
        if (navToggle) { navToggle.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
      }
    }
  });
})();;

// Client-side form handlers for hair.html
// - Sends contact & newsletter forms to your Formspree endpoint.
// - Formspree endpoint and fallback email filled from your message:
//     CONTACT_ENDPOINT: https://formspree.io/f/xzznjjnr
//     FALLBACK_EMAIL: chiemeriejoseph@gmail.com
//
// Place this file next to hair.html (you already have <script src="hair.js"></script>).
(() => {
  // Your Formspree endpoint (provided)
  const CONTACT_ENDPOINT = 'https://formspree.io/f/xzznjjnr';
  // Use the same Formspree form for newsletter signups (optional)
  const NEWSLETTER_ENDPOINT = 'https://formspree.io/f/xzznjjnr';

  // Fallback mailto address if Formspree isn't used
  const FALLBACK_EMAIL = 'chiemeriejoseph@gmail.com';

  // DOM references
  const contactForm = document.getElementById('contactForm');
  const formNotice = document.getElementById('formNotice');
  const newsletterForm = document.getElementById('newsletterForm');
  const newsletterNotice = document.getElementById('newsletterNotice');

  // Helpers
  function setNotice(el, msg, isError = false) {
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? 'rgba(255,120,120,1)' : 'var(--muted)';
  }

  function encodeMailtoParams(params) {
    return Object.entries(params)
      .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
      .join('&');
  }

  async function postJson(url, data) {
    return fetch(url, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
  }

  // Contact form handler
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button[type="submit"]');
      const name = (contactForm.name && contactForm.name.value || '').trim();
      const email = (contactForm.email && contactForm.email.value || '').trim();
      const message = (contactForm.message && contactForm.message.value || '').trim();

      if (!name || !email || !message) {
        setNotice(formNotice, 'Please fill all fields.', true);
        return;
      }

      // UI state
      const origBtnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      setNotice(formNotice, 'Sending message...');

      try {
        // Send to Formspree
        const payload = {
          name,
          email,
          message,
          _replyto: email,
          _subject: `Website contact from ${name}`
        };

        const res = await postJson(CONTACT_ENDPOINT, payload);
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          setNotice(formNotice, 'Message sent — we will get back to you shortly.');
          contactForm.reset();
        } else {
          // If Formspree returned an error (validation, spam filter, etc.) fall back to mailto
          console.error('Formspree response error', res.status, json);
          setNotice(formNotice, 'Failed to send via Formspree — opening email client as fallback...', true);

          // Fallback: open mail client
          const subject = `Website contact from ${name}`;
          const body = `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`;
          const mailto = `mailto:${FALLBACK_EMAIL}?${encodeMailtoParams({ subject, body })}`;
          window.location.href = mailto;
          contactForm.reset();
        }
      } catch (err) {
        console.error('Contact submit error', err);
        // Network error — open mail client as fallback
        setNotice(formNotice, 'Network error — opening your email client as a fallback.', true);
        const subject = `Website contact from ${name}`;
        const body = `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`;
        const mailto = `mailto:${FALLBACK_EMAIL}?${encodeMailtoParams({ subject, body })}`;
        window.location.href = mailto;
        contactForm.reset();
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = origBtnText; }
      }
    });
  }

  // Newsletter handler (simple email capture)
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletterEmail');
      const btn = newsletterForm.querySelector('button[type="submit"]');
      const email = (input && input.value || '').trim();
      if (!email) {
        setNotice(newsletterNotice, 'Please enter an email address.', true);
        return;
      }

      const origBtnText = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Subscribing...'; }
      setNotice(newsletterNotice, 'Subscribing...');

      try {
        // Send newsletter signup to the same Formspree form (adjust if you want a separate form)
        const payload = { email, _subject: 'Newsletter signup' };
        const res = await postJson(NEWSLETTER_ENDPOINT, payload);
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          setNotice(newsletterNotice, 'Subscribed — thanks! Expect occasional updates.');
          newsletterForm.reset();
        } else {
          console.error('Newsletter Formspree error', res.status, json);
          setNotice(newsletterNotice, 'Failed to subscribe. Please try again later.', true);
        }
      } catch (err) {
        console.error('Newsletter submit error', err);
        setNotice(newsletterNotice, 'Network error. Please try again later.', true);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = origBtnText; }
      }
    });
  }

  // Mobile nav toggle handling (keeps existing behavior consistent)
  const navToggle = document.getElementById('navToggle');
  const primaryNav = document.getElementById('primaryNav');
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('open');
      navToggle.classList.toggle('open', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // Close mobile nav when a nav link is clicked
  document.addEventListener('click', (ev) => {
    const target = ev.target;
    if (target.matches('.primary-nav a')) {
      if (primaryNav && primaryNav.classList.contains('open')) {
        primaryNav.classList.remove('open');
        if (navToggle) { navToggle.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
      }
    }
  });
})();



