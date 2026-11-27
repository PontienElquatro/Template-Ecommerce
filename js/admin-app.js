// =========================================================
// SHOPEASE ADMIN — Application (toutes les pages)
// =========================================================

import { requireAuth, logout } from "./admin-auth.js";
import * as Store from "./admin-store.js";

/* ---------- AUTH GATE ---------- */
const session = requireAuth();
if (!session) throw new Error("Non authentifié");

const FMT = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const DATE_FMT = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
const $  = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

const page = document.body.dataset.page;

/* ---------- SIDEBAR MOBILE ---------- */
const sidebar = $(".sidebar");
const overlayAdmin = $("#overlayAdmin");
$("#sidebarToggle")?.addEventListener("click", () => {
  sidebar.classList.add("is-open");
  overlayAdmin?.classList.add("is-visible");
});
overlayAdmin?.addEventListener("click", () => {
  sidebar.classList.remove("is-open");
  overlayAdmin.classList.remove("is-visible");
});

/* ---------- LOGOUT ---------- */
$("#logoutBtn")?.addEventListener("click", () => {
  logout();
  window.location.href = "index.html";
});

/* =========================================================
   PAGE : DASHBOARD
   ========================================================= */
function renderDashboard() {
  const stats = Store.getStats();

  // KPIs
  const kpiGrid = $("#kpiGrid");
  const kpis = [
    { label: "Chiffre d'affaires", value: FMT.format(stats.revenue), delta: stats.revenueDelta, icon: "€" },
    { label: "Commandes", value: stats.orders, delta: stats.ordersDelta, icon: "◫" },
    { label: "Clients", value: stats.customers, delta: stats.customersDelta, icon: "○" },
    { label: "Panier moyen", value: FMT.format(stats.avgOrder), delta: stats.avgOrderDelta, icon: "∑" },
  ];
  kpiGrid.innerHTML = kpis.map((k) => `
    <article class="kpi">
      <div class="kpi__label">${k.label}</div>
      <div class="kpi__value">${k.value}</div>
      <span class="kpi__delta ${k.delta >= 0 ? "kpi__delta--up" : "kpi__delta--down"}">
        ${k.delta >= 0 ? "▲" : "▼"} ${Math.abs(k.delta)}% vs mois dernier
      </span>
      <div class="kpi__icon">${k.icon}</div>
    </article>
  `).join("");

  // Graphiques
  const period = $("#revenuePeriod");
  const drawRevenue = (days) => {
    const series = Store.getRevenueSeries(days);
    drawLineChart($("#revenueChart"), series);
  };
  drawRevenue(parseInt(period.value, 10));
  period.addEventListener("change", () => drawRevenue(parseInt(period.value, 10)));

  drawBarChart($("#categoryChart"), Store.getCategorySeries());

  // Commandes récentes
  const recent = Store.getOrders().slice(0, 6);
  $("#recentOrders").innerHTML = recent.map((o) => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${o.customer.firstName} ${o.customer.lastName}</td>
      <td>${DATE_FMT.format(new Date(o.date))}</td>
      <td>${FMT.format(o.total)}</td>
      <td>${statusBadge(o.status)}</td>
    </tr>
  `).join("");

  // Top produits
  const top = Store.getTopProducts(5);
  $("#topProducts").innerHTML = top.map(({ product: p, sales }, i) => `
    <li class="top-product">
      <span class="top-product__rank ${i === 0 ? "top-product__rank--1" : ""}">${i + 1}</span>
      <span class="top-product__img"><img src="${p.img}" alt="" /></span>
      <span class="top-product__info">
        <span class="top-product__name">${p.name}</span>
        <span class="top-product__cat">${p.category}</span>
      </span>
      <span class="top-product__sales">${sales} ventes</span>
    </li>
  `).join("");

  $("#refreshBtn")?.addEventListener("click", () => {
    renderDashboard();
  });
}

/* ---------- GRAPHIQUES SVG MAISON ---------- */
function drawLineChart(el, series) {
  if (!el) return;
  const W = el.clientWidth || 600;
  const H = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 40 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(...series.map((s) => s.total), 1);
  const points = series.map((s, i) => {
    const x = pad.left + (i / Math.max(series.length - 1, 1)) * innerW;
    const y = pad.top + innerH - (s.total / max) * innerH;
    return [x, y];
  });

  const path = points.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(" ");
  const areaPath = `${path} L${points[points.length - 1][0]},${pad.top + innerH} L${points[0][0]},${pad.top + innerH} Z`;

  // Labels X (max 6)
  const step = Math.ceil(series.length / 6);
  const xLabels = series
    .map((s, i) => (i % step === 0
      ? `<text x="${points[i][0]}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#64748b">${s.date.getDate()}/${s.date.getMonth() + 1}</text>`
      : ""))
    .join("");

  // Grid lines
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((r) => {
    const y = pad.top + innerH * r;
    const value = max * (1 - r);
    return `
      <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 3"/>
      <text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="#64748b">${Math.round(value)}€</text>
    `;
  }).join("");

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none">
      <defs>
        <linearGradient id="grad-rev" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c85a3e" stop-opacity=".25"/>
          <stop offset="100%" stop-color="#c85a3e" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaPath}" fill="url(#grad-rev)"/>
      <path d="${path}" fill="none" stroke="#c85a3e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      ${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#c85a3e" stroke-width="2"/>`).join("")}
      ${xLabels}
    </svg>
  `;
}

function drawBarChart(el, data) {
  if (!el) return;
  const W = el.clientWidth || 400;
  const H = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 16 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(...data.map((d) => d.value), 1);
  const barW = Math.min(48, (innerW / data.length) * 0.6);
  const colors = ["#c85a3e", "#7a8a6f", "#ca8a04", "#2563eb"];

  const bars = data.map((d, i) => {
    const x = pad.left + ((i + 0.5) / data.length) * innerW - barW / 2;
    const h = (d.value / max) * innerH;
    const y = pad.top + innerH - h;
    return `
      <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${colors[i % colors.length]}"/>
      <text x="${x + barW / 2}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#64748b">${d.name}</text>
      <text x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" font-size="10" font-weight="600" fill="#0f172a">${Math.round(d.value)}€</text>
    `;
  }).join("");

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none">
      <line x1="${pad.left}" y1="${pad.top + innerH}" x2="${W - pad.right}" y2="${pad.top + innerH}" stroke="#e2e8f0"/>
      ${bars}
    </svg>
  `;
}

