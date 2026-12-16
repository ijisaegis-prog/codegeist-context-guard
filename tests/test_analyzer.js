const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeIssueContext } = require("../src/index.js");

test("flags missing acceptance criteria and short description", () => {
  const res = analyzeIssueContext("Fix login", "short");
  assert.equal(res.ready, false);
  assert.ok(res.findings.includes("MISSING_ACCEPTANCE_CRITERIA"));
  assert.ok(res.findings.includes("INSUFFICIENT_CONTEXT"));
});

test("passes complete issue with acceptance criteria", () => {
  const res = analyzeIssueContext(
    "Add OAuth2 PKCE",
    "Acceptance criteria: users can sign in via OAuth2 PKCE without storing secrets."
  );
  assert.equal(res.ready, true);
  assert.equal(res.riskScore, 0);
});
