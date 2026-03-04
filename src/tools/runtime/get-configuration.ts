import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const getConfigurationSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
};

export const getConfigurationMeta = {
  name: "get_configuration" as const,
  description:
    "Retrieve the current state of a configuration by UUID, including all field values and validation state.",
};

export async function getConfigurationHandler(
  client: LogikClient,
  params: { blueprint: string; uuid: string },
) {
  const result = await client.getConfiguration(params.blueprint, params.uuid);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
