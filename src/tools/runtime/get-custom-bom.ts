import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const getCustomBomSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
};

export const getCustomBomMeta = {
  name: "get_custom_bom" as const,
  description:
    "Get a custom BOM view for a configuration. Returns line items formatted for custom downstream processes.",
};

export async function getCustomBomHandler(
  client: LogikClient,
  params: { blueprint: string; uuid: string },
) {
  const result = await client.getBom(params.blueprint, params.uuid, "custom");

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
