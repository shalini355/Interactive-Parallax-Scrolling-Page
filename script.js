const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const nav = document.querySelector("[data-nav]");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const scrollLinks = document.querySelectorAll("[data-scroll]");
const sections = document.querySelectorAll("main section[id]");
const parallaxLayers = document.querySelectorAll(".hero .parallax-layer");
const hero = document.querySelector(".hero");
const metricValues = document.querySelectorAll(".metric-value");

const mouse = {
  x: 0,
  y: 0,
  targetX: 0,
  targetY: 0
};

let latestScrollY = window.scrollY;
let ticking = false;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

function getNavOffset() {
  return nav ? nav.offsetHeight + 10 : 0;
}

function closeMenu() {
  document.body.classList.remove("menu-open");
  menuToggle?.setAttribute("aria-expanded", "false");
}

function smoothScrollTo(targetY, duration = 900) {
  if (prefersReducedMotion) {
    window.scrollTo(0, targetY);
    return;
  }

  const startY = window.scrollY;
  const distance = targetY - startY;
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = clamp(elapsed / duration, 0, 1);
    const eased = easeOutCubic(progress);

    window.scrollTo(0, startY + distance * eased);

    if (progress < 1) {
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}

function updateScrollState() {
  latestScrollY = window.scrollY;

  if (!ticking) {
    requestAnimationFrame(() => {
      const heroShift = clamp(latestScrollY * 0.38, 0, 260);
      document.documentElement.style.setProperty("--nebula-scroll", `${heroShift * -0.08}px`);
      document.documentElement.style.setProperty("--grid-scroll", `${heroShift * 0.18}px`);
      nav?.classList.toggle("scrolled", latestScrollY > 16);
      updateActiveNavLink();
      ticking = false;
    });

    ticking = true;
  }
}

function updateActiveNavLink() {
  const offsetPosition = latestScrollY + getNavOffset() + 80;
  let activeId = "home";

  sections.forEach((section) => {
    if (section.offsetTop <= offsetPosition) {
      activeId = section.id;
    }
  });

  document.querySelectorAll(".nav-links a").forEach((link) => {
    const href = link.getAttribute("href");
    link.classList.toggle("active", href === `#${activeId}`);
  });
}

function updateParallax() {
  if (!prefersReducedMotion) {
    mouse.x += (mouse.targetX - mouse.x) * 0.08;
    mouse.y += (mouse.targetY - mouse.y) * 0.08;

    parallaxLayers.forEach((layer) => {
      const depth = Number(layer.dataset.depth || 0.15);
      const moveX = mouse.x * depth * 46;
      const moveY = mouse.y * depth * 34;
      layer.style.setProperty("--mx", `${moveX}px`);
      layer.style.setProperty("--my", `${moveY}px`);
    });
  }

  requestAnimationFrame(updateParallax);
}

function handlePointerMove(event) {
  if (!hero || prefersReducedMotion) {
    return;
  }

  const rect = hero.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;

  mouse.targetX = clamp(x - 0.5, -0.5, 0.5);
  mouse.targetY = clamp(y - 0.5, -0.5, 0.5);
}

function animateMetric(metric) {
  const target = Number(metric.dataset.target || 0);
  const decimals = Number(metric.dataset.decimals || 0);
  const suffix = metric.dataset.suffix || "";
  const duration = prefersReducedMotion ? 0 : 1500;
  const startTime = performance.now();

  function frame(now) {
    const progress = duration === 0 ? 1 : clamp((now - startTime) / duration, 0, 1);
    const value = target * easeOutCubic(progress);
    metric.textContent = `${value.toFixed(decimals)}${suffix}`;

    if (progress < 1) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
}

function setupMetricObserver() {
  if (!("IntersectionObserver" in window)) {
    metricValues.forEach(animateMetric);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && entry.target.dataset.animated !== "true") {
        entry.target.dataset.animated = "true";
        animateMetric(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.45
  });

  metricValues.forEach((metric) => observer.observe(metric));
}

menuToggle?.addEventListener("click", () => {
  const isOpen = document.body.classList.toggle("menu-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) {
    closeMenu();
  }
});

scrollLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = link.getAttribute("href");

    if (!href?.startsWith("#")) {
      return;
    }

    const target = document.querySelector(href);

    if (!target) {
      return;
    }

    event.preventDefault();
    closeMenu();

    const targetY = Math.max(target.getBoundingClientRect().top + window.scrollY - getNavOffset(), 0);
    smoothScrollTo(targetY);
    history.pushState(null, "", href);
  });
});

window.addEventListener("scroll", updateScrollState, { passive: true });
window.addEventListener("resize", updateScrollState);
hero?.addEventListener("mousemove", handlePointerMove);
hero?.addEventListener("mouseleave", () => {
  mouse.targetX = 0;
  mouse.targetY = 0;
});

setupMetricObserver();
updateScrollState();
updateParallax();
