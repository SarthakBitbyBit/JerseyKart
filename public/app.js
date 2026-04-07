const state = {
  token: localStorage.getItem("jerseykart-token") || "",
  user: JSON.parse(localStorage.getItem("jerseykart-user") || "null"),
  authMode: "login",
  featuredOnly: false
};

const elements = {
  productGrid: document.getElementById("product-grid"),
  cartItems: document.getElementById("cart-items"),
  cartTotal: document.getElementById("cart-total"),
  ordersList: document.getElementById("orders-list"),
  toast: document.getElementById("toast"),
  accountSummary: document.getElementById("account-summary"),
  adminSection: document.getElementById("admin-section"),
  adminStats: document.getElementById("admin-stats"),
  adminOrders: document.getElementById("admin-orders")
};

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.add("hidden"), 2600);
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

function persistSession() {
  localStorage.setItem("jerseykart-token", state.token || "");
  localStorage.setItem("jerseykart-user", JSON.stringify(state.user || null));
}

function setSession(user, token) {
  state.user = user;
  state.token = token;
  persistSession();
  renderAccount();
  renderAdminVisibility();
}

function clearSession() {
  state.user = null;
  state.token = "";
  persistSession();
  renderAccount();
  renderAdminVisibility();
  elements.cartItems.innerHTML = "";
  elements.ordersList.innerHTML = "";
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function renderAccount() {
  const logoutBtn = document.getElementById("logout-btn");
  if (!state.user) {
    elements.accountSummary.classList.add("hidden");
    logoutBtn.classList.add("hidden");
    return;
  }

  elements.accountSummary.classList.remove("hidden");
  logoutBtn.classList.remove("hidden");
  elements.accountSummary.innerHTML = `
    <strong>${state.user.name}</strong>
    <span>${state.user.email}</span>
    <span class="tag">${state.user.role}</span>
  `;
}

function renderAdminVisibility() {
  elements.adminSection.classList.toggle("hidden", state.user?.role !== "admin");
}

function productCard(product) {
  return `
    <article class="product-card">
      <img src="${product.imageUrl}" alt="${product.name}" />
      <div class="body">
        <div class="price-row">
          <span class="tag">${product.sport}</span>
          <span>${formatCurrency(product.finalPrice)}</span>
        </div>
        <h4>${product.name}</h4>
        <p>${product.team} • ${product.league}</p>
        <div class="price-row">
          <select id="size-${product.id}">
            ${product.sizes.map((size) => `<option value="${size}">${size}</option>`).join("")}
          </select>
          <button data-product-id="${product.id}" class="accent-btn add-cart-btn">Add</button>
        </div>
      </div>
    </article>
  `;
}

async function loadProducts() {
  const search = document.getElementById("search-input").value.trim();
  const sport = document.getElementById("sport-filter").value;
  const params = new URLSearchParams();

  if (search) params.set("search", search);
  if (sport) params.set("sport", sport);
  if (state.featuredOnly) params.set("featured", "true");

  const payload = await api(`/api/products?${params.toString()}`);
  elements.productGrid.innerHTML = payload.data.map(productCard).join("");
}

async function loadCart() {
  if (!state.token) {
    elements.cartItems.innerHTML = `<p class="helper">Login to manage your cart.</p>`;
    elements.cartTotal.textContent = formatCurrency(0);
    return;
  }

  const payload = await api("/api/cart");
  elements.cartTotal.textContent = formatCurrency(payload.data.summary.total);
  elements.cartItems.innerHTML = payload.data.items.length
    ? payload.data.items
        .map(
          (item) => `
            <div class="cart-item card">
              <div class="cart-line">
                <strong>${item.name}</strong>
                <span>${item.size}</span>
              </div>
              <div class="cart-line">
                <span>Qty ${item.quantity}</span>
                <span>${formatCurrency(item.unitPrice * item.quantity)}</span>
              </div>
              <button class="ghost-btn remove-cart-btn" data-product-id="${item.productId}" data-size="${item.size}">
                Remove
              </button>
            </div>
          `
        )
        .join("")
    : `<p class="helper">Your cart is empty.</p>`;
}

async function loadOrders() {
  if (!state.token) {
    elements.ordersList.innerHTML = `<p class="helper">Login to view orders.</p>`;
    return;
  }

  const payload = await api("/api/orders");
  elements.ordersList.innerHTML = payload.data.length
    ? payload.data
        .map(
          (order) => `
            <div class="order-card card">
              <div class="order-line">
                <strong>${order.status}</strong>
                <span>${formatCurrency(order.pricing.total)}</span>
              </div>
              <div class="order-line">
                <span>${new Date(order.createdAt).toLocaleDateString("en-IN")}</span>
                <span>${order.payment.method}</span>
              </div>
            </div>
          `
        )
        .join("")
    : `<p class="helper">No orders yet.</p>`;
}

async function loadAdmin() {
  if (state.user?.role !== "admin") {
    return;
  }

  const [statsPayload, ordersPayload] = await Promise.all([api("/api/admin/stats"), api("/api/admin/orders")]);
  const stats = statsPayload.data;

  elements.adminStats.innerHTML = `
    <div class="stat"><strong>${stats.productCount}</strong><p>Products</p></div>
    <div class="stat"><strong>${stats.orderCount}</strong><p>Orders</p></div>
    <div class="stat"><strong>${stats.userCount}</strong><p>Customers</p></div>
    <div class="stat"><strong>${formatCurrency(stats.revenue)}</strong><p>Revenue</p></div>
  `;

  elements.adminOrders.innerHTML = ordersPayload.data.length
    ? ordersPayload.data
        .map(
          (order) => `
            <div class="card">
              <div class="admin-order-head">
                <strong>${order.customer.name}</strong>
                <span>${formatCurrency(order.pricing.total)}</span>
              </div>
              <p>${order.shippingAddress.city}, ${order.shippingAddress.state}</p>
              <div class="price-row">
                <select data-order-id="${order._id}" class="admin-status-select">
                  ${["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]
                    .map((status) => `<option value="${status}" ${status === order.status ? "selected" : ""}>${status}</option>`)
                    .join("")}
                </select>
                <button data-order-id="${order._id}" class="accent-btn admin-status-btn">Update</button>
              </div>
            </div>
          `
        )
        .join("")
    : `<p class="helper">No orders found.</p>`;
}

function setAuthMode(mode) {
  state.authMode = mode;
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.authMode === mode);
  });
  document.getElementById("auth-name").classList.toggle("hidden", mode !== "register");
  document.getElementById("auth-phone").classList.toggle("hidden", mode !== "register");
}

