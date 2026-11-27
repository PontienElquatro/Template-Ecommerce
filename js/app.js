// =========================================================
// SHOPEASE — Application v5 (animations + UX premium)
// =========================================================

import { PRODUCTS, CONFIG } from "./products.js";

/* ---------- HELPERS ---------- */
const $  = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const FMT = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- ICÔNES SVG ---------- */
const ICONS = {
  heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/></svg>`,
  bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 3h2l2.4 12.2a1.8 1.8 0 0 0 1.8 1.5h8.5a1.8 1.8 0 0 0 1.8-1.4L21 7H6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-11"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v5M12 16.5v.5"/></svg>`,
};

/* ---------- ÉTAT ---------- */
let cart = JSON.parse(localStorage.getItem(CONFIG.STORAGE_CART) || "[]");
let wishlist = JSON.parse(localStorage.getItem(CONFIG.STORAGE_WISH) || "[]");
const filters = { search: "", category: "all", maxPrice: 300, sort: "default" };

const saveCart = () => localStorage.setItem(CONFIG.STORAGE_CART, JSON.stringify(cart));
const saveWish = () => localStorage.setItem(CONFIG.STORAGE_WISH, JSON.stringify(wishlist));
const getQty   = (id) => cart.find((it) => it.id === id)?.qty ?? 0;
const isFav    = (id) => wishlist.includes(id);

/* =========================================================
   1. SCROLL PROGRESS + STICKY HEADER
   ========================================================= */
const scrollProgress = $("#scrollProgress");
const headerEl = $("#header");

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const h = document.documentElement;
    const scrolled = h.scrollTop;
    const max = h.scrollHeight - h.clientHeight;
    scrollProgress.style.width = (max > 0 ? (scrolled / max) * 100 : 0) + "%";
    headerEl.classList.toggle("is-scrolled", scrolled > 10);
    ticking = false;
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* =========================================================
   2. REVEAL ON SCROLL
   ========================================================= */
function initReveal() {
  const els = $$("[data-reveal]");
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-revealed"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
  );
  els.forEach((el) => io.observe(el));
}

/* =========================================================
   3. HERO SLIDER
   ========================================================= */
function initHeroSlider() {
  const slides = $$(".hero__slide");
  const dots = $$(".hero__dot");
  if (!slides.length) return;

  let index = 0;
  let timer = null;
  const INTERVAL = 6000;
  let paused = false;

  function go(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("is-active", i === index));
    dots.forEach((d, i) => d.classList.toggle("is-active", i === index));
  }

  function start() {
    if (prefersReducedMotion()) return;
    stop();
    timer = setInterval(() => { if (!paused) go(index + 1); }, INTERVAL);
  }
  function stop() { if (timer) clearInterval(timer); timer = null; }

  dots.forEach((d) =>
    d.addEventListener("click", () => { go(+d.dataset.slide); start(); })
  );
  $("#heroNext")?.addEventListener("click", () => { go(index + 1); start(); });
  $("#heroPrev")?.addEventListener("click", () => { go(index - 1); start(); });

  const slider = $("#heroSlider");
  slider?.addEventListener("mouseenter", () => { paused = true; });
  slider?.addEventListener("mouseleave", () => { paused = false; });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else start();
  });

  start();
}

/* =========================================================
   4. MAGNETIC BUTTONS (désactivé en mobile & reduced motion)
   ========================================================= */
function initMagnetic() {
  if (prefersReducedMotion() || window.matchMedia("(hover: none)").matches) return;
  $$("[data-magnetic]").forEach((btn) => {
    const strength = 8;
    btn.addEventListener("mousemove", (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      const mx = (x / r.width) * strength;
      const my = (y / r.height) * strength;
      btn.style.setProperty("--mx", mx.toFixed(2) + "px");
      btn.style.setProperty("--my", my.toFixed(2) + "px");
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.setProperty("--mx", "0px");
      btn.style.setProperty("--my", "0px");
    });
  });
}

/* =========================================================
   5. GRILLE PRODUITS
   ========================================================= */
