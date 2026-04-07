const mongoose = require("mongoose");
const config = require("./config");

let hasConnected = false;

async function connectDatabase() {
  if (hasConnected) {
    return mongoose.connection;
  }

  await mongoose.connect(config.mongoUri, {
    dbName: config.mongoDbName
  });

  hasConnected = true;
  return mongoose.connection;
}

module.exports = {
  connectDatabase
};
