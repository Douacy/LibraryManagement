// app.js — what happens when you click things in the GUI.
//
// This file does NOT decide any library rule. It only:
//   1. asks the C++ program for data   (fetch "/api/...")
//   2. draws what it receives          (render...)
//   3. sends your clicks back to C++   (borrow, return, remove, journal, save...)
// Every OK / ERROR message, and the evaluation average, comes from the C++ classes.

const CLOTH_COLOURS = ["#5a1f22", "#1f3d2e", "#1c2a4a", "#3d2140", "#183d3d", "#4a2f1a", "#2b2b45", "#4d3a12"];
const IMAGE_EXTENSIONS = ["jpg", "png", "webp", "gif"];
let catalogue = { paper: [], ebooks: [] };
let options = { genres: [], criteria: [] };
let view = "all";                 // "all", "wishlist", "finished", or a genre name
let searchMatches = null;
let searchIndex = 0;
let searchRequest = 0;
let selected = null;              // { category, number } open in the panel
let lastBorrowed = null;
let draftStars = 0;               // quick star rating not saved yet
let heroGenre = null;             // genre whose video is currently shown

// ---------- Talking to the C++ program ----------

async function getJson(url) {
  return (await fetch(url)).json();
}

async function postForm(url, fields) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields),
  });
  return response.json();
}

async function refresh() {
  catalogue = await getJson("/api/catalogue");
  render();
  if (selected) openDetail(selected.category, selected.number);
}

// All journal fields of a book, with some of them changed ("overrides").
function journalFields(item, overrides = {}) {
  const entry = { ...item, ...overrides };
  return {
    title: item.title, author: item.author, genre: entry.genre,
    finished: entry.finished ? "1" : "0", wishlist: entry.wishlist ? "1" : "0",
    starRating: entry.starRating, scores: entry.scores.join(","),
    // The server still expects a description when replacing a journal entry.
    // Carry existing text through now that the form no longer edits it.
    description: item.description ?? "", review: entry.review,
  };
}

// ---------- Small helpers ----------

function slug(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Show up to five gold stars with the same half-star threshold as the original shelf.
function ratingStars(rating, interactive = false) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.25;
  return Array.from({ length: 5 }, (_, index) => {
    const state = index < full ? " is-on" : index === full && half ? " is-half" : "";
    const number = index + 1;
    return interactive
      ? `<button type="button" class="star${state}" data-star="${number}" aria-label="${number} star(s)">★</button>`
      : `<span class="star${state}" aria-hidden="true">★</span>`;
  }).join("");
}

function ratingNumber(rating) { return Math.round(rating * 10) / 10; }

function itemsOf(category) { return category === "paper" ? catalogue.paper : catalogue.ebooks; }
function findItem(category, number) { return itemsOf(category).find(item => item.number === number); }
function allItems() {
  return [...catalogue.paper.map(item => ["paper", item]), ...catalogue.ebooks.map(item => ["ebook", item])];
}
function themeOf(genre) { return (GENRE_STYLE[genre] || {}).color || "#e7b95c"; }

// ---------- Covers ----------

