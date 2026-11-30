/* ==========================================================================
   RYAN JARMAN PORTFOLIO — INTERACTIVE ENGINE (Pure Vanilla JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initScrollUI();
  initMobileNav();
  initRevealAnimations();
  initCounters();
  initCarousels();
  initFilters();
  initAccordions();
  initContactForm();
  setCurrentYear();
});

/* 1. Scroll Progress Bar, Sticky Header Shadow, Back-to-Top */
function initScrollUI() {
  const progressBar = document.getElementById('scrollProgress');
  const header = document.getElementById('siteHeader');
  const backToTop = document.getElementById('backToTop');

  const updateScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;

    if (progressBar && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
      progressBar.style.width = `${pct}%`;
    }

    if (header) {
      header.classList.toggle('scrolled', scrollTop > 18);
    }

    if (backToTop) {
      backToTop.classList.toggle('visible', scrollTop > 420);
    }
  };

  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

/* 2. Mobile Navigation Drawer */
function initMobileNav() {
  const toggle = document.getElementById('mobileToggle');
  const menu = document.getElementById('navMenu');
  if (!toggle || !menu) return;

  const closeMenu = () => {
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  document.addEventListener('click', (e) => {
    if (menu.classList.contains('open') && !menu.contains(e.target) && !toggle.contains(e.target)) {
      closeMenu();
    }
  });
}

/* 3. Scroll Reveal Animations */
function initRevealAnimations() {
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('in-view'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

/* 4. Animated KPI Counters */
function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  const animateCounter = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const duration = 1500;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(eased * target);
      el.textContent = `${prefix}${current.toLocaleString()}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = `${prefix}${target.toLocaleString()}${suffix}`;
      }
    };

    requestAnimationFrame(step);
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.35 }
  );

  counters.forEach((el) => observer.observe(el));
}

/* 5. Reusable Interactive Slides / Carousels */
function initCarousels() {
  const carousels = document.querySelectorAll('[data-carousel]');
  carousels.forEach((root) => {
    const track = root.querySelector('[data-track]');
    const slides = track ? Array.from(track.children) : [];
    const prevBtn = root.querySelector('[data-prev]');
    const nextBtn = root.querySelector('[data-next]');
    const dotsWrap = root.querySelector('[data-dots]');
    const counterLabel = root.querySelector('[data-slide-counter]');

    if (!track || slides.length === 0) return;

    let current = 0;
    let autoplayTimer = null;
    const intervalMs = parseInt(root.dataset.interval || '6500', 10);

    // Build dot controls dynamically
    const dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `slider-dot${idx === 0 ? ' active' : ''}`;
        dot.setAttribute('aria-label', `Go to slide ${idx + 1}`);
        dot.addEventListener('click', () => goTo(idx));
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    const updateUI = () => {
      track.style.transform = `translateX(-${current * 100}%)`;
      dots.forEach((d, idx) => d.classList.toggle('active', idx === current));
      if (counterLabel) {
        counterLabel.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      }
    };

    const goTo = (index) => {
      current = (index + slides.length) % slides.length;
      updateUI();
    };

    if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));

    // Touch swipe support
    let touchStartX = 0;
    track.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 45) {
        goTo(diff > 0 ? current - 1 : current + 1);
      }
    }, { passive: true });

    // Autoplay with pause on hover/focus
    const startAutoplay = () => {
      if (intervalMs <= 0) return;
      stopAutoplay();
      autoplayTimer = setInterval(() => goTo(current + 1), intervalMs);
    };

    const stopAutoplay = () => {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    };

    root.addEventListener('mouseenter', stopAutoplay);
    root.addEventListener('mouseleave', startAutoplay);
    root.addEventListener('focusin', stopAutoplay);
    root.addEventListener('focusout', startAutoplay);

    updateUI();
    startAutoplay();
  });
}

/* 6. Interactive Filter Pills (Experience Timeline & Skills Matrix) */
function initFilters() {
  const filterGroups = document.querySelectorAll('[data-filter-group]');
  filterGroups.forEach((group) => {
    const targetSelector = group.dataset.filterGroup;
    const buttons = group.querySelectorAll('[data-filter]');
    const items = document.querySelectorAll(targetSelector);

    if (!buttons.length || !items.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;

        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        items.forEach((item) => {
          const cats = (item.dataset.category || '').split(/\s+/);
          const match = filter === 'all' || cats.includes(filter);
          item.classList.toggle('is-hidden', !match);
        });
      });
    });
  });
}

/* 7. Accessible Accordions */
function initAccordions() {
  const items = document.querySelectorAll('.accordion-item');
  if (!items.length) return;

  items.forEach((item) => {
    const trigger = item.querySelector('.accordion-trigger');
    const panel = item.querySelector('.accordion-panel');
    if (!trigger || !panel) return;

    // Initialize open items
    if (item.classList.contains('open')) {
      panel.style.maxHeight = `${panel.scrollHeight}px`;
    }

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close siblings in same accordion list
      const parentList = item.closest('.accordion-list');
      if (parentList) {
        parentList.querySelectorAll('.accordion-item.open').forEach((other) => {
          if (other !== item) {
            other.classList.remove('open');
            const otherPanel = other.querySelector('.accordion-panel');
            const otherBtn = other.querySelector('.accordion-trigger');
            if (otherPanel) otherPanel.style.maxHeight = null;
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      if (isOpen) {
        item.classList.remove('open');
        panel.style.maxHeight = null;
        trigger.setAttribute('aria-expanded', 'false');
      } else {
        item.classList.add('open');
        panel.style.maxHeight = `${panel.scrollHeight}px`;
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/* 8. Executive Contact Form Handler (Client-Side Static Safe) */
function initContactForm() {
  const form = document.getElementById('executiveContactForm');
  const feedback = document.getElementById('formFeedback');
  if (!form || !feedback) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = form.querySelector('#fullName')?.value.trim() || '';
    const email = form.querySelector('#emailAddress')?.value.trim() || '';
    const topic = form.querySelector('#inquiryTopic')?.value.trim() || '';
    const message = form.querySelector('#messageBody')?.value.trim() || '';

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !emailValid || !topic || message.length < 10) {
      feedback.className = 'form-feedback show error';
      feedback.textContent = 'Please complete your name, a valid business email, inquiry topic, and a brief message (at least 10 characters).';
      return;
    }

    const subject = encodeURIComponent(`[Executive Inquiry: ${topic}] from ${name}`);
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\nMessage:\n${message}`
    );

    feedback.className = 'form-feedback show success';
    feedback.innerHTML = `Thank you, <strong>${escapeHtml(name)}</strong>. Your inquiry brief is ready — <a href="mailto:Ryan.jarman@cbre.com?subject=${subject}&body=${body}" style="text-decoration:underline; color:#0F223D;">click here to launch your email client directly</a> or connect via <a href="https://www.linkedin.com/in/ryan-jarman-7675b24/" target="_blank" rel="noopener noreferrer" style="text-decoration:underline; color:#0F223D;">LinkedIn</a>.`;

    form.reset();
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* 9. Dynamic Copyright Year */
function setCurrentYear() {
  const yearEls = document.querySelectorAll('[data-year]');
  const year = new Date().getFullYear();
  yearEls.forEach((el) => {
    el.textContent = String(year);
  });
}
