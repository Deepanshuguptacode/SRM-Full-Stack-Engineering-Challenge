const express = require("express");
const cors = require("cors");
const path = require("path");

const { buildBfhlResponse } = require("./bfhlService");

const DEFAULT_IDENTITY = {
  user_id: "fullname_ddmmyyyy",
  email_id: "your.college.email@college.edu",
  college_roll_number: "YOUR_ROLL_NUMBER"
};

function readIdentityFromEnv(env = process.env) {
  return {
    user_id: env.USER_ID || DEFAULT_IDENTITY.user_id,
    email_id: env.EMAIL_ID || DEFAULT_IDENTITY.email_id,
    college_roll_number: env.COLLEGE_ROLL_NUMBER || DEFAULT_IDENTITY.college_roll_number
  };
}

function createApp(options = {}) {
  const {
    identity = readIdentityFromEnv(),
    serveFrontend = false
  } = options;

  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.post("/bfhl", (req, res) => {
    if (!req.body || !Array.isArray(req.body.data)) {
      return res.status(400).json({
        error: "Invalid payload. Expected { \"data\": [...] } with data as an array of strings."
      });
    }

    const response = buildBfhlResponse(req.body.data, identity);
    return res.status(200).json(response);
  });

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({
        error: "Malformed JSON body."
      });
    }

    return next(error);
  });

  if (serveFrontend) {
    const publicPath = path.join(__dirname, "..", "public");
    app.use(express.static(publicPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(publicPath, "index.html"));
    });
  }

  return app;
}

module.exports = {
  createApp,
  readIdentityFromEnv
};