function makeCover(item, { number = false, stamp = false, isNew = false, onImageReady } = {}) {
  let hash = 0;
  for (const letter of item.title) hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
  const cover = document.createElement("div");
  cover.className = "cover";
  cover.style.setProperty("--cloth", CLOTH_COLOURS[hash % CLOTH_COLOURS.length]);
  cover.innerHTML = `
    <div class="cover-made"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.author)}</span></div>
    ${number ? `<span class="number">#${item.number}</span>` : ""}
    ${item.finished ? '<img class="finished-ribbon" src="finished-ribbon.webp" alt="Finished">' : ""}
    ${stamp && item.status === "Borrowed" ? `<span class="stamp${isNew ? " is-new" : ""}">Borrowed</span>` : ""}`;
  tryRealCover(cover, item.title, 0, onImageReady);
  return cover;
}

// If covers/<title>.jpg (or .png/.webp/.gif) exists, show it instead of the cloth cover.
function tryRealCover(cover, title, index, onImageReady) {
  if (index >= IMAGE_EXTENSIONS.length) return;
  const image = new Image();
  image.alt = "";
  image.onload = () => {
    cover.querySelector(".cover-made")?.remove();
    cover.prepend(image);
    if (onImageReady) onImageReady(image.src, cover);
  };
  image.onerror = () => tryRealCover(cover, title, index + 1, onImageReady);
  image.src = `/covers/${slug(title)}.${IMAGE_EXTENSIONS[index]}`;
}

// ---------- Drawing the page ----------

function isInView(item) {
  if (view === "all") return true;
  if (view === "wishlist") return item.wishlist;
  if (view === "finished") return item.finished;
  return item.genre === view;
}

function isDimmed(item, category) {
  return searchMatches !== null && !searchMatches[category === "paper" ? "paper" : "ebooks"].includes(item.number);
}

function bookCard(item, category) {
  const card = document.createElement("li");
  card.className = "book" + (isDimmed(item, category) ? " is-dimmed" : "");
  card.dataset.category = category;
  card.dataset.number = String(item.number);
  const button = document.createElement("button");
  button.className = "book-button";
  const rated = item.answered > 0 || item.finalRating > 0;
  const ratingLabel = rated ? `, rated ${ratingNumber(item.finalRating)} out of 5` : "";
  button.setAttribute("aria-label", `${item.title} by ${item.author}, ${item.status}${item.finished ? ", finished" : ""}${ratingLabel}`);
  button.append(makeCover(item, { number: true, stamp: true,
                                  isNew: lastBorrowed === `${category}-${item.number}` }));
  button.insertAdjacentHTML("beforeend", `
    <span class="book-title">${escapeHtml(item.title)}</span>
    <span class="book-author">${escapeHtml(item.author)}</span>
    ${rated ? `<span class="book-rating">${ratingStars(item.finalRating)} <span>${ratingNumber(item.finalRating)}</span></span>` : ""}`);
  button.addEventListener("click", () => openDetail(category, item.number));
  card.append(button);
  return card;
}

function renderShelf(listId, countId, category) {
  const list = document.getElementById(listId);
  const items = itemsOf(category).filter(isInView);
  list.replaceChildren();
  list.classList.toggle("has-two-home-rows", items.length > 6);
  list.tabIndex = view === "all" && items.length > 1 ? 0 : -1;
  document.getElementById(countId).textContent = `(${items.length})`;
  if (items.length === 0) {
    list.innerHTML = `<li class="empty-shelf">No ${category === "paper" ? "paper books" : "e-books"} here yet.</li>`;
    return;
  }
  items.forEach(item => list.append(bookCard(item, category)));
}

function renderBorrowed() {
  const section = document.getElementById("borrowed-section");
  section.hidden = view !== "all";
  const strip = document.getElementById("borrowed-strip");
  strip.replaceChildren();
  const borrowed = allItems().filter(([, item]) => item.status === "Borrowed");
  if (borrowed.length === 0) {
    strip.innerHTML = `<li class="strip-empty">Every book is on its shelf.</li>`;
    return;
  }
  borrowed.forEach(([category, item]) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.className = "book-button mini-card";
    button.append(makeCover(item));               // no stamp here: this strip already means "borrowed"
    button.insertAdjacentHTML("beforeend",
      `<span><strong>${escapeHtml(item.title)}</strong><span>${category === "paper" ? "Paper" : "E-book"} #${item.number}</span></span>`);
    button.addEventListener("click", () => openDetail(category, item.number));
    li.append(button);
    strip.append(li);
  });
}

function renderSidebar() {
  const items = allItems().map(([, item]) => item);
  const borrowed = items.filter(item => item.status === "Borrowed").length;
  const finished = items.filter(item => item.finished).length;
  document.getElementById("stats").innerHTML = `
    <div><dt>Books</dt><dd>${items.length}</dd></div>
    <div class="is-borrowed"><dt>Borrowed</dt><dd>${borrowed}</dd></div>
    <div class="is-done"><dt>Finished</dt><dd>${finished}</dd></div>`;
  const list = document.getElementById("genre-list");
  if (!list.hasChildNodes()) {
    options.genres.forEach(genre => {
      const button = document.createElement("button");
      button.className = "nav-item";
      button.dataset.view = genre;
      button.style.setProperty("--nav-tint", themeOf(genre));
      button.innerHTML = `<span class="nav-emoji" aria-hidden="true">${GENRE_EMOJI[genre] || "📖"}</span>${escapeHtml(genre)}`;
      button.addEventListener("click", () => setView(genre));
      list.append(button);
    });
  }
  document.querySelectorAll("[data-view]").forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}

