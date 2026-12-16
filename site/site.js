const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// reveal on scroll
if (!reduce) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), {threshold: .01});
  document.querySelectorAll('.rv').forEach(el => io.observe(el));
} else {
  document.querySelectorAll('.rv').forEach(el => el.classList.add('in'));
}

// mobile: hamburger toggles the collapsed sidebar nav (app-bar pattern <=1020px)
const aside = document.querySelector('aside');
const navToggle = document.querySelector('.nav-toggle');
if (aside && navToggle) {
  const closeMenu = () => {
    aside.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  };
  navToggle.addEventListener('click', () => {
    const open = aside.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && aside.classList.contains('open')) {
      closeMenu(); navToggle.focus();
    }
  });
  aside.querySelectorAll('nav a').forEach(link => link.addEventListener('click', closeMenu));
}

// adaptive calculator (present on Home and AI Enablement)
let applyCalcPersona = () => {};
const rRep = document.getElementById('rRep');
if (rRep) {
  const CALC = {
    mm: { rep: {min:20, max:300, step:5,  val:60},  proc: {min:20, max:500, step:10, val:100}, rate: {min:30, max:150, step:5, val:55} },
    sb: { rep: {min:5,  max:80,  step:5,  val:20},  proc: {min:5,  max:150, step:5,  val:30},  rate: {min:25, max:100, step:5, val:40} }
  };
  const rProc = document.getElementById('rProc'), rRate = document.getElementById('rRate');
  const oRep = document.getElementById('oRep'), oProc = document.getElementById('oProc'), oRate = document.getElementById('oRate');
  const hrs = document.getElementById('hrs'), dollars = document.getElementById('dollars');
  const missionHours = document.getElementById('missionHours');
  const fill = s => s.style.setProperty('--fill', ((s.value - s.min) / (s.max - s.min) * 100) + '%');
  function recalc() {
    oRep.textContent = rRep.value;
    oProc.textContent = rProc.value;
    oRate.textContent = '$' + rRate.value;
    [rRep, rProc, rRate].forEach(fill);
    const savedHours = Math.round((+rRep.value + +rProc.value) * 0.5 * 12);
    hrs.textContent = savedHours.toLocaleString('en-CA');
    if (missionHours) missionHours.textContent = hrs.textContent;
    dollars.textContent = (savedHours * +rRate.value).toLocaleString('en-CA');
  }
  applyCalcPersona = persona => {
    // Nonprofit uses the existing illustrative controls; no sector benchmark is implied.
    const p = CALC[persona === 'sb' ? 'sb' : 'mm'];
    [['rep', rRep], ['proc', rProc], ['rate', rRate]].forEach(([k, s]) => {
      s.min = p[k].min; s.max = p[k].max; s.step = p[k].step; s.value = p[k].val;
    });
    recalc();
  };
  [rRep, rProc, rRate].forEach(s => s.addEventListener('input', recalc));
  recalc();
}

// persona: the choice persists across pages (applied to <body> before paint by
// the inline head script); the toggle itself now lives only on the home hero.
function setAccordionState(item, expanded) {
  const head = item.querySelector('.acc-head'), body = item.querySelector('.acc-body');
  item.classList.toggle('open', expanded);
  head.setAttribute('aria-expanded', String(expanded));
  body.setAttribute('aria-hidden', String(!expanded));
  body.inert = !expanded;
  body.style.maxHeight = expanded ? body.scrollHeight + 'px' : '0';
}
let persona = document.body.classList.contains('np') ? 'np' : document.body.classList.contains('sb') ? 'sb' : 'mm';
const personaButtons = ['mm', 'sb', 'np'].map(value => ({value, el: document.getElementById('seg' + value.toUpperCase())})).filter(button => button.el);
function setPersona(value, persist = true) {
  persona = ['mm', 'sb', 'np'].includes(value) ? value : 'mm';
  document.body.classList.toggle('sb', persona === 'sb');
  document.body.classList.toggle('np', persona === 'np');
  personaButtons.forEach(button => {
    const selected = button.value === persona;
    button.el.classList.toggle('on', selected);
    button.el.setAttribute('aria-pressed', String(selected));
  });
  applyCalcPersona(persona);
  if (persist) { try { localStorage.setItem('iePersona', persona); } catch (e) {} }
  document.querySelectorAll('.acc-item.open').forEach(item => setAccordionState(item, false));
  if (persist && !reduce) {
    document.body.classList.remove('switched');
    void document.body.offsetWidth;
    document.body.classList.add('switched');
  }
}
setPersona(persona, false);
personaButtons.forEach((button, index) => {
  button.el.addEventListener('click', () => setPersona(button.value));
  button.el.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % personaButtons.length;
    if (event.key === 'ArrowLeft') next = (index + personaButtons.length - 1) % personaButtons.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = personaButtons.length - 1;
    if (next !== undefined) { event.preventDefault(); personaButtons[next].el.focus(); setPersona(personaButtons[next].value); }
  });
});

