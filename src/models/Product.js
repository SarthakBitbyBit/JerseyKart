const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    sport: {
      type: String,
      required: true,
      trim: true
    },
    team: {
      type: String,
      required: true,
      trim: true
    },
    league: {
      type: String,
      required: true,
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    discountPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    sizes: {
      type: [String],
      default: ["S", "M", "L", "XL"]
    },
    stock: {
      type: Number,
      required: true,
      min: 0
    },
    material: {
      type: String,
      default: ""
    },
    color: {
      type: String,
      default: ""
    },
    brand: {
      type: String,
      default: ""
    },
    imageUrl: {
      type: String,
      default: ""
    },
    description: {
      type: String,
      default: ""
    },
    featured: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Product", productSchema);