function renderGenrePage() {
  const page = document.getElementById("genre-page");
  const genre = GENRE_STYLE[view];
  const isGenre = Boolean(genre);
  page.hidden = !isGenre;
  const theme = themeOf(view);
  document.body.style.setProperty("--theme", theme);
  document.body.classList.toggle("has-genre", isGenre);
  document.body.style.setProperty("--wash-opacity", genre?.washOpacity ?? 0.16);
  document.body.classList.toggle("has-colored-shelves", isGenre && !["Classics", "Educational", "Fiction", "History"].includes(view));
  const wash = genre?.wash || ["transparent", "transparent", theme];
  ["--wash-mid", "--wash-low", "--wash-end"].forEach((property, index) => {
    document.body.style.setProperty(property, wash[index]);
  });
  document.body.classList.toggle("is-home", view === "all");
  const title = document.getElementById("view-title");
  title.hidden = view !== "wishlist" && view !== "finished";
  title.textContent = view === "wishlist" ? "♡ My wishlist" : "Books I finished";
  if (!isGenre) {
    heroGenre = null;
    const hero = document.getElementById("genre-hero");
    const video = hero.querySelector("video");
    if (video) { video.onerror = null; video.pause(); video.removeAttribute("src"); video.load(); }
    hero.replaceChildren();
    return;
  }
  if (heroGenre === view) return;     // keep the video playing on refresh
  heroGenre = view;

  const name = slug(view);
  const requestedGenre = view;
  const hero = document.getElementById("genre-hero");
  // Videos take priority, so a leftover GIF cannot hide a replaced MP4.
  // The version tag also avoids reusing artwork cached by the previous interface.
  const mediaUrl = filename => `/assets/genres/${filename}?v=golden-3`;
  const still = () => {
    if (heroGenre !== requestedGenre) return;
    const image = new Image();
    image.alt = "";
    image.onerror = () => image.remove();
    image.src = mediaUrl(`${name}-1.jpg`);
    hero.replaceChildren(image);
  };
  const useGif = () => {
    if (heroGenre !== requestedGenre) return;
    const image = new Image();
    image.alt = "";
    image.onerror = still;
    image.src = mediaUrl(`${name}.gif`);
    hero.replaceChildren(image);
  };
  const useVideo = (filename, next) => {
    if (heroGenre !== requestedGenre) return;
    const video = document.createElement("video");
    Object.assign(video, { autoplay: true, muted: true, loop: true, playsInline: true });
    video.onerror = next;
    video.src = mediaUrl(filename);
    hero.replaceChildren(video);
  };
  useVideo(`${name}.mp4`, view === "Classics"
    ? () => useVideo("classic.mp4", useGif) : useGif);
  document.getElementById("genre-title").innerHTML = `${genreIcon(view)}<span>${escapeHtml(view)}</span>`;
  const description = document.getElementById("genre-description");
  description.replaceChildren();
  // Alternate plain text and complete parenthetical phrases, including nested parentheses.
  const text = GENRE_STYLE[view].text;
  let depth = 0;
  let start = 0;
  let phraseStart = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === "(") {
      if (depth === 0) phraseStart = index;
      depth += 1;
    } else if (text[index] === ")" && depth > 0) {
      depth -= 1;
      if (depth === 0) {
        const phrase = document.createElement("strong");
        phrase.className = "genre-example";
        phrase.textContent = text.slice(phraseStart, index + 1);
        description.append(text.slice(start, phraseStart), phrase);
        start = index + 1;
      }
    }
  }
  description.append(text.slice(start));
  const stills = document.getElementById("genre-stills");
  // Each image sits in a "tile" so a clear glass layer (CSS ::after) can lie on top of it.
  stills.innerHTML = [1, 2, 3, 4].map(n =>
    `<span class="genre-tile"><img src="/assets/genres/${name}-${n}.jpg" alt="" onerror="this.parentNode.remove()"></span>`).join("");
}