function statusBadge(status) {
  const map = {
    pending: "En attente",
    shipped: "Expédiée",
    delivered: "Livrée",
    cancelled: "Annulée",
  };
  return `<span class="status status--${status}">${map[status] || status}</span>`;
}

/* =========================================================
   PAGE : PRODUITS
   ========================================================= */
const productModal = $("#productModal");
const productForm  = $("#productForm");
const modalTitle   = $("#modalTitle");
let currentFilter  = { search: "", category: "all", stock: "all" };

function renderProducts() {
  const list = Store.getProducts().filter((p) => {
    const matchSearch = (p.name + " " + p.category).toLowerCase().includes(currentFilter.search.toLowerCase());
    const matchCat    = currentFilter.category === "all" || p.category === currentFilter.category;
    const matchStock  = currentFilter.stock === "all"
      || (currentFilter.stock === "low" && p.stock > 0 && p.stock < 10)
      || (currentFilter.stock === "out" && p.stock === 0);
    return matchSearch && matchCat && matchStock;
  });

  $("#productsCount").textContent = `${list.length} produit${list.length > 1 ? "s" : ""}`;

  $("#productsTable").innerHTML = list.map((p) => {
    let stockStatus = "ok";
    let stockLabel = "En stock";
    if (p.stock === 0) { stockStatus = "out"; stockLabel = "Rupture"; }
    else if (p.stock < 10) { stockStatus = "low"; stockLabel = "Faible"; }

    return `
      <tr>
        <td>
          <div class="table__product">
            <span class="table__product-img"><img src="${p.img}" alt="" /></span>
            <div>
              <div class="table__product-name">${p.name}</div>
              <div class="table__product-cat">ID #${p.id}</div>
            </div>
          </div>
        </td>
        <td>${p.category}</td>
        <td>${FMT.format(p.price)}</td>
        <td>${p.stock}</td>
        <td><span class="status status--${stockStatus}">${stockLabel}</span></td>
        <td class="table__actions-cell">
          <button class="btn-admin btn-admin--ghost" data-edit="${p.id}">Modifier</button>
          <button class="btn-admin btn-admin--danger" data-delete="${p.id}">Supprimer</button>
        </td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="6" style="text-align:center;padding:40px;color:#64748b">Aucun produit trouvé.</td></tr>`;
}

function openProductModal(product = null) {
  modalTitle.textContent = product ? "Modifier le produit" : "Nouveau produit";
  const form = productForm;
  form.reset();
  $("#productId").value = product ? product.id : "";
  if (product) {
    form.name.value = product.name;
    form.category.value = product.category;
    form.price.value = product.price;
    form.oldPrice.value = product.oldPrice || "";
    form.stock.value = product.stock;
    form.rating.value = product.rating;
    form.desc.value = product.desc || "";
  }
  productModal.hidden = false;
}

function closeProductModal() { productModal.hidden = true; }

function bindProductsPage() {
  renderProducts();

  $("#searchProducts")?.addEventListener("input", (e) => { currentFilter.search = e.target.value; renderProducts(); });
  $("#filterCategory")?.addEventListener("change", (e) => { currentFilter.category = e.target.value; renderProducts(); });
  $("#filterStock")?.addEventListener("change", (e) => { currentFilter.stock = e.target.value; renderProducts(); });

  $("#addProductBtn")?.addEventListener("click", () => openProductModal());
  $("#closeModal")?.addEventListener("click", closeProductModal);
  $("#cancelModal")?.addEventListener("click", closeProductModal);

  $("#productsTable")?.addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit]");
    const delBtn  = e.target.closest("[data-delete]");
    if (editBtn) {
      const p = Store.getProducts().find((x) => x.id === +editBtn.dataset.edit);
      if (p) openProductModal(p);
    }
    if (delBtn) {
      if (confirm("Supprimer ce produit ?")) {
        Store.deleteProduct(+delBtn.dataset.delete);
        renderProducts();
      }
    }
  });

  productForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {
      name: productForm.name.value,
      category: productForm.category.value,
      price: productForm.price.value,
      oldPrice: productForm.oldPrice.value,
      stock: productForm.stock.value,
      rating: productForm.rating.value,
      desc: productForm.desc.value,
    };
    const id = $("#productId").value;
    if (id) Store.updateProduct(+id, data);
    else Store.addProduct(data);
    closeProductModal();
    renderProducts();
  });
}

