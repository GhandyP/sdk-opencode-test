export const buildBiologyPrompt = (data) => {
  return [
    "You are a specialized biology exam evaluator. Return ONLY valid JSON with no code fences.",
    "Focus on scientific accuracy, diagram correctness, and clear feedback aligned to the rubric.",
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
    JSON.stringify(data, null, 2)
  ].join("\n");
};