async function handleAuthSubmit(event) {
  event.preventDefault();

  const payload =
    state.authMode === "register"
      ? {
          name: document.getElementById("auth-name").value.trim(),
          email: document.getElementById("auth-email").value.trim(),
          phone: document.getElementById("auth-phone").value.trim(),
          password: document.getElementById("auth-password").value
        }
      : {
          email: document.getElementById("auth-email").value.trim(),
          password: document.getElementById("auth-password").value
        };

  const path = state.authMode === "register" ? "/api/auth/register" : "/api/auth/login";
  const response = await api(path, {
    method: "POST",
    body: JSON.stringify(payload)
  });

  setSession(response.data.user, response.data.token);
  showToast(response.message);
  await Promise.all([loadCart(), loadOrders(), loadAdmin()]);
}

async function handleAddToCart(productId) {
  if (!state.token) {
    showToast("Login first to add items to cart");
    return;
  }

  const size = document.getElementById(`size-${productId}`).value;
  await api("/api/cart/items", {
    method: "POST",
    body: JSON.stringify({ productId, size, quantity: 1 })
  });

  showToast("Added to cart");
  await loadCart();
}

async function handleCheckout(event) {
  event.preventDefault();

  if (!state.token) {
    showToast("Login first to place an order");
    return;
  }

  await api("/api/orders", {
    method: "POST",
    body: JSON.stringify({
      shippingAddress: {
        fullName: document.getElementById("checkout-name").value.trim(),
        phone: document.getElementById("checkout-phone").value.trim(),
        addressLine1: document.getElementById("checkout-address1").value.trim(),
        addressLine2: document.getElementById("checkout-address2").value.trim(),
        city: document.getElementById("checkout-city").value.trim(),
        state: document.getElementById("checkout-state").value.trim(),
        postalCode: document.getElementById("checkout-postal").value.trim(),
        country: "India"
      },
      paymentMethod: document.getElementById("checkout-payment").value
    })
  });

  event.target.reset();
  showToast("Order placed successfully");
  await Promise.all([loadCart(), loadOrders(), loadProducts(), loadAdmin()]);
}