function render() {
  renderSidebar();
  renderGenrePage();
  renderBorrowed();
  renderShelf("paper-list", "paper-count", "paper");
  renderShelf("ebook-list", "ebook-count", "ebook");
  lastBorrowed = null;
}

function setView(newView) {
  view = newView;
  if (!GENRE_STYLE[view]) heroGenre = null;
  render();
  window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
}
document.querySelectorAll("[data-view]").forEach(button =>
  button.addEventListener("click", () => setView(button.dataset.view)));

// ---------- Messages ----------

let toastTimer;
function showMessage(result) {
  const toast = document.getElementById("toast");
  toast.textContent = result.message;
  toast.classList.toggle("is-error", !result.ok);
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3800);
}

// ---------- Book detail panel ----------

const detail = document.getElementById("detail");

function fillSelect(select, values, current, emptyLabel) {
  select.replaceChildren(new Option(emptyLabel, ""));
  values.forEach(value => {
    const emoji = GENRE_EMOJI[value];
    const label = emoji ? `${emoji}  ${value}` : value;
    select.add(new Option(label, value, false, value === current));
  });
}

function renderRating(item) {
  const area = document.getElementById("rating-area");
  if (item.answered > 0) {
    area.innerHTML = `
      <div class="star-row" role="img" aria-label="Rating ${ratingNumber(item.finalRating)} out of 5">
        ${ratingStars(item.finalRating)}<span class="rating-number">${ratingNumber(item.finalRating)}</span>
      </div>
      <p class="rating-note">Average of ${item.answered} evaluation answer(s). It replaces the quick stars.</p>
      <div class="rating-buttons">
        <button type="button" class="btn" id="redo-eval">Redo evaluation</button>
        <button type="button" class="btn btn-danger" id="clear-eval">Remove evaluation</button>
      </div>`;
    area.querySelector("#redo-eval").addEventListener("click", () => startEvaluation(item));
    area.querySelector("#clear-eval").addEventListener("click", () =>
      saveJournal(item, { scores: Array(options.criteria.length).fill(-1) }));
    return;
  }
  area.innerHTML = `
    <div class="star-row">${ratingStars(draftStars, true)}<span class="rating-number">${draftStars || "Not rated"}</span></div>
    <p class="rating-note">Click a star; click it again for a half star. Or answer the detailed questions.</p>
    <div class="rating-buttons"><button type="button" class="btn" id="start-eval">Advanced evaluation</button></div>`;
  area.querySelectorAll(".star").forEach(star => star.addEventListener("click", () => {
    const n = Number(star.dataset.star);
    draftStars = draftStars === n ? n - 0.5 : n;
    renderRating(item);
  }));
  area.querySelector("#start-eval").addEventListener("click", () => startEvaluation(item));
}

function openDetail(category, number) {
  const item = findItem(category, number);
  if (!item) { closeDetail(); return; }
  const isNewSelection = !selected || selected.category !== category || selected.number !== number;
  selected = { category, number };

  const backdrop = document.getElementById("detail-backdrop-image");
  backdrop.hidden = true;
  backdrop.removeAttribute("src");
  document.getElementById("detail-cover").replaceChildren(makeCover(item, {
    onImageReady: (src, cover) => {
      // Ignore a slow image belonging to a book that was already closed/switched.
      if (!cover.isConnected || selected?.category !== category || selected?.number !== number) return;
      backdrop.src = src;
      backdrop.hidden = false;
    },
  }));
  detail.style.setProperty("--book-tint", themeOf(item.genre));
  document.getElementById("detail-kind").textContent =
    category === "paper" ? `Paper book #${item.number}` : `E-book #${item.number}, ${item.sizeMB} MB`;
  document.getElementById("detail-title").textContent = item.title;
  document.getElementById("detail-author").textContent = `${item.author}, ${item.year}`;
  const status = document.getElementById("detail-status");
  status.textContent = item.status;
  status.className = "detail-status " + (item.status === "Borrowed" ? "is-borrowed" : "is-available");

  const actions = document.getElementById("detail-actions");
  actions.replaceChildren();
  const addAction = (label, className, onClick) => {
    const button = document.createElement("button");
    button.className = "btn " + className;
    button.textContent = label;
    button.addEventListener("click", onClick);
    actions.append(button);
  };
  if (item.status === "Borrowed") addAction("Return", "btn-gold", () => itemAction("return", category, number));
  else addAction("Borrow", "btn-gold", () => itemAction("borrow", category, number));
  if (category === "ebook") addAction("Download", "", () => download(number));
  addAction("Remove", "btn-danger", () => askRemove(item, category));

  document.getElementById("toggle-wishlist").setAttribute("aria-pressed", item.wishlist);
  document.getElementById("toggle-finished").setAttribute("aria-pressed", item.finished);

  if (isNewSelection) {          // refill the form only for another book, so typing is not lost
    fillSelect(document.getElementById("journal-genre"), options.genres, item.genre, "No genre");
    document.getElementById("journal-review").value = item.review;
    document.getElementById("journal-error").textContent = "";
    draftStars = item.starRating;
  }
  renderRating(item);
  detail.hidden = false;
  if (isNewSelection) detail.scrollTop = 0;
}

