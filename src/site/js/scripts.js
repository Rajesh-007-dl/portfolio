function parseColor(color) {
  const match = color && color.match(/\(([^)]+)\)/);
  if (!match) return [255, 255, 255];
  return match[1]
    .split(",")
    .slice(0, 3)
    .map((value) => parseInt(value.trim(), 10));
}

function initThemeColorObserver() {
  const theme = document.querySelector('meta[name="theme-color"]');
  const sections = document.querySelectorAll("[data-theme-color]");
  if (!theme || !sections.length) return;

  let current = theme.getAttribute("content") || "rgb(255, 255, 255)";
  let target = current;
  let frame = 0;

  const fadeTo = (nextColor) => {
    if (!nextColor || nextColor === target) return;
    const from = parseColor(current);
    const to = parseColor(nextColor);
    const start = performance.now();
    target = nextColor;
    if (frame) cancelAnimationFrame(frame);

    const step = (now) => {
      const p = Math.min((now - start) / 320, 1);
      const rgb = from.map((v, i) => Math.round(v + (to[i] - v) * p));
      current = "rgb(" + rgb.join(",") + ")";
      theme.setAttribute("content", current);
      if (p < 1) frame = requestAnimationFrame(step);
      else frame = 0;
    };
    frame = requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          fadeTo(entry.target.getAttribute("data-theme-color"));
        }
      });
    },
    { threshold: 0.42 }
  );

  sections.forEach((s) => observer.observe(s));
}

function initScrollProgressAndParallax() {
  const bar = document.getElementById("scrollBar");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const parallaxLayers = document.querySelectorAll(".parallax-layer");
  let ticking = false;

  const update = () => {
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (bar) {
      bar.style.width = ((scrollTop / maxScroll) * 100).toFixed(2) + "%";
    }

    if (!reduced && window.innerWidth > 975) {
      const vh = window.innerHeight;
      parallaxLayers.forEach((layer) => {
        const rect = layer.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;
        const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
        const offset = Math.max(-28, Math.min(28, progress * -30));
        layer.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    } else {
      parallaxLayers.forEach((layer) => {
        layer.style.transform = "";
      });
    }
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}

function initCardFloatAndTilt() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Give each showcase an independent parallax layer (zero conflict with reveal / float / tilt)
  document.querySelectorAll(".showcase").forEach((showcase) => {
    if (!showcase.querySelector(".parallax-layer")) {
      const pLayer = document.createElement("div");
      pLayer.className = "parallax-layer";
      while (showcase.firstChild) {
        pLayer.appendChild(showcase.firstChild);
      }
      showcase.appendChild(pLayer);
    }
  });

  const cards = document.querySelectorAll(".showcase .card");

  cards.forEach((card) => {
    if (!card.parentElement.classList.contains("card-float")) {
      const floatWrap = document.createElement("div");
      floatWrap.className = "card-float";
      card.parentNode.insertBefore(floatWrap, card);
      floatWrap.appendChild(card);
    }

    if (reduced) return;

    card.addEventListener("pointermove", (e) => {
      if (window.innerWidth <= 975) return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(1000px) rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translateY(-6px) scale(1.015)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

function initScrollReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;

  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  // Re-triggerable reveal: plays every time an element enters/leaves the viewport
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        } else {
          entry.target.classList.remove("is-visible");
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -4% 0px",
    }
  );

  els.forEach((el) => io.observe(el));

  // Replay Hero choreography every time viewer scrolls back to the top
  const hero = document.getElementById("top");
  if (hero) {
    let wasAway = false;
    const heroIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            wasAway = true;
          } else if (wasAway) {
            wasAway = false;
            const animated = hero.querySelectorAll(".hero-lead, h1, .hero-sub, .links-row");
            animated.forEach((node) => {
              node.style.animation = "none";
              void node.offsetWidth; // force reflow to replay CSS animation
              node.style.animation = "";
            });
          }
        });
      },
      { threshold: 0.2 }
    );
    heroIo.observe(hero);
  }
}

function initMediaTabs() {
  document.querySelectorAll("[data-media-group]").forEach((group) => {
    const buttons = group.querySelectorAll(".media-tab");
    const panels = group.querySelectorAll(".card-panel");

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-target");
        buttons.forEach((b) => b.classList.toggle("is-active", b === btn));
        panels.forEach((p) => {
          const match = p.getAttribute("data-panel") === key;
          p.classList.toggle("is-active", match);
          const vid = p.querySelector("video");
          if (vid) {
            if (match) vid.play().catch(() => {});
            else vid.pause();
          }
        });
      });
    });
  });
}

function showToast(msg) {
  const toast = document.getElementById("easterToast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("popin");
  window.clearTimeout(window.__toastTimer);
  window.__toastTimer = window.setTimeout(() => {
    toast.classList.remove("popin");
  }, 2600);
}

function initCopyEmail() {
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const email = btn.getAttribute("data-copy-email");
      try {
        await navigator.clipboard.writeText(email);
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = email;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast("Copied " + email);
    });
  });
}

function initEasterEgg() {
  const messages = [
    "Fun fact: Prompt Firewall runs under 150 MB RAM.",
    "Yes, I actually implemented backprop in pure Python.",
    "Zero human photos were harmed making this site.",
    "Built with Eleventy + breathing SVG waves.",
  ];
  let idx = 0;

  document.querySelectorAll("[data-easter]").forEach((el) => {
    el.addEventListener("click", () => {
      showToast(messages[idx % messages.length]);
      idx += 1;
    });
  });
}

function initSilentVideos() {
  document.querySelectorAll("video").forEach((vid) => {
    vid.muted = true;
    vid.defaultMuted = true;
    vid.volume = 0;
    vid.addEventListener("volumechange", () => {
      if (!vid.muted || vid.volume !== 0) {
        vid.muted = true;
        vid.volume = 0;
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initThemeColorObserver();
  initCardFloatAndTilt();
  initScrollReveal();
  initScrollProgressAndParallax();
  initMediaTabs();
  initSilentVideos();
  initCopyEmail();
  initEasterEgg();
});
