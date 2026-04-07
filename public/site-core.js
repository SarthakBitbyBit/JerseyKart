window.JerseyKart = (() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const state = {
    token: localStorage.getItem("jerseykart-token") || "",
    user: parseJson(localStorage.getItem("jerseykart-user")),
    theme: localStorage.getItem("jerseykart-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
    authMode: "login",
    allProducts: [],
    filteredProducts: [],
    cart: { items: [], summary: { total: 0, subtotal: 0, shippingFee: 0 } },
    orders: [],
    adminOrders: [],
    adminStats: {},
    pendingUndo: null
  };

  function parseJson(value) {
    try {
      return value ? JSON.parse(value) : null;
    } catch (_error) {
      return null;
    }
  }

  function esc(value) {
    return String(value || "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function money(value) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value || 0));
  }

  function phone(value) {
    return String(value || "").replace(/[^\d]/g, "").slice(0, 10);
  }

  function pin(value) {
    return String(value || "").replace(/[^\d]/g, "").slice(0, 6);
  }

  function normalize(value) {
    return String(value || "").toLowerCase().replace(/[^\w\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  function persistSession() {
    localStorage.setItem("jerseykart-token", state.token || "");
    localStorage.setItem("jerseykart-user", JSON.stringify(state.user || null));
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      headers: {
        "Content-Type": "application/json",
        ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
        ...(options.headers || {})
      },
      ...options
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.message || "Request failed");
    }

    return payload;
  }

  function computeSummary(items) {
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const shippingFee = subtotal && subtotal < 2499 ? 99 : 0;
    return { subtotal, shippingFee, total: subtotal + shippingFee };
  }

  function setCartItems(items) {
    state.cart = { ...state.cart, items, summary: computeSummary(items) };
  }

  return {
    $,
    $$,
    state,
    esc,
    money,
    phone,
    pin,
    normalize,
    persistSession,
    api,
    computeSummary,
    setCartItems
  };
})();
