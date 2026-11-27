// =========================================================
// SHOPEASE ADMIN — Auth simple (demo côté client)
// En production : remplacer par un vrai backend (JWT + API)
// =========================================================

const STORAGE_KEY = "shopease_admin_session";
const DEMO_EMAIL = "admin@shopease.fr";
const DEMO_PASSWORD = "Theadmin123";
const SESSION_TTL = 1000 * 60 * 60 * 8; // 8h

export async function login(email, password) {
  await new Promise((r) => setTimeout(r, 400)); // simule appel réseau
  if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
    const session = {
      email,
      name: "Administrateur",
      role: "admin",
      expires: Date.now() + SESSION_TTL,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    return true;
  }
  return false;
}

export function getSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (session.expires < Date.now()) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function logout() {
  localStorage.removeItem(STORAGE_KEY);
}

export function requireAuth() {
  const session = getSession();
  if (!session) {
    window.location.href = "index.html";
    return null;
  }
  return session;
}