const grid         = $("#productGrid");
const emptyState   = $("#emptyState");
const resultsCount = $("#resultsCount");

function getFiltered() {
  let list = PRODUCTS.filter((p) => {
    const matchSearch = (p.name + " " + p.category)
      .toLowerCase()
      .includes(filters.search.toLowerCase());
    const matchCat   = filters.category === "all" || p.category === filters.category;
    const matchPrice = p.price <= filters.maxPrice;
    return matchSearch && matchCat && matchPrice;
  });
  switch (filters.sort) {
    case "price-asc":   list.sort((a, b) => a.price - b.price); break;
    case "price-desc":  list.sort((a, b) => b.price - a.price); break;
    case "rating-desc": list.sort((a, b) => b.rating - a.rating); break;
  }
  return list;
}

function starsHTML(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  let html = "";
  for (let i = 0; i < 5; i++) {
    if (i < full) html += "★";
    else if (i === full && half) html += "⯨";
    else html += "☆";
  }
  return html;
}

function renderGrid() {
  const list = getFiltered();
  resultsCount.textContent = `${list.length} produit${list.length > 1 ? "s" : ""}`;
  emptyState.hidden = list.length > 0;

  grid.innerHTML = list.map((p) => {
    const discount = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    const badges = [];
    if (p.badge === "promo") badges.push(`<span class="badge badge--promo">−${discount}%</span>`);
    if (p.badge === "new")   badges.push(`<span class="badge badge--new">Nouveau</span>`);
    if (p.badge === "best")  badges.push(`<span class="badge badge--best">Best-seller</span>`);
    if (p.stock < 10)        badges.push(`<span class="badge badge--low">Plus que ${p.stock}</span>`);

    return `
      <article class="product-card" data-id="${p.id}">
        <div class="product-card__media">
          <img src="${p.img}" alt="${p.name}" loading="lazy" />
          <div class="product-card__badges">${badges.join("")}</div>
          <button class="fav-btn ${isFav(p.id) ? "is-active" : ""}" data-fav="${p.id}" aria-label="Ajouter aux favoris">${ICONS.heart}</button>
        </div>
        <div class="product-card__body">
          <span class="product-card__cat">${p.category}</span>
          <h3 class="product-card__title">${p.name}</h3>
          <div class="product-card__rating">
            <span class="product-card__stars">${starsHTML(p.rating)}</span>
            <span>(${p.reviews})</span>
          </div>
          <div class="product-card__price-row">
            <span class="product-card__price">${FMT.format(p.price)}</span>
            ${p.oldPrice ? `<span class="product-card__old-price">${FMT.format(p.oldPrice)}</span>` : ""}
            ${discount ? `<span class="product-card__discount">−${discount}%</span>` : ""}
          </div>
          <button class="btn-add" data-add="${p.id}">${ICONS.bag} Ajouter</button>
        </div>
      </article>
    `;
  }).join("");

  // Stagger au prochain frame
  grid.classList.remove("is-refiltering");
  void grid.offsetWidth;
  grid.classList.add("is-refiltering");
}

grid.addEventListener("click", (e) => {
  const addBtn = e.target.closest("[data-add]");
  if (addBtn) { e.stopPropagation(); addToCart(+addBtn.dataset.add); return; }
  const favBtn = e.target.closest("[data-fav]");
  if (favBtn) { e.stopPropagation(); toggleFav(+favBtn.dataset.fav); return; }
  const card = e.target.closest(".product-card");
  if (card) openDetail(+card.dataset.id);
});

/* =========================================================
   6. FAVORIS
   ========================================================= */
const wishCount = $("#wishCount");

function updateWishBadge() {
  wishCount.textContent = wishlist.length;
  wishCount.hidden = wishlist.length === 0;
  pulseBadge(wishCount);
}

function toggleFav(id) {
  if (isFav(id)) {
    wishlist = wishlist.filter((x) => x !== id);
    toast("Retiré des favoris", "info");
  } else {
    wishlist.push(id);
    toast("Ajouté aux favoris", "success");
  }
  saveWish();
  updateWishBadge();
  renderGrid();
}

