const app = require("./app");
const config = require("./config");
const { connectDatabase } = require("./db");
const { seedDatabase } = require("./seed");

async function startServer() {
  await connectDatabase();
  await seedDatabase();

  app.listen(config.port, () => {
    console.log(`Sports jersey backend listening on port ${config.port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
