const fs = require("node:fs");
const path = require("node:path");

const envPath = path.resolve(__dirname, "..", ".env");

function setEnvValues(values) {
  let envText = fs.readFileSync(envPath, "utf-8");
  for (const [key, value] of Object.entries(values)) {
    const regex = new RegExp(`^${key}=.*$`, "m");
    const line = `${key}=${value}`;
    envText = regex.test(envText) ? envText.replace(regex, () => line) : `${envText}\n${line}`;
  }
  fs.writeFileSync(envPath, envText, "utf-8");
}

module.exports = { setEnvValues };