$("#wishlistBtn").addEventListener("click", () => {
  if (wishlist.length === 0) {
    toast("Aucun favori pour le moment", "danger");
    return;
  }
  toast(`${wishlist.length} favori${wishlist.length > 1 ? "s" : ""} enregistré${wishlist.length > 1 ? "s" : ""}`, "success");
});

/* =========================================================
   7. FILTRES
   ========================================================= */
$("#search").addEventListener("input", (e) => {
  filters.search = e.target.value; renderGrid();
});
$("#category").addEventListener("change", (e) => {
  filters.category = e.target.value; renderGrid();
});
$("#searchCat").addEventListener("change", (e) => {
  filters.category = e.target.value;
  $("#category").value = e.target.value;
  renderGrid();
});
$("#priceRange").addEventListener("input", (e) => {
  filters.maxPrice = +e.target.value;
  $("#priceLabel").textContent = `${e.target.value}\u00A0€`;
  renderGrid();
});

$$(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    $$(".tab").forEach((t) => t.classList.remove("is-active"));
    tab.classList.add("is-active");
    filters.sort = tab.dataset.sort;
    renderGrid();
  });
});

$$("[data-cat]").forEach((el) => {
  el.addEventListener("click", (e) => {
    e.preventDefault();
    const cat = el.dataset.cat;
    filters.category = cat;
    $("#category").value = cat;
    $("#searchCat").value = cat;
    document.getElementById("products").scrollIntoView({ behavior: "smooth" });
    renderGrid();
  });
});

/* =========================================================
   8. PANIER
   ========================================================= */
const cartDrawer       = $("#cartDrawer");
const overlay          = $("#overlay");
const cartItemsEl      = $("#cartItems");
const cartEmptyEl      = $("#cartEmpty");
const cartFootEl       = $("#cartFoot");
const cartCount        = $("#cartCount");
const shippingProgress = $("#shippingProgress");

function pulseBadge(el) {
  if (!el || el.hidden) return;
  el.classList.remove("is-pulsing");
  void el.offsetWidth;
  el.classList.add("is-pulsing");
}

function openCart() {
  cartDrawer.classList.add("is-open");
  cartDrawer.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-visible");
  document.body.style.overflow = "hidden";
}
function closeCart() {
  cartDrawer.classList.remove("is-open");
  cartDrawer.setAttribute("aria-hidden", "true");
  overlay.classList.remove("is-visible");
  document.body.style.overflow = "";
}

$("#cartBtn").addEventListener("click", openCart);
$("#closeCart").addEventListener("click", closeCart);
$("#continueShopping").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);

function addToCart(id, qty = 1) {
  const existing = cart.find((it) => it.id === id);
  if (existing) existing.qty += qty;
  else cart.push({ id, qty });
  saveCart();
  renderCart();
  pulseBadge(cartCount);
  toast("Ajouté au panier", "success");
}

function setQty(id, qty) {
  const item = cart.find((it) => it.id === id);
  if (!item) return;
  item.qty = qty;
  saveCart();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter((it) => it.id !== id);
  saveCart();
  renderCart();
}

function getTotals() {
  const subtotal = cart.reduce((sum, it) => {
    const p = PRODUCTS.find((x) => x.id === it.id);
    return sum + (p ? p.price * it.qty : 0);
  }, 0);
  const shipping = subtotal === 0
    ? 0
    : subtotal >= CONFIG.FREE_SHIPPING_THRESHOLD ? 0 : CONFIG.SHIPPING_FEE;
  return { subtotal, shipping, total: subtotal + shipping };
}