/* =========================================================
   PAGE : COMMANDES
   ========================================================= */
let orderFilter = "all";

function renderOrders() {
  const list = Store.getOrders().filter((o) => orderFilter === "all" || o.status === orderFilter);
  $("#ordersTable").innerHTML = list.map((o) => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${o.customer.firstName} ${o.customer.lastName}<br><small style="color:#64748b">${o.customer.email}</small></td>
      <td>${DATE_FMT.format(new Date(o.date))}</td>
      <td>${o.items.length}</td>
      <td>${FMT.format(o.total)}</td>
      <td>${statusBadge(o.status)}</td>
      <td class="table__actions-cell">
        <select class="select-admin" data-order-status="${o.id}">
          <option value="pending" ${o.status === "pending" ? "selected" : ""}>En attente</option>
          <option value="shipped" ${o.status === "shipped" ? "selected" : ""}>Expédiée</option>
          <option value="delivered" ${o.status === "delivered" ? "selected" : ""}>Livrée</option>
          <option value="cancelled" ${o.status === "cancelled" ? "selected" : ""}>Annulée</option>
        </select>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="7" style="text-align:center;padding:40px;color:#64748b">Aucune commande.</td></tr>`;
}

function bindOrdersPage() {
  renderOrders();

  $("#orderTabs")?.addEventListener("click", (e) => {
    const tab = e.target.closest(".tab-admin");
    if (!tab) return;
    $$(".tab-admin").forEach((t) => t.classList.remove("is-active"));
    tab.classList.add("is-active");
    orderFilter = tab.dataset.status;
    renderOrders();
  });

  $("#ordersTable")?.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-order-status]");
    if (!sel) return;
    Store.updateOrderStatus(sel.dataset.orderStatus, sel.value);
    renderOrders();
  });
}

/* =========================================================
   PAGE : CLIENTS
   ========================================================= */
function renderCustomers() {
  const customers = Store.getCustomers();
  $("#customersTable").innerHTML = customers.map((c) => `
    <tr>
      <td>
        <div class="table__product">
          <span class="table__product-img" style="background:#0f172a;color:#fff;display:grid;place-items:center;font-size:.75rem;font-weight:600">${c.firstName[0]}${c.lastName[0]}</span>
          <div>
            <div class="table__product-name">${c.firstName} ${c.lastName}</div>
            <div class="table__product-cat">Client fidèle</div>
          </div>
        </div>
      </td>
      <td>${c.email}</td>
      <td>${c.orders}</td>
      <td>${FMT.format(c.totalSpent)}</td>
      <td>${DATE_FMT.format(new Date(c.lastOrder))}</td>
    </tr>
  `).join("") || `<tr><td colspan="5" style="text-align:center;padding:40px;color:#64748b">Aucun client.</td></tr>`;
}

/* =========================================================
   INIT PAR PAGE
   ========================================================= */
function init() {
  if (page === "dashboard") renderDashboard();
  if (page === "products") bindProductsPage();
  if (page === "orders") bindOrdersPage();
  if (page === "customers") renderCustomers();
}

init();