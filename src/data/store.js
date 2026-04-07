const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");
const seed = require("./seed");

const store = {
  products: seed.products,
  users: seed.users,
  carts: seed.carts,
  orders: seed.orders
};

async function createUser({ name, email, password, phone }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: randomUUID(),
    name,
    email: email.toLowerCase(),
    phone,
    passwordHash,
    createdAt: new Date().toISOString()
  };

  store.users.push(user);
  store.carts.set(user.id, []);
  return sanitizeUser(user);
}

function findUserByEmail(email) {
  return store.users.find((user) => user.email === email.toLowerCase());
}

function findUserById(userId) {
  return store.users.find((user) => user.id === userId);
}

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function listProducts(filters = {}) {
  const search = (filters.search || "").trim().toLowerCase();

  return store.products.filter((product) => {
    const matchesSport = !filters.sport || product.sport.toLowerCase() === filters.sport.toLowerCase();
    const matchesTeam = !filters.team || product.team.toLowerCase().includes(filters.team.toLowerCase());
    const matchesSize = !filters.size || product.sizes.includes(filters.size.toUpperCase());
    const matchesSearch =
      !search ||
      product.name.toLowerCase().includes(search) ||
      product.team.toLowerCase().includes(search) ||
      product.sport.toLowerCase().includes(search);

    return matchesSport && matchesTeam && matchesSize && matchesSearch;
  });
}

function getProductById(productId) {
  return store.products.find((product) => product.id === productId);
}

function getCart(userId) {
  if (!store.carts.has(userId)) {
    store.carts.set(userId, []);
  }

  return store.carts.get(userId);
}

function setCart(userId, items) {
  store.carts.set(userId, items);
}

function createOrder(orderPayload) {
  const order = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: "PLACED",
    ...orderPayload
  };

  store.orders.push(order);
  return order;
}

function listOrdersByUser(userId) {
  return store.orders.filter((order) => order.userId === userId);
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  sanitizeUser,
  listProducts,
  getProductById,
  getCart,
  setCart,
  createOrder,
  listOrdersByUser
};
