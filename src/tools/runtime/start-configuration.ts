import { z } from "zod";
import type { LogikClient } from "../../client/logik-client.js";

export const startConfigurationSchema = {
  blueprint: z.string().describe("The blueprint variable name to configure"),
  fields: z
    .array(
      z.object({
        variableName: z.string().describe("Field variable name"),
        value: z.any().describe("Field value"),
      }),
    )
    .optional()
    .describe("Initial field values to set"),
  sessionContext: z
    .record(z.any())
    .optional()
    .describe("Optional session context data"),
  partnerData: z
    .record(z.any())
    .optional()
    .describe("Optional partner data"),
  quote: z
    .record(z.any())
    .optional()
    .describe("Optional quote context (e.g., Salesforce Quote ID)"),
};

export const startConfigurationMeta = {
  name: "start_configuration" as const,
  description:
    "Initialize a new product configuration session for the specified blueprint. " +
    "Returns the configuration UUID and initial field state. " +
    "Optionally pass initial field values, session context, partner data, or quote info.",
};

export async function startConfigurationHandler(
  client: LogikClient,
  params: {
    blueprint: string;
    fields?: Array<{ variableName: string; value: unknown }>;
    sessionContext?: Record<string, unknown>;
    partnerData?: Record<string, unknown>;
    quote?: Record<string, unknown>;
  },
) {
  const result = await client.startConfiguration(params.blueprint, {
    fields: params.fields,
    sessionContext: params.sessionContext,
    partnerData: params.partnerData,
    quote: params.quote,
  });

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
