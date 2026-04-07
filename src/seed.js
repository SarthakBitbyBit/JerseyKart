const bcrypt = require("bcryptjs");
const Product = require("./models/Product");
const User = require("./models/User");
const Cart = require("./models/Cart");
const seedProducts = require("./data/seedProducts");
const config = require("./config");

async function seedDatabase() {
  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    await Product.insertMany(seedProducts);
  }

  const adminEmail = config.adminEmail.toLowerCase();
  let admin = await User.findOne({ email: adminEmail });

  if (!admin) {
    const passwordHash = await bcrypt.hash(config.adminPassword, 10);
    admin = await User.create({
      name: "Site Admin",
      email: adminEmail,
      phone: "9999999999",
      passwordHash,
      role: "admin"
    });
  }

  const adminCart = await Cart.findOne({ user: admin._id });
  if (!adminCart) {
    await Cart.create({ user: admin._id, items: [] });
  }
}

module.exports = {
  seedDatabase
};
