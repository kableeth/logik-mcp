import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const getBomSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
};

export const getBomMeta = {
  name: "get_bom" as const,
  description:
    "Get the full Bill of Materials (BOM) for a configuration, including all line items across sales, manufacturing, and custom views.",
};

export async function getBomHandler(
  client: LogikClient,
  params: { blueprint: string; uuid: string },
) {
  const result = await client.getBom(params.blueprint, params.uuid);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
