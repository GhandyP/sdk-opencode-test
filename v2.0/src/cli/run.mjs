import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson } from "../utils/json.mjs";
import { gradeExam } from "../pipelines/grade-exam.mjs";
import { reportToConsole } from "../reports/console-reporter.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const resolveInput = (inputArg) => {
  if (!inputArg) {
    return path.join(__dirname, "..", "data", "sample-biology-exam.json");
  }
  return path.isAbsolute(inputArg)
    ? inputArg
    : path.join(process.cwd(), inputArg);
};

export const run = async () => {
  const inputPath = resolveInput(process.argv[2]);
  const examData = await readJson(inputPath);
  let close;

  try {
    const session = await gradeExam(examData);
    close = session.close;
    reportToConsole(session.results, session.summary);
  } finally {
    if (close) {
      await close();
    }
  }
};
