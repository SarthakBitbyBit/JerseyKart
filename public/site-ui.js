(() => {
  const app = window.JerseyKart;
  const { $, $$, state, esc, money, phone, pin, normalize, persistSession, api, setCartItems } = app;

  const ui = {
    body: document.body,
    productGrid: $("#product-grid"),
    footballGrid: $("#football-grid"),
    cricketGrid: $("#cricket-grid"),
    collectiblesGrid: $("#collectibles-grid"),
    productCount: $("#product-count"),
    activeRecommendation: $("#active-recommendation"),
    recommendationsList: $("#recommendations-list"),
    cartItems: $("#cart-items"),
    cartTotal: $("#cart-total"),
    ordersList: $("#orders-list"),
    accountSummary: $("#account-summary"),
    adminSection: $("#admin-section"),
    adminStats: $("#admin-stats"),
    adminOrders: $("#admin-orders"),
    inventoryReportOutput: $("#inventory-report-output"),
    productDetailShell: $("#product-detail-section"),
    productDetailContent: $("#product-detail-content"),
    undoStrip: $("#undo-strip"),
    toastRegion: $("#toast-region"),
    search: $("#search-input"),
    sport: $("#sport-filter"),
    featured: $("#featured-filter"),
    authForm: $("#auth-form"),
    checkoutForm: $("#checkout-form"),
    productForm: $("#product-form"),
    reportThreshold: $("#report-threshold"),
    closeProductDetail: $("#close-product-detail")
  };

  const emptyState = (title, copy, action = "", id = "") =>
    `<div class="empty-state"><strong>${esc(title)}</strong><p>${esc(copy)}</p>${action ? `<button type="button" class="chip-btn" data-empty-action="${esc(id)}">${esc(action)}</button>` : ""}</div>`;

  function toast(title, message, type = "success") {
    const node = document.createElement("div");
    node.className = `toast ${type}`;
    node.innerHTML = `<div class="toast-title">${esc(title)}</div><p class="toast-copy">${esc(message)}</p>`;
    ui.toastRegion.appendChild(node);
    setTimeout(() => node.remove(), 3200);
  }

  function applyTheme() {
    ui.body.classList.remove("theme-light", "theme-dark");
    ui.body.classList.add(state.theme === "dark" ? "theme-dark" : "theme-light");
    $("#theme-toggle").textContent = state.theme === "dark" ? "Dark" : "Light";
    localStorage.setItem("jerseykart-theme", state.theme);
  }

  function fieldError(id, message = "") {
    const wrap = document.querySelector(`[data-field-wrap="${id}"]`);
    const slot = document.querySelector(`[data-error-for="${id}"]`);
    if (wrap) wrap.classList.toggle("is-invalid", Boolean(message));
    if (slot) slot.textContent = message;
  }

  function clearErrors(form) {
    form.querySelectorAll(".field").forEach((item) => item.classList.remove("is-invalid"));
    form.querySelectorAll(".field-error").forEach((item) => {
      item.textContent = "";
    });
  }

  function setBusy(button, busy, idle, loading) {
    button.disabled = busy;
    button.classList.toggle("button-busy", busy);
    button.textContent = busy ? loading : idle;
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    $$("[data-auth-mode]").forEach((button) => {
      const active = button.dataset.authMode === mode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    $('[data-field-wrap="auth-name"]').classList.toggle("hidden", mode !== "register");
    $('[data-field-wrap="auth-phone"]').classList.toggle("hidden", mode !== "register");
  }

  function renderAccount() {
    if (!state.user) {
      ui.accountSummary.classList.add("hidden");
      $("#logout-btn").classList.add("hidden");
      return;
    }
    $("#logout-btn").classList.remove("hidden");
    ui.accountSummary.classList.remove("hidden");
    ui.accountSummary.innerHTML = `<strong>${esc(state.user.name)}</strong><span>${esc(state.user.email)}</span><span class="tag">${esc(state.user.role)}</span>`;
  }

  function renderAdminVisibility() {
    ui.adminSection.classList.toggle("hidden", state.user?.role !== "admin");
    $("#admin-jump").classList.toggle("hidden", state.user?.role !== "admin");
    $("#account-jump").textContent = state.user ? "Account" : "Login";
  }

  function renderProductSkeletons() {
    ui.productGrid.innerHTML = Array.from({ length: 6 }, () => `<article class="skeleton-card"><div class="skeleton skeleton-image"></div><div class="skeleton-body"><div class="skeleton skeleton-line short"></div><div class="skeleton skeleton-line long"></div><div class="skeleton skeleton-line medium"></div><div class="skeleton skeleton-line long"></div></div></article>`).join("");
  }

  function renderProducts() {
    ui.productCount.textContent = `${state.filteredProducts.length} jersey${state.filteredProducts.length === 1 ? "" : "s"}`;
    if (!state.filteredProducts.length) {
      ui.productGrid.innerHTML = emptyState("No jerseys matched that search", "Try a broader team name, switch sports, or turn off featured-only mode.", "Clear filters", "clear-filters");
      return;
    }
    ui.productGrid.innerHTML = state.filteredProducts.map((product) => `
      <article class="product-card" tabindex="0" aria-label="${esc(product.name)}">
        <figure><img src="${esc(product.imageUrl)}" alt="${esc(product.name)}" loading="lazy" /></figure>
        <div class="product-card-body">
          <div class="product-meta"><span class="tag">${esc(product.sport)}</span><span class="data-pill">${money(product.finalPrice)}</span></div>
          <h3 class="product-title">${esc(product.name)}</h3>
          <p class="product-subtitle">${esc(product.team)} / ${esc(product.league)}</p>
          <p class="product-desc">${esc(product.description || "Supporter-fit jersey built for match day.")}</p>
          <div class="product-actions">
            <label class="field"><span class="field-hint">Size</span><select id="size-${esc(product.id)}">${product.sizes.map((size) => `<option value="${esc(size)}">${esc(size)}</option>`).join("")}</select></label>
            <div class="cart-item-actions">
              <button type="button" class="primary-btn mini-btn add-cart-btn" data-product-id="${esc(product.id)}">Add to cart</button>
              <button type="button" class="chip-btn mini-btn detail-btn" data-product-id="${esc(product.id)}">View details</button>
            </div>
          </div>
        </div>
      </article>`).join("");
  }

  function renderSectionGrid(node, products, title, copy) {
    if (!products.length) {
      node.innerHTML = emptyState(title, copy);
      return;
    }
    node.innerHTML = products.map((product) => `
      <article class="product-card" tabindex="0" aria-label="${esc(product.name)}">
        <figure><img src="${esc(product.imageUrl)}" alt="${esc(product.name)}" loading="lazy" /></figure>
        <div class="product-card-body">
          <div class="product-meta"><span class="tag">${esc(product.sport)}</span><span class="data-pill">${money(product.finalPrice)}</span></div>
          <h3 class="product-title">${esc(product.name)}</h3>
          <p class="product-subtitle">${esc(product.team)} / ${esc(product.league)}</p>
          <div class="cart-item-actions">
            <button type="button" class="chip-btn mini-btn detail-btn" data-product-id="${esc(product.id)}">View details</button>
          </div>
        </div>
      </article>`).join("");
  }

  function recommendationCard(product) {
    const finalPrice = Number(product.price || 0) - (Number(product.price || 0) * Number(product.discountPercentage || 0)) / 100;
    return `
      <article class="product-card" tabindex="0" aria-label="${esc(product.name)} recommendation">
        <figure><img src="${esc(product.imageUrl || "")}" alt="${esc(product.name)}" loading="lazy" /></figure>
        <div class="product-card-body">
          <div class="product-meta"><span class="tag">${esc(product.sport)}</span><span class="data-pill">${money(finalPrice)}</span></div>
          <h3 class="product-title">${esc(product.name)}</h3>
          <p class="product-subtitle">${esc(product.team)} / ${esc(product.league)}</p>
        </div>
      </article>`;
  }

  function renderRecommendations(payload = null) {
    if (!payload || !payload.recommendations || !payload.recommendations.length) {
      ui.activeRecommendation.textContent = "No recommendations loaded";
      ui.recommendationsList.innerHTML = emptyState("No recommendations yet", "Tap Recommend on any jersey card and Python will score related picks for this shopper flow.");
      return;
    }
    ui.activeRecommendation.textContent = `${payload.recommendations.length} recommendations loaded`;
    ui.recommendationsList.innerHTML = payload.recommendations.map(recommendationCard).join("");
  }

  function reviewTemplates(product) {
    const footballReviews = [
      { name: "Aarav, Delhi", text: "Looks sharp in person and the fit works well with cargos and sneakers." },
      { name: "Kabir, Pune", text: "Feels premium without being overpriced. Exactly the kind of shirt I wear to screenings." },
      { name: "Rishi, Bengaluru", text: "Good fabric, clean sponsor print, and it does not feel like cheap fan merch." }
    ];
    const cricketReviews = [
      { name: "Harsh, Jaipur", text: "Lightweight, comfortable, and easy to wear beyond match day." },
      { name: "Naman, Mumbai", text: "Color is strong, print quality is solid, and the fit feels reliable." },
      { name: "Ishaan, Chandigarh", text: "Good pickup for the price and the detailing feels better than typical replicas." }
    ];
    return product.sport === "Football" ? footballReviews : cricketReviews;
  }

  function renderProductDetail(product) {
    const reviews = reviewTemplates(product);
    const related = state.allProducts.filter((item) => item.id !== product.id && item.sport === product.sport).slice(0, 3);
    ui.productDetailShell.classList.remove("hidden");
    ui.productDetailContent.innerHTML = `
      <div class="product-detail-media">
        <img src="${esc(product.imageUrl)}" alt="${esc(product.name)}" />
      </div>
      <div class="product-detail-copy">
        <div class="product-meta"><span class="tag">${esc(product.sport)}</span><span class="data-pill">${money(product.finalPrice)}</span></div>
        <h3 class="product-title">${esc(product.name)}</h3>
        <p class="product-subtitle">${esc(product.team)} / ${esc(product.league)}</p>
        <p class="product-desc">${esc(product.description || "A sharp supporter shirt for match days, screenings, and everyday rotation.")}</p>
        <label class="field">
          <span class="field-hint">Choose size</span>
          <select id="detail-size-select">${product.sizes.map((size) => `<option value="${esc(size)}">${esc(size)}</option>`).join("")}</select>
        </label>
        <div class="cart-item-actions">
          <button type="button" class="primary-btn add-cart-btn" data-product-id="${esc(product.id)}" data-size-source="detail">Add to cart</button>
        </div>
        <section>
          <div class="section-head compact"><div><h3>Reviews</h3><p class="mini-copy">What buyers care about: fit, feel, and whether it looks right in real life.</p></div></div>
          <div class="review-list">${reviews.map((review) => `<article class="review-card"><strong>${esc(review.name)}</strong><p>${esc(review.text)}</p></article>`).join("")}</div>
        </section>
        <section>
          <div class="section-head compact"><div><h3>Related picks</h3><p class="mini-copy">More from the same lane.</p></div></div>
          <div class="detail-related-grid">${related.map((item) => `<article class="review-card"><strong>${esc(item.name)}</strong><p>${esc(item.team)} / ${esc(item.league)}</p><button type="button" class="chip-btn mini-btn detail-btn" data-product-id="${esc(item.id)}">Open</button></article>`).join("")}</div>
        </section>
      </div>`;
  }

  function renderCart() {
    ui.cartTotal.textContent = money(state.cart.summary.total);
    if (!state.token) {
      ui.cartItems.innerHTML = emptyState("Login to start your cart", "Your saved sizes, totals, and orders will show up here once you sign in.", "Go to account", "jump-account");
      return;
    }
    if (!state.cart.items.length) {
      ui.cartItems.innerHTML = emptyState("Your cart is empty", "Pick a jersey, choose a size, and it will appear here instantly.", "Browse jerseys", "jump-shop");
      return;
    }
    ui.cartItems.innerHTML = state.cart.items.map((item) => `
      <article class="cart-item">
        <div class="cart-item-head"><strong>${esc(item.name)}</strong><span class="tag tag-neutral">${esc(item.size)}</span></div>
        <div class="cart-item-foot"><span>Qty ${item.quantity}</span><span>${money(item.unitPrice * item.quantity)}</span></div>
        <div class="cart-item-actions">
          <button type="button" class="chip-btn mini-btn cart-qty-btn" data-product-id="${esc(item.productId)}" data-size="${esc(item.size)}" data-delta="-1">Less</button>
          <button type="button" class="chip-btn mini-btn cart-qty-btn" data-product-id="${esc(item.productId)}" data-size="${esc(item.size)}" data-delta="1">More</button>
          <button type="button" class="ghost-inline mini-btn remove-cart-btn" data-product-id="${esc(item.productId)}" data-size="${esc(item.size)}">Remove</button>
        </div>
      </article>`).join("");
  }

  function renderOrders() {
    if (!state.token) {
      ui.ordersList.innerHTML = emptyState("No account session yet", "Log in and your order history will show up here.", "Go to account", "jump-account");
      return;
    }
    if (!state.orders.length) {
      ui.ordersList.innerHTML = emptyState("No orders yet", "When you place your first jersey order, delivery progress will appear here.", "Browse jerseys", "jump-shop");
      return;
    }
    ui.ordersList.innerHTML = state.orders.map((order) => `
      <article class="order-card">
        <div class="order-head"><span class="status-pill status-${esc(order.status)}">${esc(order.status)}</span><strong>${money(order.pricing.total)}</strong></div>
        <div class="order-meta"><span>${new Date(order.createdAt).toLocaleDateString("en-IN")}</span><span>${esc(order.payment.method)}</span><span>${esc(order.shippingAddress.city)}, ${esc(order.shippingAddress.state)}</span></div>
        <div class="cart-item-actions">
          <button type="button" class="chip-btn mini-btn invoice-btn" data-order-id="${esc(order._id)}">Generate invoice</button>
        </div>
      </article>`).join("");
  }

  function renderAdmin() {
    if (state.user?.role !== "admin") return;
    ui.adminStats.innerHTML = `
      <article class="stat-card"><span class="field-hint">Products</span><strong>${Number(state.adminStats.productCount || 0)}</strong></article>
      <article class="stat-card"><span class="field-hint">Orders</span><strong>${Number(state.adminStats.orderCount || 0)}</strong></article>
      <article class="stat-card"><span class="field-hint">Customers</span><strong>${Number(state.adminStats.userCount || 0)}</strong></article>
      <article class="stat-card"><span class="field-hint">Revenue</span><strong>${money(state.adminStats.revenue || 0)}</strong></article>`;

    ui.adminOrders.innerHTML = state.adminOrders.length ? state.adminOrders.map((order) => `
      <article class="admin-order-card">
        <div class="admin-order-head"><strong>${esc(order.customer.name)}</strong><span>${money(order.pricing.total)}</span></div>
        <p class="mini-copy">${esc(order.shippingAddress.city)}, ${esc(order.shippingAddress.state)} / ${esc(order.payment.method)}</p>
        <div class="admin-order-actions">
          <span class="status-pill status-${esc(order.status)}">${esc(order.status)}</span>
          <select class="admin-status-select" data-order-id="${esc(order._id)}">${["PLACED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].map((status) => `<option value="${status}" ${status === order.status ? "selected" : ""}>${status}</option>`).join("")}</select>
          <button type="button" class="chip-btn admin-status-btn" data-order-id="${esc(order._id)}">Save</button>
        </div>
      </article>`).join("") : emptyState("No admin orders yet", "New customer checkouts will land here with editable order status.");
  }

  function renderInventoryReport(result = null) {
    if (!result) {
      ui.inventoryReportOutput.innerHTML = emptyState("No report generated yet", "Run the inventory report to save a Python-generated low-stock file into the backend reports folder.");
      return;
    }
    const lowStockItems = result.report?.lowStockItems || [];
    ui.inventoryReportOutput.innerHTML = `
      <article class="order-card">
        <div class="order-head"><strong>Inventory report ready</strong><span class="tag">${lowStockItems.length} low stock</span></div>
        <p class="mini-copy">Saved report path</p>
        <div class="file-path">${esc(result.savedPath)}</div>
      </article>
      ${lowStockItems.length ? lowStockItems.map((item) => `
        <article class="cart-item">
          <div class="cart-item-head"><strong>${esc(item.name)}</strong><span class="tag tag-neutral">Stock ${esc(item.stock)}</span></div>
          <div class="cart-item-foot"><span>${esc(item.team)} / ${esc(item.sport)}</span><span>${money(item.price)}</span></div>
        </article>`).join("") : emptyState("No low-stock products", "Everything is comfortably above the current threshold.")}`;
  }

  function applyFilters() {
    const query = normalize(ui.search.value);
    const sport = ui.sport.value;
    const featured = ui.featured.checked;
    state.filteredProducts = state.allProducts.filter((product) => {
      const haystack = normalize(`${product.name} ${product.team} ${product.league} ${product.sport}`);
      return ["Football", "Cricket"].includes(product.sport) && (!query || haystack.includes(query) || haystack.split(" ").some((piece) => piece && piece[0] === query[0])) && (!sport || product.sport === sport) && (!featured || product.featured);
    });
    renderProducts();
    renderSectionGrid(ui.footballGrid, state.allProducts.filter((product) => product.sport === "Football").slice(0, 4), "No football jerseys yet", "Football drops will land here first.");
    renderSectionGrid(ui.cricketGrid, state.allProducts.filter((product) => product.sport === "Cricket").slice(0, 4), "No cricket picks yet", "Cricket shirts will appear here once stocked.");
    renderSectionGrid(
      ui.collectiblesGrid,
      state.allProducts.filter((product) => product.featured || /retro|signed|collector|limited/i.test(`${product.name} ${product.description}`)).slice(0, 4),
      "No collector pieces yet",
      "Retro, limited, and signed-style drops will show here."
    );
  }

  async function loadProducts(showSkeleton = true) {
    if (showSkeleton) renderProductSkeletons();
    state.allProducts = (await api("/api/products")).data;
    applyFilters();
  }

  async function loadCart() {
    if (!state.token) {
      state.cart = { items: [], summary: { total: 0, subtotal: 0, shippingFee: 0 } };
      renderCart();
      return;
    }
    state.cart = (await api("/api/cart")).data;
    renderCart();
  }

  async function loadOrders() {
    if (!state.token) {
      state.orders = [];
      renderOrders();
      return;
    }
    state.orders = (await api("/api/orders")).data;
    renderOrders();
  }

  async function loadAdmin() {
    if (state.user?.role !== "admin") return;
    const [stats, orders] = await Promise.all([api("/api/admin/stats"), api("/api/admin/orders")]);
    state.adminStats = stats.data;
    state.adminOrders = orders.data;
    renderAdmin();
  }

  async function loadRecommendations(productId) {
    ui.activeRecommendation.textContent = "Loading recommendations...";
    ui.recommendationsList.innerHTML = Array.from({ length: 3 }, () => `<article class="skeleton-card"><div class="skeleton skeleton-image"></div><div class="skeleton-body"><div class="skeleton skeleton-line medium"></div><div class="skeleton skeleton-line long"></div></div></article>`).join("");
    const payload = await api(`/api/products/${productId}/recommendations?limit=4`);
    renderRecommendations(payload.data);
  }

  function clearUndo() {
    if (state.pendingUndo?.timer) clearTimeout(state.pendingUndo.timer);
    state.pendingUndo = null;
    ui.undoStrip.classList.add("hidden");
    ui.undoStrip.innerHTML = "";
  }

  function showUndo(message, restore, commit) {
    clearUndo();
    state.pendingUndo = {
      timer: setTimeout(async () => {
        try {
          await commit();
        } catch (error) {
          toast("Could not finish that action", error.message, "error");
          await loadCart().catch(() => {});
        }
        clearUndo();
      }, 4500)
    };
    ui.undoStrip.classList.remove("hidden");
    ui.undoStrip.innerHTML = `<span>${esc(message)}</span><button type="button" class="undo-btn" id="undo-button">Undo</button>`;
    $("#undo-button").addEventListener("click", async () => {
      restore();
      clearUndo();
    });
  }

  function jump(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function addToCart(productId) {
    if (!state.token) return toast("Login required", "Sign in first and then your cart will update instantly.", "error");
    const product = state.allProducts.find((item) => item.id === productId);
    const detailButton = document.querySelector(`.add-cart-btn[data-product-id="${productId}"][data-size-source="detail"]`);
    const size = detailButton ? $("#detail-size-select")?.value || $(`#size-${CSS.escape(productId)}`).value : $(`#size-${CSS.escape(productId)}`).value;
    const existing = state.cart.items.find((item) => item.productId === productId && item.size === size);
    const next = existing ? state.cart.items.map((item) => item.productId === productId && item.size === size ? { ...item, quantity: item.quantity + 1 } : item) : [...state.cart.items, { productId, name: product.name, size, quantity: 1, unitPrice: product.finalPrice, imageUrl: product.imageUrl }];
    setCartItems(next);
    renderCart();
    toast("Added to cart", `${product.name} in size ${size} is in your cart.`);
    try {
      await api("/api/cart/items", { method: "POST", body: JSON.stringify({ productId, size, quantity: 1 }) });
      await loadCart();
    } catch (error) {
      toast("Cart update failed", error.message, "error");
      await loadCart();
    }
  }

  function openDetail(productId) {
    const product = state.allProducts.find((item) => item.id === productId);
    if (!product) {
      return;
    }
    renderProductDetail(product);
    jump("product-detail-section");
    if (state.token) {
      loadRecommendations(productId).catch((error) => toast("Could not load recommendations", error.message, "error"));
    } else {
      ui.activeRecommendation.textContent = `Based on ${product.name}`;
      loadRecommendations(productId).catch(() => {
        renderRecommendations();
      });
    }
  }

  function removeWithUndo(productId, size) {
    const previous = [...state.cart.items];
    const removed = previous.find((item) => item.productId === productId && item.size === size);
    setCartItems(previous.filter((item) => !(item.productId === productId && item.size === size)));
    renderCart();
    showUndo(`${removed.name} removed from cart`, () => { setCartItems(previous); renderCart(); }, async () => {
      await api(`/api/cart/items/${productId}`, { method: "DELETE", body: JSON.stringify({ size }) });
      await loadCart();
    });
  }

  async function updateQty(productId, size, delta) {
    const item = state.cart.items.find((entry) => entry.productId === productId && entry.size === size);
    if (!item) return;
    if (item.quantity + delta <= 0) return removeWithUndo(productId, size);
    const quantity = item.quantity + delta;
    setCartItems(state.cart.items.map((entry) => entry.productId === productId && entry.size === size ? { ...entry, quantity } : entry));
    renderCart();
    try {
      await api(`/api/cart/items/${productId}`, { method: "PATCH", body: JSON.stringify({ size, quantity }) });
      await loadCart();
    } catch (error) {
      toast("Could not update quantity", error.message, "error");
      await loadCart();
    }
  }

  async function submitAuth(event) {
    event.preventDefault();
    clearErrors(ui.authForm);
    const email = $("#auth-email").value.trim();
    const password = $("#auth-password").value;
    const name = $("#auth-name").value.trim();
    const mobile = phone($("#auth-phone").value);
    if (!/\S+@\S+\.\S+/.test(email)) fieldError("auth-email", "Enter a valid email address.");
    if (password.length < 6) fieldError("auth-password", "Use at least 6 characters.");
    if (state.authMode === "register" && !name) fieldError("auth-name", "Full name is required.");
    if (state.authMode === "register" && mobile.length !== 10) fieldError("auth-phone", "Use a 10-digit Indian mobile number.");
    if ($(".field.is-invalid")) return toast("Check the form", "A few account fields still need attention.", "error");
    const button = $("#auth-submit");
    setBusy(button, true, "Continue", state.authMode === "register" ? "Creating account..." : "Logging in...");
    try {
      const response = await api(state.authMode === "register" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify(state.authMode === "register" ? { name, email, phone: mobile, password } : { email, password })
      });
      state.user = response.data.user;
      state.token = response.data.token;
      persistSession();
      renderAccount();
      renderAdminVisibility();
      toast("Welcome in", response.message);
      await Promise.all([loadCart(), loadOrders(), loadAdmin()]);
    } finally {
      setBusy(button, false, "Continue", "Working...");
    }
  }

  async function submitCheckout(event) {
    event.preventDefault();
    clearErrors(ui.checkoutForm);
    const fullName = $("#checkout-name").value.trim();
    const mobile = phone($("#checkout-phone").value);
    const addressLine1 = $("#checkout-address1").value.trim();
    const city = $("#checkout-city").value.trim();
    const stateName = $("#checkout-state").value.trim();
    const postalCode = pin($("#checkout-postal").value);
    if (!fullName) fieldError("checkout-name", "Full name is required.");
    if (mobile.length !== 10) fieldError("checkout-phone", "Use a 10-digit Indian mobile number.");
    if (!addressLine1) fieldError("checkout-address1", "Address line 1 is required.");
    if (!city) fieldError("checkout-city", "City is required.");
    if (!stateName) fieldError("checkout-state", "State is required.");
    if (postalCode.length !== 6) fieldError("checkout-postal", "Use a 6-digit PIN code.");
    if ($(".field.is-invalid")) return toast("Checkout needs a few fixes", "Address and phone details need to be valid before placing the order.", "error");
    const button = $("#checkout-submit");
    setBusy(button, true, "Place order", "Placing order...");
    try {
      await api("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          shippingAddress: { fullName, phone: mobile, addressLine1, addressLine2: $("#checkout-address2").value.trim(), city, state: stateName, postalCode, country: "India" },
          paymentMethod: $("#checkout-payment").value
        })
      });
      ui.checkoutForm.reset();
      toast("Order placed", "Your order is now in the system and the cart has been cleared.");
      await Promise.all([loadCart(), loadOrders(), loadProducts(false), loadAdmin()]);
    } finally {
      setBusy(button, false, "Place order", "Placing order...");
    }
  }

  async function submitProduct(event) {
    event.preventDefault();
    clearErrors(ui.productForm);
    ["product-name", "product-sport", "product-team", "product-league", "product-stock", "product-price"].forEach((id) => {
      if (!document.getElementById(id).value.trim()) fieldError(id, "This field is required.");
    });
    if ($(".field.is-invalid")) return toast("Product form needs more detail", "Fill the required admin fields before creating a jersey.", "error");
    const button = $("#product-submit");
    setBusy(button, true, "Create product", "Creating...");
    try {
      await api("/api/admin/products", {
        method: "POST",
        body: JSON.stringify({
          name: $("#product-name").value.trim(),
          sport: $("#product-sport").value.trim(),
          team: $("#product-team").value.trim(),
          league: $("#product-league").value.trim(),
          price: Number($("#product-price").value),
          discountPercentage: Number($("#product-discount").value || 0),
          sizes: $("#product-sizes").value.split(",").map((item) => item.trim()).filter(Boolean),
          stock: Number($("#product-stock").value),
          imageUrl: $("#product-image").value.trim(),
          description: $("#product-description").value.trim()
        })
      });
      ui.productForm.reset();
      toast("Product created", "The new jersey is live in the catalog.");
      await Promise.all([loadProducts(false), loadAdmin()]);
    } finally {
      setBusy(button, false, "Create product", "Creating...");
    }
  }

  async function updateAdminStatus(orderId) {
    const select = document.querySelector(`.admin-status-select[data-order-id="${orderId}"]`);
    const previous = [...state.adminOrders];
    state.adminOrders = state.adminOrders.map((order) => order._id === orderId ? { ...order, status: select.value } : order);
    renderAdmin();
    try {
      await api(`/api/admin/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status: select.value }) });
      toast("Order updated", `Status changed to ${select.value}.`);
      await loadAdmin();
    } catch (error) {
      state.adminOrders = previous;
      renderAdmin();
      toast("Could not update order", error.message, "error");
    }
  }

  async function generateInvoice(orderId, button) {
    setBusy(button, true, "Generate invoice", "Generating...");
    try {
      const payload = await api(`/api/orders/${orderId}/invoice`);
      toast("Invoice generated", `Saved to ${payload.data.savedPath}`);
      const orderCard = button.closest(".order-card");
      if (orderCard && !orderCard.querySelector(".file-path")) {
        orderCard.insertAdjacentHTML("beforeend", `<div class="file-path">${esc(payload.data.savedPath)}</div>`);
      }
    } finally {
      setBusy(button, false, "Generate invoice", "Generating...");
    }
  }

  async function generateInventoryReport(button) {
    const threshold = Number(ui.reportThreshold.value || 10);
    setBusy(button, true, "Generate report", "Generating...");
    try {
      const payload = await api(`/api/admin/reports/inventory?lowStockThreshold=${encodeURIComponent(threshold)}`);
      renderInventoryReport(payload.data);
      toast("Inventory report ready", "Python generated and saved a fresh inventory report.");
    } finally {
      setBusy(button, false, "Generate report", "Generating...");
    }
  }

  function bindEvents() {
    $("#theme-toggle").addEventListener("click", () => { state.theme = state.theme === "dark" ? "light" : "dark"; applyTheme(); });
    $("#shop-now").addEventListener("click", () => jump("main-content"));
    $("#view-orders").addEventListener("click", () => jump("orders-section"));
    $("#account-jump").addEventListener("click", () => jump("account-section"));
    $("#cart-jump").addEventListener("click", () => jump("cart-section"));
    $("#admin-jump").addEventListener("click", () => jump("admin-section"));
    $("#nav-new-arrivals").addEventListener("click", () => jump("new-arrivals-section"));
    $("#nav-football").addEventListener("click", () => jump("football-section"));
    $("#nav-cricket").addEventListener("click", () => jump("cricket-section"));
    $("#nav-collectibles").addEventListener("click", () => jump("collectibles-section"));
    ui.closeProductDetail.addEventListener("click", () => ui.productDetailShell.classList.add("hidden"));
    $$("[data-auth-mode]").forEach((button) => button.addEventListener("click", () => { clearErrors(ui.authForm); setAuthMode(button.dataset.authMode); }));
    $("#logout-btn").addEventListener("click", () => {
      clearUndo();
      state.user = null;
      state.token = "";
      state.orders = [];
      state.adminOrders = [];
      setCartItems([]);
      persistSession();
      renderAccount();
      renderAdminVisibility();
      $("#admin-jump").classList.add("hidden");
      renderCart();
      renderOrders();
      renderAdmin();
      toast("Logged out", "Your local session has been cleared.");
    });
    $("#refresh-products").addEventListener("click", () => loadProducts().catch((error) => toast("Could not refresh products", error.message, "error")));
    $("#refresh-orders").addEventListener("click", () => loadOrders().catch((error) => toast("Could not refresh orders", error.message, "error")));
    $("#refresh-admin").addEventListener("click", () => loadAdmin().catch((error) => toast("Could not refresh admin", error.message, "error")));
    ui.search.addEventListener("input", applyFilters);
    ui.sport.addEventListener("change", applyFilters);
    ui.featured.addEventListener("change", applyFilters);
    $("#auth-phone").addEventListener("input", (event) => { event.target.value = phone(event.target.value); fieldError("auth-phone", !event.target.value || event.target.value.length === 10 ? "" : "Use a 10-digit Indian mobile number."); });
    $("#checkout-phone").addEventListener("input", (event) => { event.target.value = phone(event.target.value); fieldError("checkout-phone", !event.target.value || event.target.value.length === 10 ? "" : "Use a 10-digit Indian mobile number."); });
    $("#checkout-postal").addEventListener("input", (event) => { event.target.value = pin(event.target.value); fieldError("checkout-postal", !event.target.value || event.target.value.length === 6 ? "" : "Use a 6-digit PIN code."); });
    ui.authForm.addEventListener("submit", (event) => submitAuth(event).catch((error) => toast("Account request failed", error.message, "error")));
    ui.checkoutForm.addEventListener("submit", (event) => submitCheckout(event).catch((error) => toast("Checkout failed", error.message, "error")));
    ui.productForm.addEventListener("submit", (event) => submitProduct(event).catch((error) => toast("Product creation failed", error.message, "error")));
    $("#run-report").addEventListener("click", () => generateInventoryReport($("#run-report")).catch((error) => toast("Report generation failed", error.message, "error")));
    document.body.addEventListener("click", (event) => {
      const add = event.target.closest(".add-cart-btn");
      const detail = event.target.closest(".detail-btn");
      const remove = event.target.closest(".remove-cart-btn");
      const qty = event.target.closest(".cart-qty-btn");
      const admin = event.target.closest(".admin-status-btn");
      const invoice = event.target.closest(".invoice-btn");
      const empty = event.target.closest("[data-empty-action]");
      if (add) addToCart(add.dataset.productId);
      if (detail) openDetail(detail.dataset.productId);
      if (remove) removeWithUndo(remove.dataset.productId, remove.dataset.size);
      if (qty) updateQty(qty.dataset.productId, qty.dataset.size, Number(qty.dataset.delta));
      if (admin) updateAdminStatus(admin.dataset.orderId);
      if (invoice) generateInvoice(invoice.dataset.orderId, invoice).catch((error) => toast("Invoice generation failed", error.message, "error"));
      if (empty?.dataset.emptyAction === "clear-filters") { ui.search.value = ""; ui.sport.value = ""; ui.featured.checked = false; applyFilters(); }
      if (empty?.dataset.emptyAction === "jump-account") jump("account-section");
      if (empty?.dataset.emptyAction === "jump-shop") jump("main-content");
    });
  }

  async function boot() {
    applyTheme();
    setAuthMode("login");
    renderAccount();
    renderAdminVisibility();
    $("#admin-jump").classList.toggle("hidden", state.user?.role !== "admin");
    renderCart();
    renderOrders();
    renderAdmin();
    renderRecommendations();
    renderInventoryReport();
    bindEvents();
    renderProductSkeletons();
    try {
      await Promise.all([loadProducts(false), loadCart(), loadOrders(), loadAdmin()]);
    } catch (error) {
      toast("Initial load incomplete", error.message, "error");
    }
  }

  boot();
})();
