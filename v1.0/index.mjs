import { createOpencode } from "@opencode-ai/sdk";
import fs from "node:fs/promises";

const defaultExam = {
  exam: {
    subject: "Algebra I",
    totalPoints: 20,
  },
  student: {
    name: "Jordan Lee",
    gradeLevel: 10,
  },
  rubric: {
    guidelines: [
      "Award partial credit for correct reasoning even if final answer is off.",
      "Be consistent and transparent about point deductions.",
      "Do not invent missing work; base grading only on the response given.",
    ],
    questions: [
      {
        id: 1,
        prompt: "Solve for x: 2x + 5 = 17",
        maxPoints: 5,
        answerKey: "x = 6",
      },
      {
        id: 2,
        prompt: "Factor: x^2 - 9",
        maxPoints: 5,
        answerKey: "(x - 3)(x + 3)",
      },
      {
        id: 3,
        prompt: "Simplify: (3x)(2x^2)",
        maxPoints: 5,
        answerKey: "6x^3",
      },
      {
        id: 4,
        prompt: "Evaluate: f(2) if f(x) = x^2 - 4x + 1",
        maxPoints: 5,
        answerKey: "-3",
      },
    ],
  },
  responses: [
    { questionId: 1, answer: "x = 6" },
    { questionId: 2, answer: "x^2 - 9 = (x - 3)(x + 3)" },
    { questionId: 3, answer: "6x^2" },
    { questionId: 4, answer: "-3" },
  ],
};

const evaluators = [
  {
    agentId: "sisyphus",
    label: "@sisyphus",
  },
  {
    agentId: "openagent",
    label: "@openagent",
  },
];

const readJson = async (filePath) => {
  const contents = await fs.readFile(filePath, "utf8");
  return JSON.parse(contents);
};

const buildPrompt = (data) => {
  return [
    "You are grading a high school exam. Return ONLY valid JSON with no code fences.",
    "Required JSON shape:",
    "{",
    '  "evaluator": string,',
    '  "student": string,',
    '  "totalScore": number,',
    '  "maxScore": number,',
    '  "perQuestion": [{ "questionId": number, "score": number, "maxPoints": number, "feedback": string }],',
    '  "finalRecommendation": string',
    "}",
    "Use the rubric and answer key. Do not invent answers or extra context.",
    "Exam data:",
    JSON.stringify(data, null, 2),
  ].join("\n");
};

const pickModel = (defaults) => {
  if (process.env.OPENCODE_PROVIDER && process.env.OPENCODE_MODEL_ID) {
    return {
      providerID: process.env.OPENCODE_PROVIDER,
      modelID: process.env.OPENCODE_MODEL_ID,
    };
  }
  if (!defaults || typeof defaults !== "object") return undefined;
  const entries = Object.entries(defaults);
  if (entries.length === 0) return undefined;
  const [providerID, modelID] = entries[0];
  if (!providerID || !modelID) return undefined;
  return { providerID, modelID };
};

const extractText = (parts) => {
  if (!Array.isArray(parts)) {
    return `No response parts returned. Raw: ${JSON.stringify(parts, null, 2)}`;
  }
  const text = parts
    .filter((part) => part.type === "text" || part.type === "reasoning")
    .map((part) => part.text)
    .join("\n")
    .trim();

  if (text) return text;
  return JSON.stringify(parts, null, 2);
};

const extractJson = (text) => {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
};

const run = async () => {
  const inputPath = process.argv[2];
  const examData = inputPath ? await readJson(inputPath) : defaultExam;

  const opencode = await createOpencode({
    timeout: 20000,
    config: process.env.OPENCODE_MODEL
      ? { model: process.env.OPENCODE_MODEL }
      : undefined,
  });
  const { client } = opencode;

  let model;
  try {
    const providerResult = await client.config.providers();
    model = pickModel(providerResult?.data?.default);
  } catch {
    model = undefined;
  }

  if (!model) {
    console.warn(
      "No default model detected. Set OPENCODE_PROVIDER/OPENCODE_MODEL_ID or OPENCODE_MODEL, or ensure GOOGLE_GENERATIVE_AI_API_KEY is set."
    );
  } else {
    console.log(`Using model: ${model.providerID}/${model.modelID}`);
  }

  const results = [];

  for (const evaluator of evaluators) {
    const sessionResult = await client.session.create({
      body: { title: `${evaluator.label} exam evaluation` },
    });

    const sessionError = sessionResult?.error;
    const sessionData = sessionResult?.data ?? sessionResult;

    if (sessionError) {
      throw new Error(
        `Failed to create session for ${evaluator.label}: ${sessionError.name}`
      );
    }

    const promptBody = {
      agent: evaluator.agentId,
      parts: [{ type: "text", text: buildPrompt(examData) }],
    };

    if (model) {
      promptBody.model = model;
    }

    const promptResult = await client.session.prompt({
      path: { id: sessionData.id },
      body: promptBody,
    });

    // DEBUG: Log the full promptResult structure
    console.log("\n[DEBUG] promptResult:", JSON.stringify(promptResult, null, 2));

    const promptError = promptResult?.error;
    const promptData = promptResult?.data ?? promptResult;

    // DEBUG: Log what we got as promptData
    console.log("[DEBUG] promptData:", JSON.stringify(promptData, null, 2));

    if (promptError) {
      throw new Error(
        `Prompt failed for ${evaluator.label}: ${promptError.name}`
      );
    }

    if (!promptData) {
      const status = promptResult?.response?.status ?? "unknown";
      results.push({
        evaluator: evaluator.label,
        text: `No response data returned (HTTP ${status}). Check OpenCode server logs or provider auth.`,
        parsed: undefined,
      });
      continue;
    }

    const responseError = promptData.info?.error;
    const dataEmpty = Object.keys(promptData).length === 0;
    
    // DEBUG: Log parts structure
    console.log("[DEBUG] promptData.parts:", JSON.stringify(promptData.parts, null, 2));
    console.log("[DEBUG] promptData keys:", Object.keys(promptData));
    
    const responseParts = promptData.parts ?? promptData;
    const text = responseError
      ? `Response error: ${responseError.name} - ${responseError.data?.message || "unknown"}`
      : dataEmpty
        ? `No response data returned (HTTP ${promptResult?.response?.status ?? "unknown"}).`
        : extractText(responseParts);
    const parsed = responseError || dataEmpty ? undefined : extractJson(text);

    results.push({ evaluator: evaluator.label, text, parsed });
  }

  for (const result of results) {
    console.log("\n==============================");
    console.log(`Evaluator: ${result.evaluator}`);
    console.log("==============================");
    console.log(result.text || "No text response returned.");
  }

  const scored = results
    .map((result) => result.parsed)
    .filter((parsed) =>
      parsed &&
      Number.isFinite(parsed.totalScore) &&
      Number.isFinite(parsed.maxScore)
    );

  if (scored.length > 0) {
    const totalScore = scored.reduce((sum, item) => sum + item.totalScore, 0);
    const totalMax = scored.reduce((sum, item) => sum + item.maxScore, 0);
    const average = totalScore / scored.length;
    const maxAverage = totalMax / scored.length;

    console.log("\n==============================");
    console.log("Consensus Summary");
    console.log("==============================");
    console.log(`Average Score: ${average.toFixed(2)} / ${maxAverage.toFixed(2)}`);
  }

  await opencode.server.close();
};

run().catch((error) => {
  console.error("Failed to evaluate exam:", error.message);
  process.exitCode = 1;
});
