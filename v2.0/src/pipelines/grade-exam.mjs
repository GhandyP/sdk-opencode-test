import { evaluators } from "../evaluators/evaluators.mjs";
import { buildBiologyPrompt } from "../prompts/biology-grading.mjs";
import { createClient } from "../services/opencode-client.mjs";
import { extractJson, extractText } from "../utils/json.mjs";
import { getEnvModelOverride } from "../config/defaults.mjs";

const summarize = (results) => {
  const scored = results
    .map((result) => result.parsed)
    .filter(
      (parsed) =>
        parsed &&
        Number.isFinite(parsed.totalScore) &&
        Number.isFinite(parsed.maxScore)
    );

  if (scored.length === 0) return undefined;
  const totalScore = scored.reduce((sum, item) => sum + item.totalScore, 0);
  const totalMax = scored.reduce((sum, item) => sum + item.maxScore, 0);
  return {
    averageScore: totalScore / scored.length,
    averageMax: totalMax / scored.length
  };
};

export const gradeExam = async (examData) => {
  const { client, close } = await createClient();
  const envModelOverride = getEnvModelOverride();

  const results = [];

  for (const evaluator of evaluators) {
    const sessionResult = await client.session.create({
      body: { title: `${evaluator.label} biology evaluation` }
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
      parts: [{ type: "text", text: buildBiologyPrompt(examData) }]
    };

    if (envModelOverride) {
      promptBody.model = envModelOverride;
    }

    const promptResult = await client.session.prompt({
      path: { id: sessionData.id },
      body: promptBody
    });

    const promptError = promptResult?.error;
    const promptData = promptResult?.data ?? promptResult;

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
        parsed: undefined
      });
      continue;
    }

    const responseError = promptData.info?.error;
    const dataEmpty = Object.keys(promptData).length === 0;
    const responseParts = promptData.parts ?? promptData;
    const text = responseError
      ? `Response error: ${responseError.name} - ${responseError.data?.message || "unknown"}`
      : dataEmpty
        ? `No response data returned (HTTP ${promptResult?.response?.status ?? "unknown"}).`
        : extractText(responseParts);
    const parsed = responseError || dataEmpty ? undefined : extractJson(text);

    results.push({ evaluator: evaluator.label, text, parsed });
  }

  return {
    results,
    summary: summarize(results),
    close
  };
};