function closeDetail() { selected = null; detail.hidden = true; }
document.getElementById("close-detail").addEventListener("click", closeDetail);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !detail.hidden && !document.querySelector("dialog[open]")) closeDetail();
});

function currentItem() { return selected && findItem(selected.category, selected.number); }

async function saveJournal(item, overrides) {
  const result = await postForm("/api/journal", journalFields(item, overrides));
  document.getElementById("journal-error").textContent = result.ok ? "" : result.message;
  showMessage(result);
  if (result.ok) await refresh();
  return result.ok;
}

document.getElementById("toggle-wishlist").addEventListener("click", () => {
  const item = currentItem();
  saveJournal(item, { wishlist: !item.wishlist });
});
document.getElementById("toggle-finished").addEventListener("click", () => {
  const item = currentItem();
  saveJournal(item, { finished: !item.finished });
});

document.getElementById("journal-form").addEventListener("submit", event => {
  event.preventDefault();
  saveJournal(currentItem(), {
    genre: document.getElementById("journal-genre").value,
    review: document.getElementById("journal-review").value.replace(/\s*\n\s*/g, " "),
    starRating: draftStars,
  });
});

async function itemAction(action, category, number) {
  const result = await postForm(`/api/${action}`, { category, number });
  if (result.ok && action === "borrow") lastBorrowed = `${category}-${number}`;
  if (result.ok && action === "remove") closeDetail();
  showMessage(result);
  refresh();
}

async function download(number) {
  const result = await postForm("/api/download", { number });
  document.getElementById("download-log").textContent = result.message;
  document.getElementById("download-dialog").showModal();
}
document.getElementById("close-download").addEventListener("click", () =>
  document.getElementById("download-dialog").close());

// ---------- Share preview (simulation only; no external service is contacted) ----------

document.getElementById("share-book").addEventListener("click", () => {
  const item = currentItem();
  if (item) openShare(item);
});

const shareDialog = document.getElementById("share-dialog");
const shareCaption = document.getElementById("share-caption");
const shareCopyStatus = document.getElementById("share-copy-status");
const SHARE_PLATFORMS = [
  ["WhatsApp", "whatsapp.png"], ["Facebook", "facebook.png"],
  ["X", "x.jpg"], ["Pinterest", "pinterest.jpg"],
  ["Reddit", "reddit.png"], ["LinkedIn", "linkedin.png"],
];