function renderCart() {
  const count = cart.reduce((s, it) => s + it.qty, 0);
  cartCount.textContent = count;
  cartCount.hidden = count === 0;

  const isEmpty = cart.length === 0;
  cartItemsEl.style.display    = isEmpty ? "none" : "flex";
  cartEmptyEl.style.display    = isEmpty ? "flex" : "none";
  cartFootEl.hidden            = isEmpty;
  shippingProgress.style.display = isEmpty ? "none" : "block";

  cartItemsEl.innerHTML = cart.map((it) => {
    const p = PRODUCTS.find((x) => x.id === it.id);
    if (!p) return "";
    return `
      <div class="drawer__item">
        <div class="drawer__item-media"><img src="${p.img}" alt="${p.name}" /></div>
        <div class="drawer__item-info">
          <span class="drawer__item-cat">${p.category}</span>
          <h4 class="drawer__item-title">${p.name}</h4>
          <div class="drawer__item-actions">
            <div class="qty">
              <button data-dec="${p.id}" aria-label="Diminuer">−</button>
              <span>${it.qty}</span>
              <button data-inc="${p.id}" aria-label="Augmenter">+</button>
            </div>
            <span class="drawer__item-price">${FMT.format(p.price * it.qty)}</span>
          </div>
        </div>
        <button class="drawer__item-remove" data-remove="${p.id}" aria-label="Retirer">${ICONS.trash}</button>
      </div>
    `;
  }).join("");

  const { subtotal, shipping, total } = getTotals();
  $("#subtotal").textContent = FMT.format(subtotal);
  $("#shipping").textContent = shipping === 0 ? "Offerte" : FMT.format(shipping);
  $("#total").textContent    = FMT.format(total);

  const remaining = Math.max(0, CONFIG.FREE_SHIPPING_THRESHOLD - subtotal);
  const pct = Math.min(100, (subtotal / CONFIG.FREE_SHIPPING_THRESHOLD) * 100);
  $("#progressFill").style.width = pct + "%";
  $("#shippingMsg").textContent = remaining > 0
    ? `Ajoutez ${FMT.format(remaining)} pour la livraison offerte`
    : "Livraison offerte débloquée";
}

cartItemsEl.addEventListener("click", (e) => {
  const inc = e.target.closest("[data-inc]");
  const dec = e.target.closest("[data-dec]");
  const rm  = e.target.closest("[data-remove]");
  if (inc) setQty(+inc.dataset.inc, getQty(+inc.dataset.inc) + 1);
  if (dec) {
    const id = +dec.dataset.dec;
    const q = getQty(id);
    q <= 1 ? removeFromCart(id) : setQty(id, q - 1);
  }
  if (rm) removeFromCart(+rm.dataset.remove);
});

$("#clearCart").addEventListener("click", () => {
  cart = []; saveCart(); renderCart(); toast("Panier vidé", "info");
});

/* =========================================================
   9. CHECKOUT
   ========================================================= */
const checkoutModal    = $("#checkoutModal");
const checkoutFormWrap = $("#checkoutFormWrap");
const checkoutSuccess  = $("#checkoutSuccess");
const checkoutForm     = $("#checkoutForm");
const orderSummary     = $("#orderSummary");

function renderOrderSummary() {
  const { shipping, total } = getTotals();
  orderSummary.innerHTML = `
    ${cart.map((it) => {
      const p = PRODUCTS.find((x) => x.id === it.id);
      return `<div class="row"><span>${p.name} × ${it.qty}</span><span>${FMT.format(p.price * it.qty)}</span></div>`;
    }).join("")}
    <div class="row"><span>Livraison</span><span>${shipping === 0 ? "Offerte" : FMT.format(shipping)}</span></div>
    <div class="row total"><span>Total</span><span>${FMT.format(total)}</span></div>
  `;
  $("#payAmount").textContent = FMT.format(total);
}

$("#checkoutBtn").addEventListener("click", () => {
  if (cart.length === 0) return;
  checkoutFormWrap.hidden = false;
  checkoutSuccess.hidden  = true;
  checkoutForm.reset();
  renderOrderSummary();
  checkoutModal.hidden = false;
});

checkoutForm.addEventListener("submit", (e) => {
  e.preventDefault();
  checkoutFormWrap.hidden = true;
  checkoutSuccess.hidden  = false;
  cart = [];
  saveCart();
  renderCart();
});

checkoutModal.addEventListener("click", (e) => {
  if (e.target === checkoutModal || e.target.closest("[data-close-checkout]")) {
    checkoutModal.hidden = true;
    closeCart();
  }
});

/* =========================================================
   10. FICHE PRODUIT
   ========================================================= */
