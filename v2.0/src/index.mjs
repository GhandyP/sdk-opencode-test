import "dotenv/config";
import { run } from "./cli/run.mjs";

run().catch((error) => {
  console.error("Failed to evaluate biology exam:", error.message);
  process.exitCode = 1;
});
