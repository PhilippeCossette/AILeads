// Runs after Claude edits a file: formats it with Prettier.
import { execSync } from "node:child_process";

let input = "";
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  try {
    const filePath = JSON.parse(input)?.tool_input?.file_path ?? "";
    if (/\.(ts|tsx|js|jsx|json|css|md)$/.test(filePath)) {
      execSync(`npx prettier --write "${filePath}"`, { stdio: "ignore" });
    }
  } catch {
    // Never block Claude if formatting fails.
  }
  process.exit(0);
});