function openShare(item) {
  document.getElementById("share-book-title").textContent = item.title;
  document.getElementById("share-book-author").textContent = `by ${item.author}`;
  document.getElementById("share-preview-cover").replaceChildren(makeCover(item));
  shareCaption.textContent = `A story for your next chapter ✨
“${item.title}” by ${item.author}
From The Golden Library`;
  shareCopyStatus.textContent = "";
  document.getElementById("share-status").textContent = "Choose a platform to preview your share.";
  const platforms = document.getElementById("share-platforms");
  platforms.replaceChildren();
  SHARE_PLATFORMS.forEach(([name, filename]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "share-platform";
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `<span class="share-logo"><img src="/assets/social/${filename}" alt=""></span><span>${name}</span>`;
    button.addEventListener("click", () => {
      platforms.querySelectorAll("button").forEach(option => option.setAttribute("aria-pressed", String(option === button)));
      document.getElementById("share-status").textContent = `Your ${name} preview is ready. This is a demo; nothing was sent.`;
    });
    platforms.append(button);
  });
  shareDialog.showModal();
  shareDialog.scrollTop = 0;
}

document.getElementById("share-copy").addEventListener("click", async () => {
  const text = shareCaption.textContent;
  try {
    await navigator.clipboard.writeText(text);
    if (shareDialog.open && shareCaption.textContent === text) shareCopyStatus.textContent = "Copied!";
  } catch {
    if (!shareDialog.open || shareCaption.textContent !== text) return;
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(shareCaption);
    selection.removeAllRanges();
    selection.addRange(range);
    shareCopyStatus.textContent = "Text selected. Use your device’s Copy command.";
  }
});
document.getElementById("close-share").addEventListener("click", () => shareDialog.close());
document.getElementById("share-done").addEventListener("click", () => shareDialog.close());

// ---------- "Are you sure?" before removing ----------

const confirmDialog = document.getElementById("confirm-dialog");
let pendingRemove = null;
function askRemove(item, category) {
  pendingRemove = { category, number: item.number };
  document.getElementById("confirm-text").textContent =
    `“${item.title}” (${category === "paper" ? "paper book" : "e-book"} #${item.number}) will be removed from the library.`;
  confirmDialog.showModal();
}
document.getElementById("confirm-no").addEventListener("click", () => confirmDialog.close());
document.getElementById("confirm-yes").addEventListener("click", () => {
  confirmDialog.close();
  itemAction("remove", pendingRemove.category, pendingRemove.number);
});

// ---------- Advanced evaluation (questionnaire) ----------
// 5 universal questions; answered or skipped, then optional fiction / non-fiction add-ons.
// Cancel is always available and saves nothing.

const evalDialog = document.getElementById("eval-dialog");
const evalBody = document.getElementById("eval-body");
let evaluation = null;     // { item, answers, queue, position, offered }

function startEvaluation(item) {
  evaluation = { item, answers: [...item.scores], queue: [0, 1, 2, 3, 4], position: 0, offered: false };
  renderEvaluation();
  evalDialog.showModal();
}

function cancelEvaluation() { evaluation = null; evalDialog.close(); }
document.getElementById("eval-cancel-top").addEventListener("click", cancelEvaluation);
evalDialog.addEventListener("cancel", () => { evaluation = null; });   // Esc key

function renderEvaluation() {
  const { item, answers, queue, position } = evaluation;
  if (position >= queue.length) {
    if (!evaluation.offered) return renderOffer();
    return finishEvaluation();
  }
  const index = queue[position];
  const isAddOn = index >= 5;
  const scoreButtons = [5, 4, 3, 2, 1, 0].map(value =>
    `<button type="button" class="score${answers[index] === value ? " is-chosen" : ""}"
       style="--score:${SCORE_COLORS[value]}" data-score="${value}">${value}</button>`).join("");
  evalBody.innerHTML = `
    <p class="eval-step">${escapeHtml(item.title)}: ${isAddOn ? "optional question" : `question ${position + 1} of 5`}</p>
    <div class="eval-progress"><span style="width:${(position / queue.length) * 100}%"></span></div>
    <h2>${escapeHtml(options.criteria[index])}</h2>
    <p class="eval-help">${CRITERIA_HELP[index]}</p>
    <div class="scores">${scoreButtons}</div>
    <div class="dialog-actions">
      ${position > 0 ? `<button type="button" class="btn" data-go="back">Back</button>` : ""}
      <button type="button" class="btn" data-go="skip">Skip question</button>
      <button type="button" class="btn" data-go="cancel">Exit without saving</button>
    </div>`;
  evalBody.querySelectorAll(".score").forEach(button => button.addEventListener("click", () => {
    answers[index] = Number(button.dataset.score);
    evaluation.position++;
    renderEvaluation();
  }));
  evalBody.querySelector('[data-go="skip"]').addEventListener("click", () => {
    answers[index] = -1;
    evaluation.position++;
    renderEvaluation();
  });
  evalBody.querySelector('[data-go="back"]')?.addEventListener("click", () => {
    if (evaluation.position === 5 && evaluation.offered) {
      evaluation.queue = [0, 1, 2, 3, 4];
      renderOffer();
    } else {
      evaluation.position--;
      renderEvaluation();
    }
  });
  evalBody.querySelector('[data-go="cancel"]').addEventListener("click", cancelEvaluation);
}

