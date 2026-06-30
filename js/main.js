/* ============================================================
   SSMNT — Home interactions
   Calm, restrained motion. Everything degrades gracefully and
   honours prefers-reduced-motion.
   ============================================================ */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Header: hide on scroll-down, shrink past hero ---------- */
  const header = $('#siteheader');
  let lastY = window.scrollY, ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('shrink', y > 80);
    if (y > lastY && y > 320 && !document.body.classList.contains('menu-open')) {
      header.classList.add('hide');
    } else {
      header.classList.remove('hide');
    }
    lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });

  /* ---------- Mobile dropdown ---------- */
  const menuBtn = $('#menuBtn'), scrim = $('#scrim');
  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  scrim.addEventListener('click', () => setMenu(false));
  $$('[data-close]').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Smooth anchor scrolling ---------- */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      const top = id === '#top' ? 0 : t.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Hero: parallax, cursor spotlight, wordmark drift ---------- */
  const heroImg = $('#heroMedia img');
  const wordmark = $('#wordmark');
  const spot = $('#heroSpot');
  const hero = $('#hero');

  if (!reduce) {
    let raf = 0;
    const tilts = $$('[data-tilt]');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;   // 0..1
      const py = (e.clientY - r.top) / r.height;
      spot.style.setProperty('--mx', (px * 100) + '%');
      spot.style.setProperty('--my', (py * 100) + '%');
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const dx = (px - 0.5), dy = (py - 0.5);
        if (wordmark) wordmark.style.transform = `translate(${dx * -26}px, ${dy * -12}px)`;
        tilts.forEach((t, i) => {
          const f = i ? 1.4 : 1;
          t.style.transform = `translate(${dx * 14 * f}px, ${dy * 10 * f}px) rotateX(${dy * -4}deg) rotateY(${dx * 6}deg)`;
        });
        raf = 0;
      });
    });

    // scroll parallax on hero image + wordmark
    const heroParallax = () => {
      const y = window.scrollY;
      if (y < window.innerHeight) {
        heroImg.style.transform = `translateY(${y * 0.18}px) scale(1.02)`;
        if (wordmark) wordmark.style.opacity = String(Math.max(0, 1 - y / 520));
      }
    };
    window.addEventListener('scroll', heroParallax, { passive: true });
  }

  /* ---------- Scroll reveal ---------- */
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in'));
  }

  /* ---------- Count-up stats ---------- */
  const nums = $$('[data-count]');
  const runCount = (el) => {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || '';
    const dur = 1500;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(target * eased);
      el.innerHTML = val.toLocaleString('en-IN') + '<i>' + suffix + '</i>';
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window && !reduce) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { runCount(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.6 });
    nums.forEach(n => co.observe(n));
  } else {
    nums.forEach(n => n.innerHTML = (+n.dataset.count).toLocaleString('en-IN') + '<i>' + (n.dataset.suffix || '') + '</i>');
  }

  /* ---------- Services: two-column accordion with image reveal ---------- */
  const srvList = $('#servicesList');
  if (srvList) {
    const items = $$('.srv', srvList);
    const setSrvH = (it, open) => {
      const d = $('.srv-detail', it);
      d.style.height = open ? d.firstElementChild.offsetHeight + 'px' : '0px';
    };
    items.forEach(it => {
      $('.srv-row', it).addEventListener('click', () => {
        const open = it.classList.contains('open');
        items.forEach(o => { if (o !== it) { o.classList.remove('open'); setSrvH(o, false); } });
        it.classList.toggle('open', !open);
        setSrvH(it, !open);
      });
    });
    window.addEventListener('resize', () => {
      const o = $('.srv.open', srvList);
      if (o) setSrvH(o, true);
    });
  }

  /* ---------- Sectors: accordion + synced image preview ---------- */
  const list = $('#sectorList');
  const imgs = $$('#sectorFrame img');
  const capNum = $('#capNum'), capName = $('#capName');
  const sectors = $$('.sector', list);

  const setDetailHeight = (sector, open) => {
    const d = $('.sector-detail', sector);
    d.style.height = open ? d.firstElementChild.offsetHeight + 'px' : '0px';
  };
  const showImage = (i) => {
    imgs.forEach(im => im.classList.toggle('show', +im.dataset.img === i));
  };
  const activate = (sector, openToggle = true) => {
    const idx = +sector.dataset.sector;
    const already = sector.classList.contains('active');
    if (openToggle && already) {            // collapse on second click
      sector.classList.remove('active');
      setDetailHeight(sector, false);
      return;
    }
    sectors.forEach(s => { if (s !== sector) { s.classList.remove('active'); setDetailHeight(s, false); } });
    sector.classList.add('active');
    setDetailHeight(sector, true);
    showImage(idx);
    capNum.textContent = String(idx + 1).padStart(2, '0');
    capName.textContent = $('.sn', sector).textContent;
  };

  sectors.forEach(sector => {
    // preview tracks the selected industry only — hovering never overrides it
    $('.sector-row', sector).addEventListener('click', () => activate(sector));
  });
  // open first sector by default
  if (sectors[0]) setDetailHeight(sectors[0], true);
  window.addEventListener('resize', () => {
    const open = $('.sector.active');
    if (open) setDetailHeight(open, true);
  });

  /* ---------- Active nav indicator + scroll-spy ---------- */
  const navLinks = $$('#pillnav a[data-nav]');
  const ind = $('#navInd');
  const moveInd = (el) => {
    if (!el || window.innerWidth <= 760) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    ind.style.left = el.offsetLeft + 'px';
    ind.style.width = el.offsetWidth + 'px';
  };
  navLinks.forEach(a => a.addEventListener('mouseenter', () => moveInd(a)));
  $('#pillnav').addEventListener('mouseleave', () => moveInd($('#pillnav a.active')));

  const spyTargets = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          const link = navLinks.find(a => a.getAttribute('href') === '#' + en.target.id);
          if (link) {
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            moveInd(link);
          }
        }
      });
    }, { threshold: 0.5 });
    spyTargets.forEach(t => so.observe(t));
  }
  window.addEventListener('load', () => moveInd($('#pillnav a.active')));
  window.addEventListener('resize', () => moveInd($('#pillnav a.active')));
})();
