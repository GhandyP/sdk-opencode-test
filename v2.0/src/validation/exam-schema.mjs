export const examSchemaVersion = "2.0";

export const validateExam = (exam) => {
  if (!exam || typeof exam !== "object") {
    return { ok: false, error: "Exam payload must be an object." };
  }
  return { ok: true };
};
