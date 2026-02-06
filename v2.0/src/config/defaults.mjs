export const defaultTimeoutMs = 20000;

export const defaultModelFallback = {
  providerID: process.env.OPENCODE_PROVIDER || "google",
  modelID: process.env.OPENCODE_MODEL_ID || "gemini-2.5-flash"
};

export const getEnvModelOverride = () => {
  if (!process.env.OPENCODE_PROVIDER || !process.env.OPENCODE_MODEL_ID) {
    return undefined;
  }

  return {
    providerID: process.env.OPENCODE_PROVIDER,
    modelID: process.env.OPENCODE_MODEL_ID
  };
};
