const path = require("path");
const { spawn } = require("child_process");
const { createHttpError } = require("./httpError");

function runPythonInventoryReport(payload) {
  const scriptPath = path.join(__dirname, "..", "..", "python_service", "generate_inventory_report.py");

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
      reject(createHttpError(500, `Could not start Python report service: ${error.message}`));
    });

    child.on("close", (code) => {
      let parsedOutput;
      try {
        parsedOutput = stdout ? JSON.parse(stdout) : null;
      } catch (_error) {
        return reject(
          createHttpError(
            500,
            `Python report service returned invalid JSON${stderr ? `: ${stderr.trim()}` : ""}`
          )
        );
      }

      if (code !== 0 || !parsedOutput || parsedOutput.success === false) {
        return reject(
          createHttpError(
            500,
            parsedOutput?.message || stderr.trim() || "Python report service failed"
          )
        );
      }

      return resolve(parsedOutput);
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

module.exports = {
  runPythonInventoryReport
};