async function handleCreateProduct(event) {
  event.preventDefault();

  await api("/api/admin/products", {
    method: "POST",
    body: JSON.stringify({
      name: document.getElementById("product-name").value.trim(),
      sport: document.getElementById("product-sport").value.trim(),
      team: document.getElementById("product-team").value.trim(),
      league: document.getElementById("product-league").value.trim(),
      price: Number(document.getElementById("product-price").value),
      discountPercentage: Number(document.getElementById("product-discount").value || 0),
      sizes: document
        .getElementById("product-sizes")
        .value.split(",")
        .map((size) => size.trim())
        .filter(Boolean),
      stock: Number(document.getElementById("product-stock").value),
      imageUrl: document.getElementById("product-image").value.trim(),
      description: document.getElementById("product-description").value.trim()
    })
  });

  event.target.reset();
  showToast("Product created");
  await Promise.all([loadProducts(), loadAdmin()]);
}

document.getElementById("auth-form").addEventListener("submit", (event) => {
  handleAuthSubmit(event).catch((error) => showToast(error.message));
});

document.getElementById("checkout-form").addEventListener("submit", (event) => {
  handleCheckout(event).catch((error) => showToast(error.message));
});

document.getElementById("product-form").addEventListener("submit", (event) => {
  handleCreateProduct(event).catch((error) => showToast(error.message));
});

document.getElementById("logout-btn").addEventListener("click", () => {
  clearSession();
  showToast("Logged out");
});

document.getElementById("refresh-products").addEventListener("click", () => {
  loadProducts().catch((error) => showToast(error.message));
});

document.getElementById("refresh-orders").addEventListener("click", () => {
  loadOrders().catch((error) => showToast(error.message));
});

document.getElementById("refresh-admin").addEventListener("click", () => {
  loadAdmin().catch((error) => showToast(error.message));
});

document.getElementById("search-input").addEventListener("input", () => {
  loadProducts().catch((error) => showToast(error.message));
});

document.getElementById("sport-filter").addEventListener("change", () => {
  loadProducts().catch((error) => showToast(error.message));
});

document.getElementById("featured-filter").addEventListener("click", () => {
  state.featuredOnly = !state.featuredOnly;
  showToast(state.featuredOnly ? "Showing featured jerseys" : "Showing all jerseys");
  loadProducts().catch((error) => showToast(error.message));
});

document.querySelectorAll("[data-auth-mode]").forEach((button) => {
  button.addEventListener("click", () => setAuthMode(button.dataset.authMode));
});

document.body.addEventListener("click", (event) => {
  const addButton = event.target.closest(".add-cart-btn");
  const removeButton = event.target.closest(".remove-cart-btn");
  const statusButton = event.target.closest(".admin-status-btn");

  if (addButton) {
    handleAddToCart(addButton.dataset.productId).catch((error) => showToast(error.message));
  }

  if (removeButton) {
    api(`/api/cart/items/${removeButton.dataset.productId}`, {
      method: "DELETE",
      body: JSON.stringify({ size: removeButton.dataset.size })
    })
      .then(() => {
        showToast("Removed from cart");
        return loadCart();
      })
      .catch((error) => showToast(error.message));
  }

  if (statusButton) {
    const select = document.querySelector(`.admin-status-select[data-order-id="${statusButton.dataset.orderId}"]`);
    api(`/api/admin/orders/${statusButton.dataset.orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: select.value })
    })
      .then(() => {
        showToast("Order status updated");
        return loadAdmin();
      })
      .catch((error) => showToast(error.message));
  }
});

setAuthMode("login");
renderAccount();
renderAdminVisibility();
Promise.all([loadProducts(), loadCart(), loadOrders(), loadAdmin()]).catch((error) => showToast(error.message));
