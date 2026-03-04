import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const updateConfigurationSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
  fields: z
    .array(
      z.object({
        variableName: z.string().describe("Field variable name"),
        value: z.any().describe("New field value"),
      }),
    )
    .describe("Fields to update with new values"),
};

export const updateConfigurationMeta = {
  name: "update_configuration" as const,
  description:
    "Update field values on an active configuration. Pass an array of field variable names and their new values. " +
    "Returns the updated configuration state with any rule-triggered changes.",
};

export async function updateConfigurationHandler(
  client: LogikClient,
  params: {
    blueprint: string;
    uuid: string;
    fields: Array<{ variableName: string; value: unknown }>;
  },
) {
  const result = await client.updateConfiguration(
    params.blueprint,
    params.uuid,
    { fields: params.fields },
  );

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
