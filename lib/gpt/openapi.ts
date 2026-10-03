import { ITEM_TYPE_IDS } from "@/lib/desks/config";

/**
 * OpenAPI 3.1 description of the three calls a Custom GPT can make.
 * ChatGPT "Actions" read this file. `origin` is the site's address.
 */
export function buildOpenApi(origin: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "Artispreneur workspace",
      description: "Read the artist's profile, list their saved work, and save finished documents to their Artispreneur Library.",
      version: "1.0.0",
    },
    servers: [{ url: origin }],
    components: {
      securitySchemes: { personalKey: { type: "http", scheme: "bearer", description: "Personal connection key from Artispreneur → Settings." } },
    },
    security: [{ personalKey: [] }],
    paths: {
      "/api/gpt/record": {
        get: {
          operationId: "getArtistRecord",
          summary: "Get the artist's profile (name, genre, city, stage, goal, bottleneck). Call this first.",
          responses: { "200": { description: "The artist record" } },
        },
      },
      "/api/gpt/library": {
        get: {
          operationId: "listSavedWork",
          summary: "List titles and dates of the artist's saved documents and EPKs.",
          responses: { "200": { description: "Saved items, newest first" } },
        },
      },
      "/api/gpt/documents": {
        post: {
          operationId: "saveDocument",
          summary: "Save a finished document to the artist's Library. Only call after the artist agrees to save.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["title", "body"],
                  additionalProperties: false,
                  properties: {
                    title: { type: "string", maxLength: 160 },
                    body: { type: "string", maxLength: 60000, description: "The full document in Markdown." },
                    type: { type: "string", enum: ITEM_TYPE_IDS, default: "doc" },
                  },
                },
              },
            },
          },
          responses: { "201": { description: "Saved" }, "422": { description: "Missing title or body" } },
        },
      },
    },
  };
}