function renderOffer() {
  evaluation.offered = true;
  evalBody.innerHTML = `
    <h2>Go a little further?</h2>
    <p class="eval-help">You have reached the end of the five core questions. You can answer optional questions even if you skipped every core question. Only answered questions count in your average.</p>
    <div class="eval-choices">
      <button type="button" class="btn" data-add="fiction">📖 Fiction add-on: Characters and Plot</button>
      <button type="button" class="btn" data-add="nonfiction">🧠 Non-fiction add-on: Application and Research</button>
      <button type="button" class="btn" data-add="both">Both add-ons</button>
      <button type="button" class="btn btn-gold" data-add="none">Finish now</button>
    </div>
    <div class="dialog-actions">
      <button type="button" class="btn" data-go="back">Back</button>
      <button type="button" class="btn" data-go="cancel">Exit without saving</button>
    </div>`;
  const extra = { fiction: [5, 6], nonfiction: [7, 8], both: [5, 6, 7, 8], none: [] };
  evalBody.querySelectorAll("[data-add]").forEach(button => button.addEventListener("click", () => {
    evaluation.queue = [0, 1, 2, 3, 4, ...extra[button.dataset.add]];
    renderEvaluation();
  }));
  evalBody.querySelector('[data-go="back"]').addEventListener("click", () => {
    evaluation.offered = false;
    evaluation.position = 4;
    renderEvaluation();
  });
  evalBody.querySelector('[data-go="cancel"]').addEventListener("click", cancelEvaluation);
}

async function finishEvaluation() {
  const { item, answers, queue } = evaluation;
  // A new evaluation replaces the old one: questions not asked this time are cleared.
  const scores = answers.map((score, index) => (queue.includes(index) ? score : -1));
  evaluation = null;
  evalDialog.close();
  await saveJournal(item, { scores });
}

// ---------- Add-a-book window ----------

const addDialog = document.getElementById("add-dialog");
const addForm = document.getElementById("add-form");
const addError = document.getElementById("add-error");

document.getElementById("open-add").addEventListener("click", () => {
  addForm.reset();
  addError.textContent = "";
  document.getElementById("size-field").hidden = true;
  fillSelect(document.getElementById("add-genre"), options.genres, GENRE_STYLE[view] ? view : "", "No genre");
  addDialog.showModal();
});
document.getElementById("cancel-add").addEventListener("click", () => addDialog.close());
addForm.querySelectorAll("input[name=type]").forEach(radio => radio.addEventListener("change", () => {
  document.getElementById("size-field").hidden = addForm.elements.type.value !== "ebook";
}));
addForm.addEventListener("submit", async event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(addForm));
  const result = await postForm("/api/add", fields);
  if (!result.ok) { addError.textContent = result.message; return; }
  if (fields.genre) {        // the genre goes to the journal, not to library.txt
    await postForm("/api/journal", {
      title: fields.title, author: fields.author, genre: fields.genre, finished: "0", wishlist: "0",
      starRating: 0, scores: Array(options.criteria.length).fill(-1).join(","), description: "", review: "",
    });
  }
  addDialog.close();
  showMessage(result);
  refresh();
});

// ---------- Search by author (the C++ side does the matching) ----------

const searchInput = document.getElementById("search-input");
const searchResult = document.getElementById("search-result");
const clearButton = document.getElementById("search-clear");

function matchingShelfItems() {
  if (!searchMatches) return [];
  return allItems().filter(([category, item]) => !isDimmed(item, category));
}

