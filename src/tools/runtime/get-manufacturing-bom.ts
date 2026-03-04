import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const getManufacturingBomSchema = {
  blueprint: z.string().describe("The blueprint variable name"),
  uuid: z.string().describe("The configuration UUID"),
};

export const getManufacturingBomMeta = {
  name: "get_manufacturing_bom" as const,
  description:
    "Get the manufacturing BOM for a configuration. Contains internal production line items and specifications.",
};

export async function getManufacturingBomHandler(
  client: LogikClient,
  params: { blueprint: string; uuid: string },
) {
  const result = await client.getBom(
    params.blueprint,
    params.uuid,
    "manufacturing",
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
