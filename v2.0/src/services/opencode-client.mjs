import { createOpencode } from "@opencode-ai/sdk";
import { defaultTimeoutMs, getEnvModelOverride } from "../config/defaults.mjs";

export const createClient = async () => {
  const envModel = getEnvModelOverride();

  const opencode = await createOpencode({
    timeout: defaultTimeoutMs,
    config: envModel
      ? { model: `${envModel.providerID}/${envModel.modelID}` }
      : undefined
  });

  return {
    client: opencode.client,
    close: async () => opencode.server.close()
  };
};
