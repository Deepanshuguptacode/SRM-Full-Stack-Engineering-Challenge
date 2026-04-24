const { buildBfhlResponse } = require("../src/bfhlService");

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

function sendCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

module.exports = (req, res) => {
  sendCorsHeaders(res);

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? safeParseJson(req.body) : req.body;
  if (!body || !Array.isArray(body.data)) {
    return res.status(400).json({
      error: "Invalid payload. Expected { \"data\": [...] } with data as an array of strings."
    });
  }

  const response = buildBfhlResponse(body.data, readIdentityFromEnv());
  return res.status(200).json(response);
};

function safeParseJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