// challenges accordion: one open at a time
document.querySelectorAll('.acc-head').forEach((head, index) => {
  const item = head.parentElement, body = item.querySelector('.acc-body');
  if (!body.id) body.id = 'challenge-answer-' + (index + 1);
  head.setAttribute('aria-controls', body.id);
  setAccordionState(item, item.classList.contains('open'));
  head.addEventListener('click', () => {
    const wasOpen = item.classList.contains('open');
    document.querySelectorAll('.acc-item.open').forEach(other => setAccordionState(other, false));
    if (!wasOpen) setAccordionState(item, true);
  });
});
window.addEventListener('resize', () => {
  document.querySelectorAll('.acc-item.open .acc-body').forEach(body => {
    body.style.maxHeight = body.scrollHeight + 'px';
  });
});

// node-line draw (timeline and bridge rows)
document.querySelectorAll('.how-grid').forEach(grid => {
  if (reduce) { grid.classList.add('drawn'); return; }
  const tio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { grid.classList.add('drawn'); tio.unobserve(grid); }
  }), {threshold: .4});
  tio.observe(grid);
});

// contact form: live character counter, validation, and mailto compose
// (static site, no backend — matches the site's existing mailto pattern)
const cForm = document.getElementById('contactForm');
if (cForm) {
  const LIMIT = 1000;
  // Web3Forms access key: paste the key from web3forms.com here to deliver
  // submissions to shelly@intiedge.com. While empty, the form falls back to a
  // mailto compose so it always does something.
  const WEB3FORMS_KEY = '4b8a4c54-7e47-4748-9dc6-1df0be0a692a';
  const name = document.getElementById('cfName');
  const email = document.getElementById('cfEmail');
  const body = document.getElementById('cfBody');
  const count = document.getElementById('cfCount');
  const status = document.getElementById('cfStatus');
  const emailOK = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const updateCount = () => {
    const n = body.value.length;
    count.textContent = n + ' / ' + LIMIT;
    count.classList.toggle('over', n >= LIMIT);
  };
  body.addEventListener('input', updateCount);
  updateCount();

  // clear a field's error state as soon as the user fixes it
  [name, email, body].forEach(el => el.addEventListener('input', () => {
    el.closest('.field').classList.remove('invalid');
    el.removeAttribute('aria-invalid');
  }));

  cForm.addEventListener('submit', async e => {
    e.preventDefault();
    status.classList.remove('show', 'err');
    const checks = [
      [name, name.value.trim().length > 0],
      [email, emailOK(email.value.trim())],
      [body, body.value.trim().length > 0 && body.value.length <= LIMIT]
    ];
    let firstBad = null;
    checks.forEach(([el, ok]) => {
      el.closest('.field').classList.toggle('invalid', !ok);
      el.setAttribute('aria-invalid', String(!ok));
      if (!ok && !firstBad) firstBad = el;
    });
    if (firstBad) { firstBad.focus(); return; }

    // Web3Forms: post straight to Shelly's inbox without leaving the page.
    if (WEB3FORMS_KEY) {
      const btn = cForm.querySelector('button[type="submit"]');
      const label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending...';
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            subject: 'Website enquiry from ' + name.value.trim(),
            from_name: name.value.trim(),
            name: name.value.trim(),
            email: email.value.trim(),
            message: body.value.trim()
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          cForm.reset(); updateCount();
          status.textContent = 'Thanks, your message is on its way. Shelly will be in touch soon.';
          status.classList.add('show');
        } else {
          status.textContent = 'Something went wrong. Please email shelly@intiedge.com directly.';
          status.classList.add('show', 'err');
        }
      } catch (err) {
        status.textContent = 'Network error. Please email shelly@intiedge.com directly.';
        status.classList.add('show', 'err');
      } finally {
        btn.disabled = false; btn.textContent = label;
      }
      return;
    }

    // fallback (until the access key is set): open the visitor's email app
    const subject = 'Website enquiry from ' + name.value.trim();
    const message = body.value.trim() + '\n\nFrom: ' + name.value.trim() + '\nEmail: ' + email.value.trim();
    window.location.href = 'mailto:shelly@intiedge.com?subject=' +
      encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
    status.textContent = 'Opening your email app...';
    status.classList.add('show');
  });
}

// services page: floating table-of-contents scroll-spy (highlights the active practice)
const toc = document.querySelector('.toc');
if (toc) {
  const heads = [...toc.querySelectorAll('.toc-head')];
  const groups = [...toc.querySelectorAll('.toc-group')];
  const tspy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) {
      const id = '#' + e.target.id;
      heads.forEach(h => h.classList.toggle('on', h.getAttribute('href') === id));
      groups.forEach(g => g.classList.toggle('on', g.querySelector('.toc-head').getAttribute('href') === id));
    }
  }), {rootMargin: '-30% 0px -60% 0px'});
  heads.forEach(h => { const t = document.querySelector(h.getAttribute('href')); if (t) tspy.observe(t); });
}
