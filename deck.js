const slides = Array.from(document.querySelectorAll(".slide"));
const appEl = document.querySelector(".deck-app");
const prevBtn = document.querySelector("[data-deck-prev]");
const nextBtn = document.querySelector("[data-deck-next]");
const fullscreenBtn = document.querySelector("[data-deck-fullscreen]");
const printBtn = document.querySelector("[data-deck-print]");
const selectEl = document.querySelector("[data-deck-select]");
const counterEl = document.querySelector("[data-deck-counter]");
const statusEl = document.querySelector("[data-deck-status]");
const stageEl = document.querySelector(".deck-stage");

const SLIDE_WIDTH = 1280;
const SLIDE_HEIGHT = 720;

let activeIndex = 0;

function padNumber(value) {
  return String(value).padStart(2, "0");
}

function isFullscreenActive() {
  return Boolean(document.fullscreenElement);
}

function parseSlideFromHash() {
  const match = /^#slide-(\d+)$/.exec(window.location.hash);
  if (!match) return 0;
  const parsed = Number(match[1]) - 1;
  if (!Number.isInteger(parsed) || parsed < 0 || parsed >= slides.length) {
    return 0;
  }
  return parsed;
}

function updateScale() {
  if (!stageEl) return;
  const styles = window.getComputedStyle(stageEl);
  const padX =
    parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
  const padY =
    parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
  const availW = Math.max(240, stageEl.clientWidth - padX);
  const availH = Math.max(180, stageEl.clientHeight - padY);
  const maxScale = isFullscreenActive() ? 4 : 1.25;
  const scale = Math.min(availW / SLIDE_WIDTH, availH / SLIDE_HEIGHT, maxScale);
  document.documentElement.style.setProperty("--slide-scale", scale.toFixed(4));
}

function syncFullscreenUi() {
  const active = isFullscreenActive();
  appEl?.classList.toggle("is-fullscreen", active);
  if (fullscreenBtn) {
    fullscreenBtn.setAttribute("aria-pressed", String(active));
    fullscreenBtn.textContent = active ? "Keluar layar penuh" : "Layar penuh";
  }
  requestAnimationFrame(updateScale);
}

async function toggleFullscreen() {
  if (!appEl || !document.fullscreenEnabled) return;
  try {
    if (isFullscreenActive()) {
      await document.exitFullscreen();
    } else {
      await appEl.requestFullscreen();
    }
  } catch {
    if (statusEl) {
      statusEl.textContent = "Mode layar penuh tidak diizinkan oleh peramban.";
    }
  }
}

function renderDeck(syncHash = true) {
  slides.forEach((slide, index) => {
    const active = index === activeIndex;
    slide.classList.toggle("is-active", active);
    slide.setAttribute("aria-hidden", active ? "false" : "true");
  });

  if (prevBtn) prevBtn.disabled = activeIndex === 0;
  if (nextBtn) nextBtn.disabled = activeIndex === slides.length - 1;
  if (counterEl) {
    counterEl.textContent = `${padNumber(activeIndex + 1)} / ${padNumber(slides.length)}`;
  }
  if (selectEl) {
    selectEl.value = String(activeIndex);
  }

  const activeTitle =
    slides[activeIndex]?.dataset.slideTitle ?? `Slide ${activeIndex + 1}`;
  if (statusEl) {
    statusEl.textContent = `Slide ${activeIndex + 1} dari ${slides.length}: ${activeTitle}`;
  }

  if (syncHash) {
    const targetHash = `#slide-${activeIndex + 1}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, "", targetHash);
    }
  }
}

function goToSlide(index, syncHash = true) {
  const clamped = Math.max(0, Math.min(slides.length - 1, index));
  activeIndex = clamped;
  renderDeck(syncHash);
}

if (selectEl) {
  slides.forEach((slide, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${padNumber(index + 1)}. ${slide.dataset.slideTitle || "Slide"}`;
    selectEl.appendChild(option);
  });

  selectEl.addEventListener("change", () => {
    goToSlide(Number(selectEl.value));
  });
}

if (fullscreenBtn && !document.fullscreenEnabled) {
  fullscreenBtn.hidden = true;
}

prevBtn?.addEventListener("click", () => goToSlide(activeIndex - 1));
nextBtn?.addEventListener("click", () => goToSlide(activeIndex + 1));
fullscreenBtn?.addEventListener("click", () => {
  void toggleFullscreen();
});
printBtn?.addEventListener("click", () => window.print());

window.addEventListener("keydown", (event) => {
  if (
    event.target instanceof HTMLSelectElement ||
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLTextAreaElement
  ) {
    return;
  }

  if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
    event.preventDefault();
    goToSlide(activeIndex + 1);
  } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
    event.preventDefault();
    goToSlide(activeIndex - 1);
  } else if (event.key === "Home") {
    event.preventDefault();
    goToSlide(0);
  } else if (event.key === "End") {
    event.preventDefault();
    goToSlide(slides.length - 1);
  } else if (event.key === "f" || event.key === "F") {
    event.preventDefault();
    void toggleFullscreen();
  }
});

document.addEventListener("fullscreenchange", syncFullscreenUi);

window.addEventListener("hashchange", () => {
  goToSlide(parseSlideFromHash(), false);
});

window.addEventListener("resize", updateScale);

activeIndex = parseSlideFromHash();
updateScale();
syncFullscreenUi();
renderDeck(false);
