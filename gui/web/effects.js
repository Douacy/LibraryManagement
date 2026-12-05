// effects.js — decoration only (sparkles). No library logic here.

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- 1. Light golden sparkles drifting in the background ----------
(function backgroundSparkles() {
  const canvas = document.getElementById("sparkles");
  const context = canvas.getContext("2d");
  if (!context) return;

  let width, height, sparkles;
  let previousTime = null;

  function newSparkle(visible) {
    return {
      x: Math.random() * width,
      y: visible ? Math.random() * height : height + 10,
      size: 0.7 + Math.random() * 2.4,
      speed: 5 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
    };
  }

  function drawSparkles(time) {
    const elapsed = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#ffe19a";
    context.shadowColor = "#ffcf76";
    sparkles.forEach((star, index) => {
      const { x, y, size, phase } = star;
      const twinkle = (1 + Math.sin(time / 1600 + phase)) / 2;
      context.globalAlpha = 0.16 + twinkle * 0.45;
      context.beginPath();
      if (size < 1.65) {
        context.arc(x, y, size, 0, Math.PI * 2);
      } else {
        const tip = size * 2.2;
        context.moveTo(x, y - tip);
        context.quadraticCurveTo(x, y, x + tip, y);
        context.quadraticCurveTo(x, y, x, y + tip);
        context.quadraticCurveTo(x, y, x - tip, y);
        context.quadraticCurveTo(x, y, x, y - tip);
      }
      context.fill();

      star.y -= star.speed * elapsed;
      star.x += Math.sin(time / 2400 + phase) * 6 * elapsed;
      if (star.y < -10) sparkles[index] = newSparkle(false);
      if (star.x < -10) star.x = width + 10;
      else if (star.x > width + 10) star.x = -10;
    });
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.shadowBlur = 7 * pixelRatio;
    const count = Math.max(22, Math.min(60, Math.round(width * height / 22000)));
    sparkles = Array.from({ length: count }, () => newSparkle(true));
    if (REDUCED_MOTION) drawSparkles(0);
  }

  function animate(time) {
    drawSparkles(time);
    requestAnimationFrame(animate);
  }

  resize();
  window.addEventListener("resize", resize);
  if (!REDUCED_MOTION) requestAnimationFrame(animate);
})();

// ---------- 2. Sparkle burst (buttons on click) ----------
function sparkleBurst(x, y, color = "#ffd77a", count = 8) {
  if (REDUCED_MOTION) return;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.textContent = "✦";
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const distance = 22 + Math.random() * 26;
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.color = color;
    spark.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    spark.style.fontSize = `${8 + Math.random() * 8}px`;
    document.body.append(spark);
    spark.addEventListener("animationend", () => spark.remove());
  }
}

// Every button shimmers and bursts when clicked
document.addEventListener("click", event => {
  const button = event.target.closest(".btn, .chip, .nav-item");
  if (!button) return;
  button.classList.remove("is-clicked");
  void button.offsetWidth;            // restart the CSS animation
  button.classList.add("is-clicked");
  sparkleBurst(event.clientX, event.clientY);
});

// Delay the opening fade until the first catalogue is ready.
function playFirstHomeEntrance() {
  const key = "golden-library:homepage-seen";
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // When storage is unavailable, skip an effect that would replay on every load.
    return;
  }
  if (REDUCED_MOTION) return;

  const veil = document.createElement("div");
  veil.className = "home-entrance";
  veil.setAttribute("aria-hidden", "true");
  document.body.append(veil);
  const reveal = veil.animate([{ opacity: 0.9 }, { opacity: 0 }], {
    duration: 760,
    easing: "ease-out",
  });
  reveal.onfinish = () => veil.remove();
}
