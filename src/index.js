const SECRET_PATTERNS = [
  { name: "AWS_ACCESS_KEY", regex: /akia[0-9a-z]{16}/i },
  { name: "GITHUB_TOKEN", regex: /ghp_[0-9a-z]{20,}/i },
  { name: "OPENAI_KEY", regex: /sk-[0-9a-z]{16,}/i },
  { name: "GENERIC_SECRET", regex: /(api_key|secret|password|token)\s*=\s*\S+/i },
  { name: "PRIVATE_KEY", regex: /-----begin (rsa |ec |openssh )?private key-----/i },
];

const VAGUE_TERMS = ["tbd", "todo", "fix this", "asap", "later", "stuff"];

function analyzeIssueContext(summary, description) {
  // Treat malformed payload fields as empty input instead of throwing inside
  // the Forge handler. Never stringify arbitrary objects into analysis text.
  const safeSummary = typeof summary === "string" ? summary.trim() : "";
  const safeDesc = typeof description === "string" ? description.trim() : "";
  const text = `${safeSummary} ${safeDesc}`.toLowerCase();

  const findings = [];
  const recommendations = [];
  let riskScore = 0;

  if (!text.includes("acceptance") && !text.includes("criteria") && !text.includes("given ") && !text.includes("when ")) {
    findings.push("MISSING_ACCEPTANCE_CRITERIA");
    recommendations.push("Add explicit Acceptance Criteria (Given/When/Then or bulleted checklist).");
    riskScore += 30;
  }

  const matchedSecrets = SECRET_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.name);
  if (matchedSecrets.length > 0) {
    findings.push("POTENTIAL_SECRET_EXPOSURE");
    recommendations.push(`Remove or rotate exposed credentials (${matchedSecrets.join(", ")}) before sharing.`);
    riskScore += 45;
  }

  if (safeDesc.length < 20) {
    findings.push("INSUFFICIENT_CONTEXT");
    recommendations.push("Expand the issue description with reproduction steps, scope, and expected behavior.");
    riskScore += 25;
  }

  if (!text.includes("test") && !text.includes("verify") && !text.includes("qa")) {
    findings.push("MISSING_TEST_PLAN");
    recommendations.push("Specify unit/integration test coverage or verification steps.");
    riskScore += 15;
  }

  if (VAGUE_TERMS.some((term) => text.includes(term))) {
    findings.push("AMBIGUOUS_SCOPE");
    recommendations.push("Replace placeholder terms (TBD/TODO/ASAP) with concrete deliverables.");
    riskScore += 15;
  }

  riskScore = Math.min(100, riskScore);
  const severity =
    riskScore >= 70 ? "CRITICAL" : riskScore >= 40 ? "HIGH" : riskScore >= 15 ? "MEDIUM" : "LOW";

  return {
    ready: findings.length === 0,
    riskScore,
    severity,
    findings,
    matchedSecrets,
    recommendations,
    summaryLength: safeSummary.length,
    descriptionLength: safeDesc.length,
  };
}

exports.analyzeIssueContext = analyzeIssueContext;

exports.handler = async (req) => {
  const payload = req && req.payload && typeof req.payload === "object" ? req.payload : {};
  const { summary = "", description = "" } = payload;
  return analyzeIssueContext(summary, description);
};