const detailModal   = $("#detailModal");
const detailContent = $("#detailContent");
let detailId  = null;
let detailQty = 1;

function openDetail(id) {
  detailId  = id;
  detailQty = 1;
  renderDetail();
  detailModal.hidden = false;
  document.body.style.overflow = "hidden";
}

function renderDetail() {
  const p = PRODUCTS.find((x) => x.id === detailId);
  if (!p) return;
  const discount = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  detailContent.innerHTML = `
    <div class="detail">
      <div class="detail__media"><img src="${p.img}" alt="${p.name}" /></div>
      <div class="detail__info">
        <span class="label">${p.category}</span>
        <h2 class="detail__title">${p.name}</h2>
        <div class="detail__rating">
          <span class="stars">${starsHTML(p.rating)}</span>
          <span>${p.rating.toFixed(1)} · ${p.reviews} avis</span>
        </div>
        <div class="detail__price-row">
          <span class="detail__price">${FMT.format(p.price)}</span>
          ${p.oldPrice ? `<span class="product-card__old-price">${FMT.format(p.oldPrice)}</span>` : ""}
          ${discount ? `<span class="badge badge--promo" style="background:var(--danger);color:#fff">−${discount}%</span>` : ""}
        </div>
        <p class="detail__desc">${p.desc}</p>
        <p class="detail__stock ${p.stock < 10 ? "detail__stock--low" : "detail__stock--ok"}">
          ${p.stock < 10 ? `Plus que ${p.stock} en stock` : "En stock"}
        </p>
        <div class="detail__qty">
          <div class="qty">
            <button data-detail-dec aria-label="Diminuer">−</button>
            <span>${detailQty}</span>
            <button data-detail-inc aria-label="Augmenter">+</button>
          </div>
        </div>
        <button class="btn btn--primary" data-detail-add>Ajouter · ${FMT.format(p.price * detailQty)}</button>
      </div>
    </div>
  `;
}

detailContent.addEventListener("click", (e) => {
  if (e.target.closest("[data-detail-inc]")) { detailQty++; renderDetail(); }
  if (e.target.closest("[data-detail-dec]") && detailQty > 1) { detailQty--; renderDetail(); }
  if (e.target.closest("[data-detail-add]")) {
    addToCart(detailId, detailQty);
    detailModal.hidden = true;
    document.body.style.overflow = "";
    openCart();
  }
});

$("#closeDetail").addEventListener("click", () => {
  detailModal.hidden = true;
  document.body.style.overflow = "";
});
detailModal.addEventListener("click", (e) => {
  if (e.target === detailModal) {
    detailModal.hidden = true;
    document.body.style.overflow = "";
  }
});

/* =========================================================
   11. NEWSLETTER
   ========================================================= */
$("#newsletterForm").addEventListener("submit", (e) => {
  e.preventDefault();
  toast("Inscription confirmée. Vérifiez vos emails.", "success");
  e.target.reset();
});

/* =========================================================
   12. TOASTS
   ========================================================= */
function toast(msg, type = "info") {
  const iconMap = { success: ICONS.check, danger: ICONS.info, info: ICONS.info };
  const el = document.createElement("div");
  el.className = "toast" + (type !== "info" ? " toast--" + type : "");
  el.innerHTML = `<span class="toast__icon">${iconMap[type] || ""}</span><span>${msg}</span>`;
  el.setAttribute("role", "status");
  $("#toasts").appendChild(el);
  requestAnimationFrame(() => el.classList.add("is-visible"));
  setTimeout(() => {
    el.classList.remove("is-visible");
    setTimeout(() => el.remove(), 350);
  }, 2400);
}

/* =========================================================
   13. RACCOURCIS CLAVIER
   ========================================================= */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCart();
    if (!checkoutModal.hidden) checkoutModal.hidden = true;
    if (!detailModal.hidden) { detailModal.hidden = true; document.body.style.overflow = ""; }
  }
});

/* =========================================================
   14. INIT
   ========================================================= */
initReveal();
initHeroSlider();
initMagnetic();
renderGrid();
renderCart();
updateWishBadge();