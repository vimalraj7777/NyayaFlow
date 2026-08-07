export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "NyayaFlow API",
    version: "1.0.0",
    description:
      "AI-powered judicial platform API — scheduling, order summaries, translations, semantic search and analytics for the Indian judiciary. All endpoints except /api/auth require a `Bearer` JWT.",
  },
  servers: [{ url: "http://localhost:4000/api", description: "Local API" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
    schemas: {
      Error: { type: "object", properties: { error: { type: "string" } } },
      ChatMessage: { type: "object", properties: { role: { type: "string", enum: ["system", "user", "assistant"] }, content: { type: "string" } } },
      SearchResult: { type: "object", properties: { id: { type: "string" }, type: { type: "string", enum: ["CASE", "ORDER", "HEARING"] }, title: { type: "string" }, subtitle: { type: "string" }, date: { type: "string" }, score: { type: "number" }, href: { type: "string" } } },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/health": {
      get: { summary: "Health check", security: [], tags: ["System"], responses: { "200": { description: "OK" } } },
    },
    "/auth/login": {
      post: { summary: "Sign in", security: [], tags: ["Auth"], requestBody: { content: { "application/json": { schema: { type: "object", properties: { email: { type: "string" }, password: { type: "string" } }, required: ["email", "password"] } } } }, responses: { "200": { description: "Token + user" }, "401": { description: "Invalid credentials" } } },
    },
    "/auth/signup": {
      post: { summary: "Create account", security: [], tags: ["Auth"], requestBody: { content: { "application/json": { schema: { type: "object", properties: { name: { type: "string" }, email: { type: "string" }, password: { type: "string" }, role: { type: "string" }, organization: { type: "string" } }, required: ["name", "email", "password"] } } } }, responses: { "201": { description: "Created" }, "409": { description: "Email exists" } } },
    },
    "/auth/me": {
      get: { summary: "Current user", tags: ["Auth"], responses: { "200": { description: "User profile" } } },
    },
    "/dashboard/metrics": {
      get: { summary: "Dashboard metrics", tags: ["Dashboard"], responses: { "200": { description: "Metrics" } } },
    },
    "/cases": { get: { summary: "List cases", tags: ["Cases"], responses: { "200": { description: "Cases" } } } },
    "/cases/{id}": { get: { summary: "Get case", tags: ["Cases"], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Case" }, "404": { description: "Not found" } } } },
    "/hearings": { get: { summary: "List hearings", tags: ["Hearings"], parameters: [{ name: "date", in: "query", schema: { type: "string" } }], responses: { "200": { description: "Hearings" } } } },
    "/orders": { get: { summary: "List orders", tags: ["Orders"], responses: { "200": { description: "Orders" } } } },
    "/orders/{id}": { get: { summary: "Get order", tags: ["Orders"], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Order" }, "404": { description: "Not found" } } } },
    "/orders/translations": { get: { summary: "List translations", tags: ["Orders"], responses: { "200": { description: "Translations" } } } },
    "/orders/{id}/translations": { get: { summary: "Translations for an order", tags: ["Orders"], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Translations" } } } },
    "/orders/publish-translations": { post: { summary: "Generate + persist 12-language translations via LLM", tags: ["Orders"], requestBody: { content: { "application/json": { schema: { type: "object", properties: { orderId: { type: "string" } } } } } }, responses: { "200": { description: "Published count" } } } },
    "/conflicts": { get: { summary: "List scheduling conflicts", tags: ["Scheduling"], responses: { "200": { description: "Conflicts" } } } },
    "/notifications": { get: { summary: "List notifications", tags: ["Notifications"], responses: { "200": { description: "Notifications" } } } },
    "/search": {
      post: { summary: "Semantic search across cases, orders and hearings", tags: ["AI"], requestBody: { content: { "application/json": { schema: { type: "object", properties: { query: { type: "string" }, limit: { type: "number" } }, required: ["query"] } } } }, responses: { "200": { description: "Ranked results", content: { "application/json": { schema: { type: "object", properties: { query: { type: "string" }, provider: { type: "string" }, results: { type: "array", items: { $ref: "#/components/schemas/SearchResult" } } } } } } } } },
    },
    "/ai/chat": { post: { summary: "Chat with the judicial assistant (LLM)", tags: ["AI"], requestBody: { content: { "application/json": { schema: { type: "object", properties: { messages: { type: "array", items: { $ref: "#/components/schemas/ChatMessage" } } } } } } }, responses: { "200": { description: "Assistant reply + citations" } } } },
    "/ai/schedule": { post: { summary: "AI scheduling suggestions", tags: ["AI"], responses: { "200": { description: "Suggestions" } } } },
    "/ai/summarize": { post: { summary: "Summarize an order (LLM)", tags: ["AI"], requestBody: { content: { "application/json": { schema: { type: "object", properties: { orderId: { type: "string" } } } } } }, responses: { "200": { description: "Summary" }, "404": { description: "Order not found" } } } },
    "/ai/translate": { post: { summary: "Translate court text (LLM)", tags: ["AI"], requestBody: { content: { "application/json": { schema: { type: "object", properties: { text: { type: "string" }, target: { type: "string" } }, required: ["text"] } } } }, responses: { "200": { description: "Translation" } } } },
    "/export/cause-list.csv": { get: { summary: "Export cause list as CSV", tags: ["Export"], responses: { "200": { description: "CSV file" } } } },
    "/export/cause-list.pdf": { get: { summary: "Export cause list as PDF", tags: ["Export"], responses: { "200": { description: "PDF file" } } } },
    "/export/orders.csv": { get: { summary: "Export orders as CSV", tags: ["Export"], responses: { "200": { description: "CSV file" } } } },
    "/export/orders.pdf": { get: { summary: "Export orders as PDF", tags: ["Export"], responses: { "200": { description: "PDF file" } } } },
    "/export/analytics.csv": { get: { summary: "Export analytics as CSV", tags: ["Export"], responses: { "200": { description: "CSV file" } } } },
    "/export/analytics.pdf": { get: { summary: "Export analytics as PDF", tags: ["Export"], responses: { "200": { description: "PDF file" } } } },
    "/admin/users": { get: { summary: "List users (admin)", tags: ["Admin"], responses: { "200": { description: "Users" } } } },
    "/admin/audit": { get: { summary: "Audit log (admin)", tags: ["Admin"], responses: { "200": { description: "Audit entries" } } } },
  },
} as const;
