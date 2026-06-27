/* ============================================================
   DEJOYMEX FASHION HUB — Unified Controller
   ============================================================
   Consolidated interactive controller that handles:
   1. Utility Helpers (Throttle, Debounce, Focus Trap, Smooth Scroll)
   2. Unified Scroll Reveal Observer (IntersectionObserver)
   3. Unified Count-Up Statistics counter (IntersectionObserver)
   4. Navbar Scroll Transition & Mobile Sidebar Menu (Scroll Lock + Focus Trap)
   5. Portfolio Category Dynamic Filtering
   6. Testimonials Slider (Touch drag, Autoplay, Pause on Hover/Focus)
   7. FAQ Accordions (keyboard accessibility & ARIA state updates)
   8. Form Validations (Booking, Contact & Footer Newsletter)
   9. Back-to-Top circular reveal & transition logic
   ============================================================ */

(function () {
  'use strict';

  // Namespace for utilities
  var DejoyUtils = {
    /**
     * Limit execution frequency of a function.
     */
    throttle: function (func, limit) {
      var inThrottle;
      return function () {
        var context = this;
        var args = arguments;
        if (!inThrottle) {
          func.apply(context, args);
          inThrottle = true;
          setTimeout(function () {
            inThrottle = false;
          }, limit);
        }
      };
    },

    /**
     * Delay function execution until a pause in activity.
     */
    debounce: function (func, wait) {
      var timeout;
      return function () {
        var context = this;
        var args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(function () {
          func.apply(context, args);
        }, wait);
      };
    },

    /**
     * Trap keyboard focus inside a modal/dialog container for accessibility.
     */
    trapFocus: function (container) {
      var focusableSelectors = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])'
      ].join(', ');

      var focusableElements = container.querySelectorAll(focusableSelectors);
      if (!focusableElements.length) return function () {};

      var firstFocusable = focusableElements[0];
      var lastFocusable = focusableElements[focusableElements.length - 1];

      function handleKeydown(e) {
        if (e.key !== 'Tab') return;

        if (e.shiftKey) { // Shift + Tab
          if (document.activeElement === firstFocusable) {
            lastFocusable.focus();
            e.preventDefault();
          }
        } else { // Tab
          if (document.activeElement === lastFocusable) {
            firstFocusable.focus();
            e.preventDefault();
          }
        }
      }

      container.addEventListener('keydown', handleKeydown);
      
      // Return cleanup function
      return function cleanup() {
        container.removeEventListener('keydown', handleKeydown);
      };
    },

    /**
     * Trigger a function when the Escape key is pressed.
     */
    onEscape: function (callback) {
      function handleEscape(e) {
        if (e.key === 'Escape' || e.key === 'Esc') {
          callback();
        }
      }
      window.addEventListener('keydown', handleEscape);
      return function cleanup() {
        window.removeEventListener('keydown', handleEscape);
      };
    },

    /**
     * Smoothly scroll to a selector with header offset.
     */
    smoothScrollTo: function (selector, offset) {
      offset = offset !== undefined ? offset : 80; // Default header offset
      var target = document.querySelector(selector);
      if (!target) return;

      var targetPosition = target.getBoundingClientRect().top + window.pageYOffset - offset;

      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });
    }
  };

  // Expose utilities on window for compatibility with inline/other scripts
  window.DejoyUtils = DejoyUtils;

  // Accessibility Constant
  var PREFERS_REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------
     2. UNIFIED SCROLL REVEAL OBSERVER
     ------------------------------------------------------------ */

  function initUnifiedScrollReveal() {
    // Select all elements that have reveal classes
    var revealElements = document.querySelectorAll('[class*="__reveal"], .reveal');
    if (!revealElements.length) return;

    if (PREFERS_REDUCED_MOTION) {
      revealElements.forEach(function (el) {
        // Instantly activate all transitions
        var classes = Array.prototype.slice.call(el.classList);
        for (var i = 0; i < classes.length; i++) {
          var className = classes[i];
          if (className.indexOf('__reveal') !== -1 && className.indexOf('--visible') === -1) {
            el.classList.add(className + '--visible');
          }
        }
        el.classList.add('reveal--visible');
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    var observerOptions = {
      root: null,
      rootMargin: '0px 0px -60px 0px',
      threshold: 0.12
    };

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var classes = Array.prototype.slice.call(el.classList);
          
          // Locate reveal classes (e.g. portfolio__reveal) and append --visible variant
          for (var i = 0; i < classes.length; i++) {
            var className = classes[i];
            if (className.indexOf('__reveal') !== -1 && className.indexOf('--visible') === -1) {
              el.classList.add(className + '--visible');
            }
          }
          el.classList.add('reveal--visible');
          revealObserver.unobserve(el);
        }
      });
    }, observerOptions);

    revealElements.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------
     3. UNIFIED COUNT-UP STATISTICS COUNTER
     ------------------------------------------------------------ */

  function animateCounter(element, target, duration) {
    duration = duration || 2000;
    var startTime = null;
    var suffix = element.getAttribute('data-suffix') || '';

    // Quartic ease-out deceleration curve for natural luxury feel
    function easeOutQuart(t) {
      return 1 - Math.pow(1 - t, 4);
    }

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var elapsed = timestamp - startTime;
      var progress = Math.min(elapsed / duration, 1);
      var easedProgress = easeOutQuart(progress);
      var current = Math.floor(easedProgress * target);

      element.textContent = current.toLocaleString() + suffix;

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        element.textContent = target.toLocaleString() + suffix;
        // Expose class to indicate animation end
        element.classList.add(
          element.classList.contains('about__stat-number') 
            ? 'about__stat-number--animated' 
            : 'stats__card-number--animated'
        );
      }
    }

    requestAnimationFrame(step);
  }

  function initUnifiedStatsCounters() {
    var counterElements = document.querySelectorAll('[data-count]');
    if (!counterElements.length) return;

    if (PREFERS_REDUCED_MOTION) {
      counterElements.forEach(function (counter) {
        var target = parseInt(counter.getAttribute('data-count'), 10);
        var suffix = counter.getAttribute('data-suffix') || '';
        counter.textContent = target.toLocaleString() + suffix;
      });
      return;
    }

    // Set up a single observer for each number element to animate count up when visible
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var counter = entry.target;
          var target = parseInt(counter.getAttribute('data-count'), 10);
          
          // Delay stagger animation slightly based on its index relative to siblings if available
          var siblingIndex = Array.prototype.indexOf.call(
            counter.parentNode.parentNode.querySelectorAll('[data-count]'), 
            counter
          );
          var delay = siblingIndex !== -1 ? siblingIndex * 100 : 0;

          setTimeout(function () {
            animateCounter(counter, target);
          }, delay);

          counterObserver.unobserve(counter);
        }
      });
    }, {
      root: null,
      rootMargin: '0px 0px -50px 0px',
      threshold: 0.25
    });

    counterElements.forEach(function (counter) {
      counterObserver.observe(counter);
    });
  }

  /* ------------------------------------------------------------
     4. NAVBAR & MOBILE SIDEBAR MENU
     ------------------------------------------------------------ */

  function initNavbarAndSidebar() {
    var navbar = document.getElementById('main-navbar');
    var toggleBtn = document.getElementById('navbar-toggle');
    var sidebar = document.getElementById('mobile-sidebar');
    var sidebarCloseBtn = document.getElementById('sidebar-close');
    var overlay = document.getElementById('sidebar-overlay');
    var sidebarLinks = document.querySelectorAll('.sidebar__link');

    if (!navbar) return;

    var SCROLL_THRESHOLD = 60;
    var NAVBAR_OFFSET = 80;

    // 1. Solidify navbar background on scroll
    function handleNavbarScroll() {
      var scrollY = window.pageYOffset || document.documentElement.scrollTop;
      if (scrollY > SCROLL_THRESHOLD) {
        navbar.classList.add('navbar--scrolled');
      } else {
        navbar.classList.remove('navbar--scrolled');
      }
    }

    window.addEventListener('scroll', DejoyUtils.throttle(handleNavbarScroll, 80), { passive: true });
    handleNavbarScroll(); // Initial check

    // 2. Open / Close mobile sidebar menu drawer
    var removeEscapeListener = null;
    var removeFocusTrap = null;

    function openSidebar() {
      if (!sidebar || !overlay || !toggleBtn) return;
      sidebar.classList.add('sidebar--open');
      overlay.classList.add('sidebar-overlay--visible');
      toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; // Lock background scroll

      // ARIA focus updates
      sidebar.setAttribute('aria-hidden', 'false');
      overlay.setAttribute('aria-hidden', 'false');

      // Set focus to close button
      if (sidebarCloseBtn) sidebarCloseBtn.focus();

      // Accessibility binds
      removeFocusTrap = DejoyUtils.trapFocus(sidebar);
      removeEscapeListener = DejoyUtils.onEscape(closeSidebar);
    }

    function closeSidebar() {
      if (!sidebar || !overlay || !toggleBtn) return;
      sidebar.classList.remove('sidebar--open');
      overlay.classList.remove('sidebar-overlay--visible');
      toggleBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = ''; // Unlock scroll

      sidebar.setAttribute('aria-hidden', 'true');
      overlay.setAttribute('aria-hidden', 'true');

      // Reset focus back to hamburger trigger button
      toggleBtn.focus();

      // Clean up accessibility traps
      if (removeFocusTrap) removeFocusTrap();
      if (removeEscapeListener) removeEscapeListener();
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', openSidebar);
    }
    if (sidebarCloseBtn) {
      sidebarCloseBtn.addEventListener('click', closeSidebar);
    }
    if (overlay) {
      overlay.addEventListener('click', closeSidebar);
    }

    // Close menu when a link inside it is clicked
    sidebarLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        closeSidebar();
      });
    });

    // 3. Smooth scroll for all anchor navigation links
    var navLinks = document.querySelectorAll('a[href^="#"]:not(.skip-link)');
    navLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        var href = link.getAttribute('href');
        if (!href || href.indexOf('#') !== 0 || href === '#') return;

        e.preventDefault();

        // Dynamically show or hide the shop section depending on click selection
        var shopSection = document.getElementById('shop');
        if (shopSection) {
          if (href === '#shop') {
            shopSection.style.display = 'block';
          } else {
            shopSection.style.display = 'none';
          }
        }

        DejoyUtils.smoothScrollTo(href, NAVBAR_OFFSET);

        // Highlight active navbar link dynamically (even if clicked from footer or buttons)
        var activeNavbarLink = document.querySelector('.navbar__link[href="' + href + '"]');
        document.querySelectorAll('.navbar__link').forEach(function (nl) {
          nl.classList.remove('navbar__link--active');
        });
        if (activeNavbarLink) {
          activeNavbarLink.classList.add('navbar__link--active');
        }
      });
    });
  }

  /* ------------------------------------------------------------
     5. PORTFOLIO DYNAMIC CATEGORY FILTER
     ------------------------------------------------------------ */

  function initPortfolioFilter() {
    var filterButtons = document.querySelectorAll('.portfolio__filter-btn');
    var portfolioItems = document.querySelectorAll('.portfolio__item');
    var gridContainer = document.querySelector('.portfolio__grid');

    if (!filterButtons.length || !portfolioItems.length) return;

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var selectedFilter = btn.getAttribute('data-filter');
        if (!selectedFilter) return;

        // 1. Update button focus and states
        filterButtons.forEach(function (otherBtn) {
          otherBtn.classList.remove('portfolio__filter-btn--active');
          otherBtn.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('portfolio__filter-btn--active');
        btn.setAttribute('aria-pressed', 'true');

        // 2. Filter item matching categories
        portfolioItems.forEach(function (item) {
          var itemCategory = item.getAttribute('data-category');

          if (selectedFilter === 'all' || itemCategory === selectedFilter) {
            item.classList.remove('portfolio__item--hidden');
          } else {
            item.classList.add('portfolio__item--hidden');
          }
        });

        // 3. Accessibility announcement (aria-busy updates)
        if (gridContainer) {
          gridContainer.setAttribute('aria-busy', 'true');
          setTimeout(function () {
            gridContainer.removeAttribute('aria-busy');
          }, 300);
        }
      });
    });
  }

  /* ------------------------------------------------------------
     6. TESTIMONIALS SLIDER
     ------------------------------------------------------------ */

  function initTestimonialsSlider() {
    var slider = document.querySelector('.testimonials__slider-container');
    var viewport = document.querySelector('.testimonials__slider-viewport');
    var track = document.querySelector('.testimonials__slider-track');
    var slides = document.querySelectorAll('.testimonials__slide');
    var prevBtn = document.querySelector('.testimonials__nav-btn--prev');
    var nextBtn = document.querySelector('.testimonials__nav-btn--next');
    var dotsContainer = document.querySelector('.testimonials__dots');

    if (!slider || !viewport || !track || !slides.length) return;

    var currentIndex = 0;
    var slidesPerView = 1;
    var maxIndex = 0;
    var autoplayInterval = null;
    var autoplayDelay = 5000;
    var isDragging = false;
    var startX = 0;
    var currentX = 0;
    var startTranslate = 0;

    function calculateLayout() {
      var viewportWidth = viewport.getBoundingClientRect().width;
      var slideWidth = slides[0].getBoundingClientRect().width;
      
      slidesPerView = Math.round(viewportWidth / slideWidth) || 1;
      maxIndex = Math.max(0, slides.length - slidesPerView);
      
      if (currentIndex > maxIndex) {
        currentIndex = maxIndex;
      }
      
      rebuildDots();
      updateSlider(false);
    }

    function rebuildDots() {
      if (!dotsContainer) return;
      dotsContainer.innerHTML = '';
      
      for (var i = 0; i <= maxIndex; i++) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'testimonials__dot' + (i === currentIndex ? ' testimonials__dot--active' : '');
        dot.setAttribute('aria-label', 'Go to slide group ' + (i + 1));
        dot.setAttribute('data-index', i);
        dotsContainer.appendChild(dot);
      }
    }

    function updateSlider(animate) {
      if (animate === false) {
        track.style.transition = 'none';
      } else {
        track.style.transition = 'transform var(--duration-slow) var(--ease-out)';
      }

      var slideWidth = slides[0].getBoundingClientRect().width;
      var gap = parseFloat(window.getComputedStyle(track).gap) || 0;
      var translateValue = -currentIndex * (slideWidth + gap);

      track.style.transform = 'translateX(' + translateValue + 'px)';

      // Active state for indicators
      if (dotsContainer) {
        var dots = dotsContainer.querySelectorAll('.testimonials__dot');
        dots.forEach(function (dot, idx) {
          if (idx === currentIndex) {
            dot.classList.add('testimonials__dot--active');
            dot.setAttribute('aria-label', 'Current slide group ' + (idx + 1));
          } else {
            dot.classList.remove('testimonials__dot--active');
            dot.setAttribute('aria-label', 'Go to slide group ' + (idx + 1));
          }
        });
      }

      // ARIA attribute controls for offscreen items
      slides.forEach(function (slide, idx) {
        var isVisible = idx >= currentIndex && idx < currentIndex + slidesPerView;
        if (isVisible) {
          slide.setAttribute('aria-hidden', 'false');
          slide.removeAttribute('tabindex');
          slide.querySelectorAll('a, button').forEach(function (el) {
            el.removeAttribute('tabindex');
          });
        } else {
          slide.setAttribute('aria-hidden', 'true');
          slide.setAttribute('tabindex', '-1');
          slide.querySelectorAll('a, button').forEach(function (el) {
            el.setAttribute('tabindex', '-1');
          });
        }
      });

      if (prevBtn) {
        prevBtn.disabled = currentIndex === 0;
        prevBtn.setAttribute('aria-disabled', currentIndex === 0 ? 'true' : 'false');
      }
      if (nextBtn) {
        nextBtn.disabled = currentIndex === maxIndex;
        nextBtn.setAttribute('aria-disabled', currentIndex === maxIndex ? 'true' : 'false');
      }
    }

    function slideNext() {
      if (currentIndex < maxIndex) {
        currentIndex++;
      } else {
        currentIndex = 0; // wrap
      }
      updateSlider(true);
    }

    function slidePrev() {
      if (currentIndex > 0) {
        currentIndex--;
      } else {
        currentIndex = maxIndex; // wrap
      }
      updateSlider(true);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        slidePrev();
        resetAutoplay();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        slideNext();
        resetAutoplay();
      });
    }

    if (dotsContainer) {
      dotsContainer.addEventListener('click', function (e) {
        if (e.target.classList.contains('testimonials__dot')) {
          var targetIndex = parseInt(e.target.getAttribute('data-index'), 10);
          if (!isNaN(targetIndex)) {
            currentIndex = targetIndex;
            updateSlider(true);
            resetAutoplay();
          }
        }
      });
    }

    viewport.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        slidePrev();
        resetAutoplay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        slideNext();
        resetAutoplay();
      }
    });

    // Touch support (mobile swiping)
    function getTranslateX() {
      var style = window.getComputedStyle(track);
      var matrix = new WebKitCSSMatrix(style.transform);
      return matrix.m41;
    }

    track.addEventListener('touchstart', function (e) {
      isDragging = true;
      startX = e.touches[0].clientX;
      startTranslate = getTranslateX();
      track.style.transition = 'none';
      stopAutoplay();
    }, { passive: true });

    track.addEventListener('touchmove', function (e) {
      if (!isDragging) return;
      currentX = e.touches[0].clientX;
      var diffX = currentX - startX;
      track.style.transform = 'translateX(' + (startTranslate + diffX) + 'px)';
    }, { passive: true });

    track.addEventListener('touchend', function () {
      if (!isDragging) return;
      isDragging = false;
      var diffX = currentX - startX;
      var slideWidth = slides[0].getBoundingClientRect().width;
      var threshold = slideWidth * 0.2; // 20% swipe threshold

      if (Math.abs(diffX) > threshold) {
        if (diffX < 0 && currentIndex < maxIndex) {
          currentIndex++;
        } else if (diffX > 0 && currentIndex > 0) {
          currentIndex--;
        }
      }
      
      updateSlider(true);
      startAutoplay();
    });

    // Autoplay
    function startAutoplay() {
      stopAutoplay();
      if (PREFERS_REDUCED_MOTION) return;
      autoplayInterval = setInterval(slideNext, autoplayDelay);
    }

    function stopAutoplay() {
      if (autoplayInterval) {
        clearInterval(autoplayInterval);
        autoplayInterval = null;
      }
    }

    function resetAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    slider.addEventListener('mouseenter', stopAutoplay);
    slider.addEventListener('mouseleave', startAutoplay);
    slider.addEventListener('focusin', stopAutoplay);
    slider.addEventListener('focusout', startAutoplay);

    calculateLayout();
    startAutoplay();
    
    window.addEventListener('resize', calculateLayout);
  }

  /* ------------------------------------------------------------
     7. FAQ ACCORDION PANELS
     ------------------------------------------------------------ */

  function initFaqAccordion() {
    var accordionItems = document.querySelectorAll('.faq__item');
    if (!accordionItems.length) return;

    accordionItems.forEach(function (item) {
      var button = item.querySelector('.faq__header');
      var content = item.querySelector('.faq__content');

      if (!button || !content) return;

      button.addEventListener('click', function () {
        var isExpanded = button.getAttribute('aria-expanded') === 'true';

        // Close other items for focus clarity
        accordionItems.forEach(function (otherItem) {
          var otherButton = otherItem.querySelector('.faq__header');
          var otherContent = otherItem.querySelector('.faq__content');
          if (otherButton && otherContent && otherItem !== item) {
            otherButton.setAttribute('aria-expanded', 'false');
            otherContent.setAttribute('aria-hidden', 'true');
            otherItem.classList.remove('faq__item--active');
          }
        });

        // Toggle current item
        button.setAttribute('aria-expanded', !isExpanded ? 'true' : 'false');
        content.setAttribute('aria-hidden', !isExpanded ? 'false' : 'true');
        
        if (!isExpanded) {
          item.classList.add('faq__item--active');
        } else {
          item.classList.remove('faq__item--active');
        }
      });
    });
  }

  /* ------------------------------------------------------------
     8. FORM VALIDATION & LOGIC
     ------------------------------------------------------------ */

  // Email pattern validator helper
  function isEmailValid(email) {
    var re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  }

  // General field visual states mapping
  function toggleInputInvalid(input, errorId, show) {
    var errorEl = document.getElementById(errorId);
    var invalidClass = input.tagName === 'SELECT' 
      ? 'booking__select--invalid' 
      : (input.tagName === 'TEXTAREA' ? 'form-input--error' : 'form-input--error');
    
    // Also support class variations from original layouts
    if (show) {
      input.classList.add(invalidClass, 'booking__input--invalid', 'contact__input--invalid');
      input.setAttribute('aria-invalid', 'true');
      if (errorEl) errorEl.classList.add('booking__error-message--visible', 'contact__error-message--visible');
    } else {
      input.classList.remove(invalidClass, 'booking__input--invalid', 'booking__select--invalid', 'booking__textarea--invalid', 'contact__input--invalid', 'contact__textarea--invalid');
      input.setAttribute('aria-invalid', 'false');
      if (errorEl) errorEl.classList.remove('booking__error-message--visible', 'contact__error-message--visible');
    }
  }

  // 1. BOOKING FORM
  function initBookingForm() {
    var form = document.getElementById('booking-form');
    var formInner = document.querySelector('.booking__form-inner');
    var successInner = document.querySelector('.booking__success-inner');
    var submitBtn = document.querySelector('.booking__submit-btn');

    if (!form || !formInner || !successInner || !submitBtn) return;

    var nameInput = document.getElementById('booking-name');
    var phoneInput = document.getElementById('booking-phone');
    var emailInput = document.getElementById('booking-email');
    var serviceSelect = document.getElementById('booking-service');
    var dateInput = document.getElementById('booking-date');
    var timeSelect = document.getElementById('booking-time');
    
    var receiptName = document.getElementById('receipt-name');
    var receiptService = document.getElementById('receipt-service');
    var receiptDate = document.getElementById('receipt-date');
    var receiptTime = document.getElementById('receipt-time');

    // Restrict date selection to today and future dates
    var today = new Date();
    var yyyy = today.getFullYear();
    var mm = String(today.getMonth() + 1).padStart(2, '0');
    var dd = String(today.getDate()).padStart(2, '0');
    dateInput.setAttribute('min', yyyy + '-' + mm + '-' + dd);

    function validateName() {
      var isValid = nameInput.value.trim().length >= 3;
      toggleInputInvalid(nameInput, 'error-name', !isValid);
      return isValid;
    }

    function validatePhone() {
      var cleanVal = phoneInput.value.trim().replace(/[^0-9]/g, '');
      var isValid = cleanVal.length >= 7;
      toggleInputInvalid(phoneInput, 'error-phone', !isValid);
      return isValid;
    }

    function validateEmailField() {
      var emailVal = emailInput.value.trim();
      if (!emailVal) {
        toggleInputInvalid(emailInput, 'error-email', false);
        return true; // Optional field
      }
      var isValid = isEmailValid(emailVal);
      toggleInputInvalid(emailInput, 'error-email', !isValid);
      return isValid;
    }

    function validateService() {
      var isValid = serviceSelect.value !== '';
      toggleInputInvalid(serviceSelect, 'error-service', !isValid);
      return isValid;
    }

    function validateDate() {
      var dateVal = dateInput.value;
      if (!dateVal) {
        toggleInputInvalid(dateInput, 'error-date', true);
        return false;
      }
      var selected = new Date(dateVal);
      var current = new Date(yyyy + '-' + mm + '-' + dd);
      var isValid = selected >= current;
      toggleInputInvalid(dateInput, 'error-date', !isValid);
      return isValid;
    }

    function validateTime() {
      var isValid = timeSelect.value !== '';
      toggleInputInvalid(timeSelect, 'error-time', !isValid);
      return isValid;
    }

    // Input listeners for real-time validation feedback
    nameInput.addEventListener('input', validateName);
    phoneInput.addEventListener('input', validatePhone);
    emailInput.addEventListener('input', validateEmailField);
    serviceSelect.addEventListener('change', validateService);
    dateInput.addEventListener('change', validateDate);
    timeSelect.addEventListener('change', validateTime);

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var isNameOk = validateName();
      var isPhoneOk = validatePhone();
      var isEmailOk = validateEmailField();
      var isServiceOk = validateService();
      var isDateOk = validateDate();
      var isTimeOk = validateTime();

      if (isNameOk && isPhoneOk && isEmailOk && isServiceOk && isDateOk && isTimeOk) {
        // Set loading state
        submitBtn.classList.add('btn--loading');
        submitBtn.disabled = true;

        // Simulate API call
        setTimeout(function () {
          submitBtn.classList.remove('btn--loading');
          
          // Populate success invoice receipts
          if (receiptName) receiptName.textContent = nameInput.value.trim();
          if (receiptService) {
            var selectedText = serviceSelect.options[serviceSelect.selectedIndex].text;
            receiptService.textContent = selectedText;
          }
          if (receiptDate) receiptDate.textContent = dateInput.value;
          if (receiptTime) {
            var selectedTimeText = timeSelect.options[timeSelect.selectedIndex].text;
            receiptTime.textContent = selectedTimeText;
          }

          // Dynamic Style Inspiration fields
          var pinterestInput = document.getElementById('booking-pinterest');
          var receiptRowPinterest = document.getElementById('receipt-row-pinterest');
          var receiptPinterest = document.getElementById('receipt-pinterest');
          if (pinterestInput && pinterestInput.value.trim()) {
            var pinUrl = pinterestInput.value.trim();
            if (receiptPinterest) {
              receiptPinterest.href = pinUrl;
              receiptPinterest.textContent = pinUrl;
            }
            if (receiptRowPinterest) receiptRowPinterest.style.display = 'flex';
          } else {
            if (receiptRowPinterest) receiptRowPinterest.style.display = 'none';
          }

          var imageInput = document.getElementById('booking-image');
          var receiptRowImage = document.getElementById('receipt-row-image');
          var receiptImage = document.getElementById('receipt-image');
          if (imageInput && imageInput.files && imageInput.files.length > 0) {
            var fileName = imageInput.files[0].name;
            if (receiptImage) receiptImage.textContent = fileName;
            if (receiptRowImage) receiptRowImage.style.display = 'flex';
          } else {
            if (receiptRowImage) receiptRowImage.style.display = 'none';
          }

          var aspectCheckboxes = document.querySelectorAll('input[name="inspiration_aspect"]:checked');
          var receiptRowAspects = document.getElementById('receipt-row-aspects');
          var receiptAspects = document.getElementById('receipt-aspects');
          if (aspectCheckboxes.length > 0) {
            var aspects = Array.prototype.map.call(aspectCheckboxes, function (cb) {
              return cb.value;
            }).join(', ');
            if (receiptAspects) receiptAspects.textContent = aspects;
            if (receiptRowAspects) receiptRowAspects.style.display = 'flex';
          } else {
            if (receiptRowAspects) receiptRowAspects.style.display = 'none';
          }

          var notesInput = document.getElementById('booking-notes');
          var receiptRowNotes = document.getElementById('receipt-row-notes');
          var receiptNotes = document.getElementById('receipt-notes');
          if (notesInput && notesInput.value.trim()) {
            if (receiptNotes) receiptNotes.textContent = notesInput.value.trim();
            if (receiptRowNotes) receiptRowNotes.style.display = 'flex';
          } else {
            if (receiptRowNotes) receiptRowNotes.style.display = 'none';
          }

          // Transition layouts
          formInner.style.display = 'none';
          successInner.classList.add('booking__success-inner--visible');
          
          // Focus updates
          var heading = successInner.querySelector('.booking__success-title');
          if (heading) heading.focus();

          // Scroll to center success
          DejoyUtils.smoothScrollTo('#booking', 80);
        }, 1500);
      } else {
        // Shift focus to the first error input for accessibility
        var firstError = form.querySelector('[aria-invalid="true"]');
        if (firstError) firstError.focus();
      }
    });

    var resetBtn = document.getElementById('booking-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        
        // Remove error displays
        form.querySelectorAll('.booking__input, .booking__select').forEach(function (el) {
          toggleInputInvalid(el, el.id.replace('booking-', 'error-'), false);
        });

        // Hide dynamic receipt rows
        var dynamicReceiptRows = [
          'receipt-row-pinterest',
          'receipt-row-image',
          'receipt-row-aspects',
          'receipt-row-notes'
        ];
        dynamicReceiptRows.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.style.display = 'none';
        });

        // Toggle displays back
        successInner.classList.remove('booking__success-inner--visible');
        formInner.style.display = 'block';

        nameInput.focus();
      });
    }
  }

  // 2. CONTACT FORM
  function initContactForm() {
    var form = document.getElementById('contact-form');
    var formInner = document.querySelector('.contact__form-inner');
    var successInner = document.querySelector('.contact__success-inner');
    var submitBtn = document.querySelector('.contact__submit-btn');

    if (!form || !formInner || !successInner || !submitBtn) return;

    var nameInput = document.getElementById('contact-name');
    var phoneInput = document.getElementById('contact-phone');
    var emailInput = document.getElementById('contact-email');
    var subjectInput = document.getElementById('contact-subject');
    var messageTextarea = document.getElementById('contact-message');

    function validateName() {
      var isValid = nameInput.value.trim().length >= 3;
      toggleInputInvalid(nameInput, 'error-contact-name', !isValid);
      return isValid;
    }

    function validatePhone() {
      var cleanVal = phoneInput.value.trim().replace(/[^0-9]/g, '');
      var isValid = cleanVal.length >= 7;
      toggleInputInvalid(phoneInput, 'error-contact-phone', !isValid);
      return isValid;
    }

    function validateEmail() {
      var isValid = isEmailValid(emailInput.value.trim());
      toggleInputInvalid(emailInput, 'error-contact-email', !isValid);
      return isValid;
    }

    function validateSubject() {
      var isValid = subjectInput.value.trim().length >= 3;
      toggleInputInvalid(subjectInput, 'error-contact-subject', !isValid);
      return isValid;
    }

    function validateMessage() {
      var isValid = messageTextarea.value.trim().length >= 10;
      toggleInputInvalid(messageTextarea, 'error-contact-message', !isValid);
      return isValid;
    }

    nameInput.addEventListener('input', validateName);
    phoneInput.addEventListener('input', validatePhone);
    emailInput.addEventListener('input', validateEmail);
    subjectInput.addEventListener('input', validateSubject);
    messageTextarea.addEventListener('input', validateMessage);

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var isNameOk = validateName();
      var isPhoneOk = validatePhone();
      var isEmailOk = validateEmail();
      var isSubjectOk = validateSubject();
      var isMessageOk = validateMessage();

      if (isNameOk && isPhoneOk && isEmailOk && isSubjectOk && isMessageOk) {
        submitBtn.classList.add('contact__submit-btn--loading');
        submitBtn.disabled = true;

        setTimeout(function () {
          submitBtn.classList.remove('contact__submit-btn--loading');
          
          formInner.style.display = 'none';
          successInner.classList.add('contact__success-inner--visible');
          
          var successTitle = successInner.querySelector('.contact__success-title');
          if (successTitle) successTitle.focus();

          DejoyUtils.smoothScrollTo('#contact', 80);
        }, 1500);
      } else {
        var firstError = form.querySelector('[aria-invalid="true"]');
        if (firstError) firstError.focus();
      }
    });

    var resetBtn = document.getElementById('contact-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        
        form.querySelectorAll('.contact__input, .contact__textarea').forEach(function (el) {
          toggleInputInvalid(el, el.id.replace('contact-', 'error-contact-'), false);
        });

        successInner.classList.remove('contact__success-inner--visible');
        formInner.style.display = 'block';

        nameInput.focus();
      });
    }
  }

  // 3. NEWSLETTER BANNER FORM
  function initNewsletterForm() {
    var form = document.getElementById('footer-newsletter-form');
    var input = document.getElementById('newsletter-email');
    var status = document.getElementById('newsletter-status');

    if (!form || !input || !status) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var emailVal = input.value.trim();

      // Reset
      status.textContent = '';
      status.className = 'footer__newsletter-status';
      input.classList.remove('form-input--error', 'form-input--success');
      input.setAttribute('aria-invalid', 'false');

      if (!emailVal) {
        status.textContent = 'Please enter an email address.';
        status.classList.add('footer__newsletter-status--error');
        input.classList.add('form-input--error');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }

      if (!isEmailValid(emailVal)) {
        status.textContent = 'Please enter a valid email address.';
        status.classList.add('footer__newsletter-status--error');
        input.classList.add('form-input--error');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }

      // Success state simulated
      input.classList.add('form-input--success');
      status.textContent = 'Thank you for subscribing! Your invite to our inner circle has been sent.';
      status.classList.add('footer__newsletter-status--success');
      form.reset();
    });
  }

  /* ------------------------------------------------------------
     9. BACK-TO-TOP FLOATING TRIGGER
     ------------------------------------------------------------ */

  function initBackToTop() {
    var backToTopBtn = document.getElementById('back-to-top');
    if (!backToTopBtn) return;

    var SCROLL_THRESHOLD = 400;

    function handleScroll() {
      var scrollY = window.pageYOffset || document.documentElement.scrollTop;
      if (scrollY > SCROLL_THRESHOLD) {
        backToTopBtn.classList.add('active');
      } else {
        backToTopBtn.classList.remove('active');
      }
    }

    window.addEventListener('scroll', DejoyUtils.throttle(handleScroll, 100), { passive: true });
    handleScroll(); // initial state

    backToTopBtn.addEventListener('click', function () {
      DejoyUtils.smoothScrollTo('#home', 0);
      
      // Accessibility: focus back to top skip link
      setTimeout(function () {
        var skipLink = document.querySelector('.skip-link');
        if (skipLink) {
          skipLink.focus();
        } else {
          document.body.focus();
        }
      }, 600);
    });
  }

  /* ------------------------------------------------------------
     10. ACTIVE NAVIGATION SCROLL SPY
     ------------------------------------------------------------ */

  function initScrollSpy() {
    var sections = [
      { id: 'home', hash: '#home' },
      { id: 'about', hash: '#about' },
      { id: 'gallery', hash: '#gallery' },
      { id: 'shop', hash: '#shop' },
      { id: 'testimonials', hash: '#testimonials' },
      { id: 'contact', hash: '#contact' }
    ];

    var navbarLinks = document.querySelectorAll('.navbar__link');
    var sidebarLinks = document.querySelectorAll('.sidebar__link');

    if (!navbarLinks.length && !sidebarLinks.length) return;

    function updateActive() {
      var scrollPosition = window.pageYOffset || document.documentElement.scrollTop;
      var windowHeight = window.innerHeight;
      var docHeight = document.documentElement.scrollHeight;
      
      // 1. If we are at the very bottom of the page, activate Contact
      if (scrollPosition + windowHeight >= docHeight - 20) {
        setActive('#contact');
        return;
      }

      var activeHash = '#home';
      var offset = 180; // Buffer for header offset and scroll triggers

      for (var i = 0; i < sections.length; i++) {
        var section = document.getElementById(sections[i].id);
        if (!section) continue;

        var rect = section.getBoundingClientRect();
        var sectionTop = rect.top + scrollPosition;

        if (scrollPosition >= sectionTop - offset) {
          activeHash = sections[i].hash;
        }
      }

      setActive(activeHash);
    }

    function setActive(hash) {
      navbarLinks.forEach(function (link) {
        var href = link.getAttribute('href');
        if (href === hash || (hash === '#gallery' && href === '#portfolio')) {
          link.classList.add('navbar__link--active');
        } else {
          link.classList.remove('navbar__link--active');
        }
      });

      sidebarLinks.forEach(function (link) {
        var href = link.getAttribute('href');
        if (href === hash || (hash === '#gallery' && href === '#portfolio')) {
          link.classList.add('sidebar__link--active');
        } else {
          link.classList.remove('sidebar__link--active');
        }
      });
    }

    window.addEventListener('scroll', DejoyUtils.throttle(updateActive, 100), { passive: true });
    updateActive(); // Initial invocation
  }

  /* ------------------------------------------------------------
     INITIALIZATION & BOOTSTRAPPING
     ------------------------------------------------------------ */

  function bootstrap() {
    initUnifiedScrollReveal();
    initUnifiedStatsCounters();
    initNavbarAndSidebar();
    initPortfolioFilter();
    initTestimonialsSlider();
    initFaqAccordion();
    initBookingForm();
    initContactForm();
    initNewsletterForm();
    initBackToTop();
    initScrollSpy();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }

  // Ensure scroll spy runs on load and resize
  window.addEventListener('load', function() {
    var spy = document.getElementById('home');
    if (spy) {
      // Small delay to ensure all assets are fully positioned
      setTimeout(function() {
        window.dispatchEvent(new Event('scroll'));
      }, 200);
    }
  });

})();
