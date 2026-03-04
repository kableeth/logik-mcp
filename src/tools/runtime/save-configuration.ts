import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const saveConfigurationSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
};

export const saveConfigurationMeta = {
  name: "save_configuration" as const,
  description:
    "SENSITIVE: Save and finalize a configuration. This persists the configuration to Logik.io and may " +
    "trigger downstream processes (e.g., Salesforce flows). This action cannot be easily undone. " +
    "Always confirm with the user before calling this tool.",
};

export async function saveConfigurationHandler(
  client: LogikClient,
  params: { blueprint: string; uuid: string },
) {
  const result = await client.saveConfiguration(params.blueprint, params.uuid);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
