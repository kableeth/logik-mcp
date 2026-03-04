import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const getSalesBomSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
};

export const getSalesBomMeta = {
  name: "get_sales_bom" as const,
  description:
    "Get the sales-facing BOM for a configuration. Contains only customer-visible line items and pricing.",
};

export async function getSalesBomHandler(
  client: LogikClient,
  params: { blueprint: string; uuid: string },
) {
  const result = await client.getBom(params.blueprint, params.uuid, "sales");

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
