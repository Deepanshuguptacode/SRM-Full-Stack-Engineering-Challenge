const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const { createApp } = require("../src/app");

const identity = {
  user_id: "johndoe_17091999",
  email_id: "john.doe@college.edu",
  college_roll_number: "21CS1001"
};

function getTestApp() {
  return createApp({
    identity,
    serveFrontend: false
  });
}

test("POST /bfhl returns 200 with expected schema fields", async () => {
  const app = getTestApp();

  const response = await request(app)
    .post("/bfhl")
    .set("Content-Type", "application/json")
    .send({ data: ["A->B", "B->C"] });

  assert.equal(response.status, 200);
  assert.equal(response.body.user_id, identity.user_id);
  assert.equal(response.body.email_id, identity.email_id);
  assert.equal(response.body.college_roll_number, identity.college_roll_number);

  assert.ok(Array.isArray(response.body.hierarchies));
  assert.ok(Array.isArray(response.body.invalid_entries));
  assert.ok(Array.isArray(response.body.duplicate_edges));
  assert.equal(typeof response.body.summary, "object");
});

test("POST /bfhl rejects invalid payload shape", async () => {
  const app = getTestApp();

  const response = await request(app)
    .post("/bfhl")
    .set("Content-Type", "application/json")
    .send({ wrong: [] });

  assert.equal(response.status, 400);
  assert.match(response.body.error, /Invalid payload/i);
});

test("POST /bfhl rejects malformed json", async () => {
  const app = getTestApp();

  const response = await request(app)
    .post("/bfhl")
    .set("Content-Type", "application/json")
    .send('{"data": ["A->B"');

  assert.equal(response.status, 400);
  assert.match(response.body.error, /Malformed JSON/i);
});

test("CORS is enabled on /bfhl", async () => {
  const app = getTestApp();

  const response = await request(app)
    .post("/bfhl")
    .set("Origin", "https://example.com")
    .set("Content-Type", "application/json")
    .send({ data: ["A->B"] });

  assert.equal(response.status, 200);
  assert.equal(response.headers["access-control-allow-origin"], "*");
});

test("OPTIONS /bfhl supports preflight requests", async () => {
  const app = getTestApp();

  const response = await request(app)
    .options("/bfhl")
    .set("Origin", "https://example.com")
    .set("Access-Control-Request-Method", "POST");

  assert.ok(response.status === 204 || response.status === 200);
  assert.ok((response.headers["access-control-allow-methods"] || "").includes("POST"));
});
