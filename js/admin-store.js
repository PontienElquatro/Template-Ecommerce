// =========================================================
// SHOPEASE ADMIN — Store partagé (produits, commandes, clients)
// =========================================================

import { PRODUCTS as BASE_PRODUCTS, CONFIG } from "./products.js";

const STORAGE_PRODUCTS = "shopease_admin_products_v1";
const STORAGE_ORDERS   = "shopease_admin_orders_v1";
const STORAGE_CUSTOMERS= "shopease_admin_customers_v1";

/* ---------- PRODUITS ---------- */
function seedProducts() {
  const raw = localStorage.getItem(STORAGE_PRODUCTS);
  if (raw) return JSON.parse(raw);
  // Seed avec les produits de la boutique
  const seeded = BASE_PRODUCTS.map((p) => ({ ...p }));
  localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(seeded));
  return seeded;
}

export function getProducts() { return seedProducts(); }

export function saveProducts(list) {
  localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(list));
}

export function addProduct(data) {
  const list = getProducts();
  const nextId = Math.max(0, ...list.map((p) => p.id)) + 1;
  const product = {
    id: nextId,
    name: data.name,
    category: data.category,
    price: parseFloat(data.price),
    oldPrice: data.oldPrice ? parseFloat(data.oldPrice) : undefined,
    stock: parseInt(data.stock, 10),
    rating: parseFloat(data.rating) || 0,
    reviews: 0,
    desc: data.desc || "",
    img: `https://picsum.photos/seed/${encodeURIComponent(data.name)}${nextId}/400/400`,
    badge: data.oldPrice ? "promo" : undefined,
  };
  list.push(product);
  saveProducts(list);
  return product;
}

export function updateProduct(id, data) {
  const list = getProducts();
  const idx = list.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    name: data.name,
    category: data.category,
    price: parseFloat(data.price),
    oldPrice: data.oldPrice ? parseFloat(data.oldPrice) : undefined,
    stock: parseInt(data.stock, 10),
    rating: parseFloat(data.rating) || 0,
    desc: data.desc || "",
    badge: data.oldPrice ? "promo" : undefined,
  };
  saveProducts(list);
  return list[idx];
}

export function deleteProduct(id) {
  const list = getProducts().filter((p) => p.id !== id);
  saveProducts(list);
}

/* ---------- COMMANDES (mock généré une fois) ---------- */
const FIRST_NAMES = ["Camille", "Louis", "Sophie", "Thomas", "Emma", "Lucas", "Léa", "Hugo", "Chloé", "Nathan", "Manon", "Jules"];
const LAST_NAMES = ["Martin", "Bernard", "Dubois", "Thomas", "Robert", "Richard", "Petit", "Durand", "Leroy", "Moreau"];
const STATUSES = ["pending", "shipped", "delivered", "cancelled"];

function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomDate(daysBack) {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  return d;
}

function seedOrders() {
  const raw = localStorage.getItem(STORAGE_ORDERS);
  if (raw) return JSON.parse(raw);

  const products = getProducts();
  const orders = [];

  for (let i = 0; i < 40; i++) {
    const date = randomDate(90);
    const itemsCount = 1 + Math.floor(Math.random() * 4);
    const items = [];
    let total = 0;
    for (let j = 0; j < itemsCount; j++) {
      const p = randomItem(products);
      const qty = 1 + Math.floor(Math.random() * 3);
      items.push({ productId: p.id, name: p.name, price: p.price, qty });
      total += p.price * qty;
    }
    orders.push({
      id: `CMD-${String(1000 + i)}`,
      date: date.toISOString(),
      customer: {
        firstName: randomItem(FIRST_NAMES),
        lastName: randomItem(LAST_NAMES),
        email: "",
      },
      items,
      total: Math.round(total * 100) / 100,
      status: i < 3 ? "pending" : randomItem(STATUSES),
    });
  }
  orders.forEach((o) => {
    o.customer.email = `${o.customer.firstName.toLowerCase()}.${o.customer.lastName.toLowerCase()}@exemple.fr`;
  });
  localStorage.setItem(STORAGE_ORDERS, JSON.stringify(orders));
  return orders;
}

export function getOrders() { return seedOrders(); }

export function saveOrders(list) {
  localStorage.setItem(STORAGE_ORDERS, JSON.stringify(list));
}

export function updateOrderStatus(orderId, status) {
  const orders = getOrders();
  const o = orders.find((x) => x.id === orderId);
  if (o) { o.status = status; saveOrders(orders); }
  return o;
}

/* ---------- CLIENTS (dérivés des commandes) ---------- */
export function getCustomers() {
  const raw = localStorage.getItem(STORAGE_CUSTOMERS);
  if (raw) return JSON.parse(raw);

  const orders = getOrders();
  const map = new Map();
  orders.forEach((o) => {
    const key = o.customer.email;
    if (!map.has(key)) {
      map.set(key, {
        firstName: o.customer.firstName,
        lastName: o.customer.lastName,
        email: key,
        orders: 0,
        totalSpent: 0,
        lastOrder: o.date,
      });
    }
    const c = map.get(key);
    c.orders += 1;
    c.totalSpent += o.total;
    if (new Date(o.date) > new Date(c.lastOrder)) c.lastOrder = o.date;
  });
  const customers = Array.from(map.values());
  localStorage.setItem(STORAGE_CUSTOMERS, JSON.stringify(customers));
  return customers;
}

/* ---------- STATS DASHBOARD ---------- */
export function getStats() {
  const orders = getOrders();
  const customers = getCustomers();
  const products = getProducts();

  const delivered = orders.filter((o) => o.status === "delivered");
  const revenue = delivered.reduce((s, o) => s + o.total, 0);
  const avgOrder = delivered.length ? revenue / delivered.length : 0;
  const lowStock = products.filter((p) => p.stock < 10).length;

  // Évolution fictive sur 7j pour les KPIs
  return {
    revenue,
    orders: orders.length,
    customers: customers.length,
    avgOrder,
    lowStock,
    revenueDelta: 12.4,
    ordersDelta: 8.1,
    customersDelta: -2.3,
    avgOrderDelta: 4.7,
  };
}

/* ---------- SÉRIES POUR GRAPHIQUES ---------- */
export function getRevenueSeries(days = 30) {
  const orders = getOrders().filter((o) => o.status !== "cancelled");
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const total = orders
      .filter((o) => o.date.slice(0, 10) === key)
      .reduce((s, o) => s + o.total, 0);
    series.push({ date: d, total });
  }
  return series;
}

export function getCategorySeries() {
  const orders = getOrders().filter((o) => o.status !== "cancelled");
  const products = getProducts();
  const byCat = {};
  orders.forEach((o) => {
    o.items.forEach((it) => {
      const p = products.find((x) => x.id === it.productId);
      if (!p) return;
      byCat[p.category] = (byCat[p.category] || 0) + it.qty * it.price;
    });
  });
  return Object.entries(byCat).map(([name, value]) => ({ name, value }));
}

export function getTopProducts(limit = 5) {
  const orders = getOrders().filter((o) => o.status !== "cancelled");
  const products = getProducts();
  const tally = {};
  orders.forEach((o) => {
    o.items.forEach((it) => {
      tally[it.productId] = (tally[it.productId] || 0) + it.qty;
    });
  });
  return Object.entries(tally)
    .map(([id, sales]) => ({ product: products.find((p) => p.id === +id), sales }))
    .filter((x) => x.product)
    .sort((a, b) => b.sales - a.sales)
    .slice(0, limit);
}