import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const getLayoutSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
};

export const getLayoutMeta = {
  name: "get_layout" as const,
  description:
    "Get the layout JSON for a blueprint. Shows the configurator UI structure including sections, tabs, and field placement.",
};

export async function getLayoutHandler(
  client: LogikClient,
  params: { blueprint: string },
) {
  const result = await client.getLayout(params.blueprint);

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
