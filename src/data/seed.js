const { randomUUID } = require("crypto");

const products = [
  {
    id: randomUUID(),
    name: "India Cricket ODI Jersey 2026",
    slug: "india-cricket-odi-jersey-2026",
    sport: "Cricket",
    team: "India",
    league: "International",
    price: 1899,
    discountPercentage: 10,
    sizes: ["S", "M", "L", "XL", "XXL"],
    stock: 40,
    material: "Polyester Dry-Fit",
    color: "Blue",
    brand: "FanEdge",
    imageUrl: "https://example.com/images/india-cricket-odi-jersey.jpg",
    description: "Official-inspired blue jersey for cricket fans with sweat-wicking fabric."
  },
  {
    id: randomUUID(),
    name: "Mumbai Football Club Home Jersey",
    slug: "mumbai-football-club-home-jersey",
    sport: "Football",
    team: "Mumbai FC",
    league: "Indian League",
    price: 1499,
    discountPercentage: 0,
    sizes: ["S", "M", "L", "XL"],
    stock: 28,
    material: "Recycled Polyester",
    color: "Navy Blue",
    brand: "StadiumX",
    imageUrl: "https://example.com/images/mumbai-fc-home-jersey.jpg",
    description: "Breathable home jersey built for match day and everyday wear."
  },
  {
    id: randomUUID(),
    name: "Kabaddi Pro Team Jersey",
    slug: "kabaddi-pro-team-jersey",
    sport: "Kabaddi",
    team: "Jaipur Panthers",
    league: "Pro Kabaddi",
    price: 1299,
    discountPercentage: 5,
    sizes: ["M", "L", "XL"],
    stock: 22,
    material: "Stretch Microfiber",
    color: "Orange",
    brand: "ArenaKit",
    imageUrl: "https://example.com/images/kabaddi-pro-jersey.jpg",
    description: "Lightweight kabaddi jersey with stretch panels for comfort."
  },
  {
    id: randomUUID(),
    name: "Chennai Super Strikers Fan Jersey",
    slug: "chennai-super-strikers-fan-jersey",
    sport: "Cricket",
    team: "Chennai Super Strikers",
    league: "T20",
    price: 1699,
    discountPercentage: 12,
    sizes: ["S", "M", "L", "XL", "XXL"],
    stock: 55,
    material: "Quick-Dry Polyester",
    color: "Yellow",
    brand: "FanEdge",
    imageUrl: "https://example.com/images/chennai-fan-jersey.jpg",
    description: "Bold yellow supporter jersey for T20 season excitement."
  }
];

const users = [];
const carts = new Map();
const orders = [];

module.exports = {
  products,
  users,
  carts,
  orders
};