function findShelfCard(category, number) {
  return document.querySelector(`.books > .book[data-category="${category}"][data-number="${number}"]`);
}

function revealSearchMatch(index, { prepareOtherShelf = false } = {}) {
  const matches = matchingShelfItems();
  if (!matches.length) return;
  searchIndex = (index + matches.length) % matches.length;
  if (view !== "all") { view = "all"; render(); }
  const [category, item] = matches[searchIndex];
  const card = findShelfCard(category, item.number);
  if (!card) return;
  if (prepareOtherShelf) {
    const other = matches.find(([type]) => type !== category);
    if (other) {
      const otherCard = findShelfCard(other[0], other[1].number);
      if (otherCard) {
        const shelf = otherCard.parentElement;
        const offset = otherCard.getBoundingClientRect().left - shelf.getBoundingClientRect().left;
        shelf.scrollLeft += offset - (shelf.clientWidth - otherCard.clientWidth) / 2;
      }
    }
  }
  document.querySelectorAll(".book.is-search-current").forEach(el => el.classList.remove("is-search-current"));
  card.classList.add("is-search-current");
  document.getElementById("search-position").textContent = `Match ${searchIndex + 1} of ${matches.length}: ${item.title}`;
  card.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "center", inline: "center" });
}

function showSearchNavigation() {
  const matches = matchingShelfItems();
  if (!matches.length) return;
  const controls = document.createElement("span");
  controls.className = "search-navigation";
  const position = document.createElement("span");
  position.id = "search-position";
  controls.append(position);
  const addButton = (text, label, step) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = text;
    button.setAttribute("aria-label", label);
    button.addEventListener("click", () => revealSearchMatch(searchIndex + step));
    controls.append(button);
  };
  if (matches.length > 1) {
    addButton("← Previous", "Previous matching book", -1);
    addButton("Next →", "Next matching book", 1);
  } else {
    addButton("Locate book", "Locate matching book", 0);
  }
  searchResult.append(controls);
}

document.getElementById("search-form").addEventListener("submit", async event => {
  event.preventDefault();
  const author = searchInput.value.trim();
  const exact = document.getElementById("exact-search").checked;
  const request = ++searchRequest;
  if (!author) { clearButton.click(); return; }
  let results;
  try {
    results = await getJson(`/api/search?author=${encodeURIComponent(author)}&mode=${exact ? "exact" : "flexible"}`);
  } catch (error) {
    if (request === searchRequest) searchResult.textContent = "Search could not connect. Please try again.";
    return;
  }
  if (request !== searchRequest) return;
  searchMatches = results;
  searchIndex = 0;
  const found = matchingShelfItems().length;
  searchResult.textContent = found === 0
    ? `No book found for “${author}”${exact ? " (exact match: check spelling and capitals)" : ""}.`
    : `${found} book(s) found for “${author}”${exact ? " (exact match)" : ""}.`;
  clearButton.hidden = false;
  if (found) view = "all";
  render();
  if (found) {
    showSearchNavigation();
    revealSearchMatch(0, { prepareOtherShelf: true });
  }
});
clearButton.addEventListener("click", () => {
  ++searchRequest;
  searchMatches = null;
  searchIndex = 0;
  searchInput.value = "";
  searchResult.textContent = "";
  clearButton.hidden = true;
  render();
});

// ---------- Save / close ----------

document.getElementById("save").addEventListener("click", async () => showMessage(await postForm("/api/save", {})));
document.getElementById("quit").addEventListener("click", async () => {
  const result = await postForm("/api/quit", {});
  showMessage(result);
  if (result.ok) {
    document.querySelector(".app").innerHTML = `<main class="main" style="padding:48px"><h1>Saved. The library is closed.</h1>
      <p>${escapeHtml(result.message)}</p><p>You can close this tab.</p></main>`;
  }
});

// ---------- Start ----------
(async () => {
  options = await getJson("/api/options");
  // Compatibility with the previously compiled Windows server.
  options.genres = options.genres.filter(genre => Object.hasOwn(GENRE_STYLE, genre));
  options.genres.sort((a, b) => a.localeCompare(b, "en"));
  await refresh();
  if (view === "all") playFirstHomeEntrance();
})();
