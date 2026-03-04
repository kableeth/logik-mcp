import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const getSetSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
  setVariableName: z
    .string()
    .describe("The variable name of the set to retrieve"),
};

export const getSetMeta = {
  name: "get_set" as const,
  description:
    "Retrieve a specific set (group of related line items) within a configuration by its variable name.",
};

export async function getSetHandler(
  client: LogikClient,
  params: { blueprint: string; uuid: string; setVariableName: string },
) {
  const result = await client.getSet(
    params.blueprint,
    params.uuid,
    params.setVariableName,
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
