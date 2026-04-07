const path = require("path");
const { spawn } = require("child_process");
const { createHttpError } = require("./httpError");

function runPythonScript(scriptName, payload) {
  const scriptPath = path.join(__dirname, "..", "..", "python_service", scriptName);

  return new Promise((resolve, reject) => {
    const child = spawn("python", [scriptPath], {
      cwd: path.join(__dirname, "..", "..")
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      reject(createHttpError(500, `Could not start Python commerce service: ${error.message}`));
    });

    child.on("close", (code) => {
      let parsedOutput;
      try {
        parsedOutput = stdout ? JSON.parse(stdout) : null;
      } catch (_error) {
        return reject(
          createHttpError(
            500,
            `Python commerce service returned invalid JSON${stderr ? `: ${stderr.trim()}` : ""}`
          )
        );
      }

      if (code !== 0 || !parsedOutput || parsedOutput.success === false) {
        return reject(
          createHttpError(
            500,
            parsedOutput?.message || stderr.trim() || "Python commerce service failed"
          )
        );
      }

      return resolve(parsedOutput);
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

function runPythonInvoiceGenerator(orderPayload) {
  return runPythonScript("generate_invoice.py", orderPayload);
}

function runPythonRecommendationEngine(payload) {
  return runPythonScript("generate_recommendations.py", payload);
}

module.exports = {
  runPythonInvoiceGenerator,
  runPythonRecommendationEngine
};
