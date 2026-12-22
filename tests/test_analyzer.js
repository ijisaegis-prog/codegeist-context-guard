const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeIssueContext, handler } = require("../src/index.js");

test("flags missing acceptance criteria and short description", () => {
  const res = analyzeIssueContext("Fix login", "short");
  assert.equal(res.ready, false);
  assert.ok(res.findings.includes("MISSING_ACCEPTANCE_CRITERIA"));
  assert.ok(res.findings.includes("INSUFFICIENT_CONTEXT"));
  assert.ok(res.riskScore >= 55);
});

test("passes complete issue with acceptance criteria and test plan", () => {
  const res = analyzeIssueContext(
    "Add OAuth2 PKCE",
    "Acceptance criteria: users can sign in via OAuth2 PKCE without storing secrets. Test plan: run unit tests."
  );
  assert.equal(res.ready, true);
  assert.equal(res.riskScore, 0);
  assert.equal(res.severity, "LOW");
});

test("detects secret exposure and ambiguous scope", () => {
  const res = analyzeIssueContext(
    "Deploy webhook",
    "Acceptance criteria: webhook works. Test: manual. api_key=sk-1234567890abcdef1234 TBD"
  );
  assert.equal(res.ready, false);
  assert.ok(res.findings.includes("POTENTIAL_SECRET_EXPOSURE"));
  assert.ok(res.findings.includes("AMBIGUOUS_SCOPE"));
  assert.ok(res.matchedSecrets.includes("OPENAI_KEY"));
  assert.equal(res.severity, "HIGH");
});

test("malformed and absent Forge payloads fail closed without throwing", async () => {
  const missing = await handler();
  assert.equal(missing.ready, false);
  assert.ok(missing.findings.includes("INSUFFICIENT_CONTEXT"));

  const malformed = await handler({ payload: { summary: { unexpected: true }, description: null } });
  assert.equal(malformed.ready, false);
  assert.equal(malformed.summaryLength, 0);
  assert.equal(malformed.descriptionLength, 0);

  const direct = analyzeIssueContext(null, 123);
  assert.equal(direct.ready, false);
  assert.deepEqual(direct.matchedSecrets, []);
});
