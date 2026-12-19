// Runs before Claude edits a file: blocks edits to .env files and generated migrations.
let input = "";
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  let filePath = "";
  try {
    filePath = (JSON.parse(input)?.tool_input?.file_path ?? "").replace(/\\/g, "/");
  } catch {
    process.exit(0);
  }

  if (/(^|\/)\.env/.test(filePath)) {
    console.error("Editing .env files is blocked.");
    process.exit(2);
  }

  if (/(^|\/)drizzle\/.*\.sql$/.test(filePath)) {
    console.error(
      "Do not edit generated migrations. Change src/db/schema.ts and run pnpm db:generate."
    );
    process.exit(2);
  }

  process.exit(0);
});
