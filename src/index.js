function analyzeIssueContext(summary, description) {
  const text = `${summary || ""} ${description || ""}`.toLowerCase();
  const findings = [];
  if (!text.includes("acceptance") && !text.includes("criteria")) {
    findings.push("MISSING_ACCEPTANCE_CRITERIA");
  }
  if (/(api_key=|secret=|password=|token=|ghp_|sk-|akia[0-9a-z]{16})/.test(text)) {
    findings.push("POTENTIAL_SECRET_EXPOSURE");
  }
  if ((description || "").trim().length < 20) {
    findings.push("INSUFFICIENT_CONTEXT");
  }
  return {
    ready: findings.length === 0,
    riskScore: findings.length * 30,
    findings,
  };
}

exports.analyzeIssueContext = analyzeIssueContext;

exports.handler = async (req) => {
  const { summary = "", description = "" } = req.payload || {};
  return analyzeIssueContext(summary, description);
};
