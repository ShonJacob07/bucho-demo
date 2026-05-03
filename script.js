/* ============================================
   BUCHO — Script.js
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ---- NAV SCROLL ---- */
  const nav = document.getElementById('nav');
  const handleNavScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  };
  window.addEventListener('scroll', handleNavScroll, { passive: true });
  handleNavScroll();

  /* ---- HAMBURGER ---- */
  const hamburger   = document.getElementById('hamburger');
  const navLinks    = document.getElementById('navLinks');
  const navBackdrop = document.getElementById('navBackdrop');

  function openNav() {
    navLinks.classList.add('open');
    hamburger.classList.add('open');
    navBackdrop.classList.add('visible');
    document.body.style.overflow = 'hidden';
    hamburger.setAttribute('aria-expanded', 'true');
  }

  function closeNav() {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
    navBackdrop.classList.remove('visible');
    document.body.style.overflow = '';
    hamburger.setAttribute('aria-expanded', 'false');
  }

  hamburger.addEventListener('click', (e) => {
    e.stopPropagation();
    if (navLinks.classList.contains('open')) { closeNav(); } else { openNav(); }
  });

  navBackdrop.addEventListener('click', closeNav);
  navLinks.querySelectorAll('a').forEach(link => { link.addEventListener('click', closeNav); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) { closeNav(); }
  });

  /* ---- SCROLL REVEAL ---- */
  const revealEls = document.querySelectorAll(
    '.about__visual, .about__text, .menu-card, .gallery__item, .review-card, .location-card, .menu-section__header, .gallery__header, .reviews__header, .contact__header'
  );

  revealEls.forEach((el) => {
    el.classList.add('reveal');
    const siblings = Array.from(el.parentElement.children).filter(c => c.classList.contains('reveal'));
    const idx = siblings.indexOf(el);
    if (idx === 1) el.classList.add('reveal-delay-1');
    if (idx === 2) el.classList.add('reveal-delay-2');
    if (idx === 3) el.classList.add('reveal-delay-3');
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('visible'); revealObserver.unobserve(entry.target); }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  revealEls.forEach(el => revealObserver.observe(el));

  /* ---- REVIEWS CAROUSEL (mobile + tablet only) ---- */
  const AUTOPLAY_INTERVAL = 3500; // ms between auto-advances
  const RESUME_DELAY      = 6000; // ms after user interaction before resuming

  function initCarousel() {
    const track        = document.getElementById('reviewsTrack');
    const dotsContainer = document.getElementById('reviewsDots');
    if (!track || !dotsContainer) return;

    const cards = Array.from(track.querySelectorAll('.review-card'));
    if (!cards.length) return;

    /* Build dots */
    dotsContainer.innerHTML = '';
    cards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'dot-btn' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Review ${i + 1}`);
      dot.addEventListener('click', () => {
        goTo(i);
        pauseAutoplay();
        scheduleResume();
      });
      dotsContainer.appendChild(dot);
    });
    const dots = Array.from(dotsContainer.querySelectorAll('.dot-btn'));

    /* Helpers */
    function getCardWidth() {
      return cards[0].offsetWidth + parseInt(getComputedStyle(track).gap || '12');
    }

    function getCurrentIndex() {
      return Math.round(track.scrollLeft / getCardWidth());
    }

    function updateDots() {
      const idx = getCurrentIndex();
      dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    }

    function goTo(idx) {
      const clamped = Math.max(0, Math.min(idx, cards.length - 1));
      track.scrollTo({ left: clamped * getCardWidth(), behavior: 'smooth' });
    }

    function next() {
      const idx = getCurrentIndex();
      goTo(idx >= cards.length - 1 ? 0 : idx + 1);
    }

    track.addEventListener('scroll', updateDots, { passive: true });

    /* Auto-play — only active on non-desktop viewports */
    let autoTimer = null;
    let resumeTimer = null;

    function isCarouselBreakpoint() {
      return window.matchMedia('(max-width: 1024px)').matches;
    }

    function startAutoplay() {
      if (!isCarouselBreakpoint()) return;
      stopAutoplay();
      autoTimer = setInterval(next, AUTOPLAY_INTERVAL);
    }

    function stopAutoplay() {
      if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    }

    function pauseAutoplay() {
      stopAutoplay();
    }

    function scheduleResume() {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(startAutoplay, RESUME_DELAY);
    }

    /* Pause on user touch/drag, resume after delay */
    let isTouching = false;
    track.addEventListener('touchstart', () => {
      isTouching = true;
      pauseAutoplay();
    }, { passive: true });
    track.addEventListener('touchend', () => {
      isTouching = false;
      scheduleResume();
    }, { passive: true });

    /* Mouse drag */
    let isDragging = false, startX = 0, scrollStart = 0;
    track.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.pageX - track.offsetLeft;
      scrollStart = track.scrollLeft;
      track.style.cursor = 'grabbing';
      pauseAutoplay();
    });
    window.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        track.style.cursor = 'grab';
        scheduleResume();
      }
    });
    track.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      e.preventDefault();
      track.scrollLeft = scrollStart - (e.pageX - track.offsetLeft - startX) * 1.2;
    });

    /* Pause autoplay when section is not in viewport */
    const section = document.getElementById('reviews');
    if (section) {
      const visObs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) { startAutoplay(); }
          else { pauseAutoplay(); }
        });
      }, { threshold: 0.2 });
      visObs.observe(section);
    } else {
      startAutoplay();
    }

    /* Re-evaluate if window is resized across breakpoint */
    window.addEventListener('resize', () => {
      if (!isCarouselBreakpoint()) { stopAutoplay(); }
      else if (!autoTimer) { startAutoplay(); }
    }, { passive: true });
  }

  /* Only initialise carousel when it becomes visible */
  const carouselWrap = document.querySelector('.reviews__carousel-wrap');
  const carouselObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        initCarousel();
        carouselObserver.disconnect();
      }
    });
  });
  if (carouselWrap) carouselObserver.observe(carouselWrap);

  /* ---- SMOOTH ANCHOR SCROLL ---- */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (id === '#') return;
      const target = document.querySelector(id);
      if (target) { e.preventDefault(); window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' }); }
    });
  });

  /* ---- WHATSAPP FLOAT ---- */
  const waFloat = document.getElementById('waFloat');
  const heroSection = document.getElementById('hero');
  if (waFloat && heroSection) {
    const showWa = () => { waFloat.classList.toggle('wa-visible', heroSection.getBoundingClientRect().bottom < 0); };
    window.addEventListener('scroll', showWa, { passive: true });
    showWa();
  }

  /* ---- TICKER PAUSE ON HOVER ---- */
  const smokeBar = document.querySelector('.smoke-bar');
  if (smokeBar) {
    smokeBar.addEventListener('mouseenter', () => { smokeBar.style.animationPlayState = 'paused'; });
    smokeBar.addEventListener('mouseleave', () => { smokeBar.style.animationPlayState = 'running'; });
  }

  /* ---- GALLERY CLICK RIPPLE ---- */
  document.querySelectorAll('.gallery__item').forEach(item => {
    item.style.cursor = 'pointer';
    item.addEventListener('click', () => { item.style.transform = 'scale(0.97)'; setTimeout(() => { item.style.transform = ''; }, 200); });
  });

  /* ---- SCROLL CUE FADE ---- */
  const scrollHint = document.querySelector('.hero__scroll-cue');
  if (scrollHint) {
    window.addEventListener('scroll', () => {
      scrollHint.style.opacity = Math.max(0, 1 - window.scrollY / 200);
    }, { passive: true });
  }

});