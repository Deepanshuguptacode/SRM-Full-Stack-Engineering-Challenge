require("dotenv").config();
const { createApp, readIdentityFromEnv } = require("./app");

const port = Number(process.env.PORT || 3000);
const app = createApp({
  identity: readIdentityFromEnv(process.env),
  serveFrontend: true
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`BFHL API server running on port ${port}`);
});
