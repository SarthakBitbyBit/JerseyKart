const jwt = require("jsonwebtoken");
const config = require("../config");

function generateToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    },
    config.jwtSecret,
    {
      expiresIn: "7d"
    }
  );
}

module.exports = {
  generateToken
};
