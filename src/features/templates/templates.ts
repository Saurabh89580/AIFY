import type { WorkflowGraph } from "@/features/workflows/graph-schema";
import { NodeType } from "@/generated/prisma";

export interface WorkflowTemplate {
  id: string;
  title: string;
  description: string;
  graph: WorkflowGraph;
}

const COLUMN_WIDTH = 200;
const ROW_HEIGHT = 160;

/** `row` 0 is the main line. Branches use rows above (negative) and below it. */
const node = (
  id: string,
  type: NodeType,
  [column, row]: [column: number, row: number],
  data: Record<string, unknown> = {},
): WorkflowGraph["nodes"][number] => ({
  id,
  type,
  position: { x: column * COLUMN_WIDTH, y: row * ROW_HEIGHT },
  data,
});

const edge = (source: string, target: string, sourceHandle = "source-1") => ({
  source,
  target,
  sourceHandle,
  targetHandle: "target-1",
});

const schedule = (frequency: "hourly" | "daily", time = "09:00") => ({
  frequency,
  time,
  weekday: "Monday",
  timeZone: "UTC",
});

const weatherCheck: WorkflowTemplate = {
  id: "weather-check",
  title: "Do I need an umbrella?",
  description:
    "Gets today's forecast and picks a path by the chance of rain, with no account needed.",
  graph: {
    nodes: [
      node("start", NodeType.MANUAL_TRIGGER, [0, 0]),
      node("weather", NodeType.HTTP_REQUEST, [1, 0], {
        variableName: "weather",
        method: "GET",
        endpoint:
          "https://api.open-meteo.com/v1/forecast?latitude=28.61&longitude=77.21&daily=precipitation_probability_max,temperature_2m_max&timezone=auto&forecast_days=1",
      }),
      node("forecast", NodeType.CODE, [2, 0], {
        variableName: "forecast",
        code: `const { daily } = input.weather.httpResponse.data;
return {
  rainChance: daily.precipitation_probability_max[0] ?? 0,
  high: Math.round(daily.temperature_2m_max[0]),
};`,
      }),
      node("rain", NodeType.CONDITION, [3, 0], {
        left: "{{forecast.result.rainChance}}",
        operator: "greater_than",
        right: "40",
      }),
      node("umbrella", NodeType.SET_FIELDS, [4, -0.5], {
        variableName: "advice",
        fields: [
          {
            name: "message",
            value:
              "Take an umbrella: {{forecast.result.rainChance}}% chance of rain.",
          },
        ],
      }),
      node("dry", NodeType.SET_FIELDS, [4, 0.5], {
        variableName: "advice",
        fields: [
          {
            name: "message",
            value: "No umbrella today. Up to {{forecast.result.high}} °C.",
          },
        ],
      }),
    ],
    edges: [
      edge("start", "weather"),
      edge("weather", "forecast"),
      edge("forecast", "rain"),
      edge("rain", "umbrella", "true"),
      edge("rain", "dry", "false"),
    ],
  },
};

const newsDigest: WorkflowTemplate = {
  id: "news-digest",
  title: "Morning news digest",
  description:
    "Reads a news feed every morning and emails you a short summary written by AI.",
  graph: {
    nodes: [
      node(
        "schedule",
        NodeType.SCHEDULE_TRIGGER,
        [0, 0],
        schedule("daily", "07:00"),
      ),
      node("news", NodeType.RSS, [1, 0], {
        variableName: "news",
        url: "https://feeds.bbci.co.uk/news/technology/rss.xml",
        limit: 10,
      }),
      node("digest", NodeType.OPENAI, [2, 0], {
        variableName: "digest",
        credentialId: "",
        systemPrompt:
          "You write short news digests in plain text. Use only the entries you are given.",
        userPrompt:
          "Summarize these entries in at most five bullet points, each with its link:\n\n{{json news.items}}",
      }),
      node("email", NodeType.EMAIL, [3, 0], {
        variableName: "email",
        credentialId: "",
        from: "",
        to: "",
        subject: "Your morning news digest",
        body: "{{digest.text}}",
      }),
    ],
    edges: [
      edge("schedule", "news"),
      edge("news", "digest"),
      edge("digest", "email"),
    ],
  },
};

const supportRouter: WorkflowTemplate = {
  id: "support-router",
  title: "Sort support requests",
  description:
    "Reads each request sent to a webhook, then opens a GitHub issue, alerts Slack or sends an email.",
  graph: {
    nodes: [
      node("webhook", NodeType.WEBHOOK_TRIGGER, [0, 0]),
      node("ticket", NodeType.EXTRACT, [1, 0], {
        variableName: "ticket",
        provider: "OPENAI",
        credentialId: "",
        text: "{{json webhook.body}}",
        fields: [
          {
            name: "category",
            type: "text",
            description: "Exactly one of: bug, billing, other",
          },
          {
            name: "summary",
            type: "text",
            description: "The request in one sentence",
          },
          {
            name: "sender",
            type: "text",
            description: "Name or email address of the sender",
          },
        ],
      }),
      node("category", NodeType.SWITCH, [2, 0], {
        value: "{{ticket.category}}",
        cases: [
          { id: "bug", value: "bug" },
          { id: "billing", value: "billing" },
        ],
      }),
      node("issue", NodeType.GITHUB, [3, -1], {
        variableName: "issue",
        credentialId: "",
        repository: "",
        title: "{{ticket.summary}}",
        body: "Reported by {{ticket.sender}}\n\n{{json webhook.body}}",
      }),
      node("billing", NodeType.SLACK, [3, 0], {
        variableName: "billingAlert",
        webhookUrl: "",
        content: "Billing question from {{ticket.sender}}: {{ticket.summary}}",
      }),
      node("inbox", NodeType.EMAIL, [3, 1], {
        variableName: "inboxEmail",
        credentialId: "",
        from: "",
        to: "",
        subject: "Support request: {{ticket.summary}}",
        body: "From {{ticket.sender}}\n\n{{json webhook.body}}",
      }),
    ],
    edges: [
      edge("webhook", "ticket"),
      edge("ticket", "category"),
      edge("category", "issue", "bug"),
      edge("category", "billing", "billing"),
      edge("category", "inbox", "default"),
    ],
  },
};

const researchAgent: WorkflowTemplate = {
  id: "research-agent",
  title: "Research a topic",
  description:
    "Lets an AI agent read web pages about a topic and saves its report to Notion.",
  graph: {
    nodes: [
      node("start", NodeType.MANUAL_TRIGGER, [0, 0]),
      node("request", NodeType.SET_FIELDS, [1, 0], {
        variableName: "request",
        fields: [
          { name: "topic", value: "How heat pumps work in cold climates" },
          { name: "source", value: "https://en.wikipedia.org/wiki/Heat_pump" },
        ],
      }),
      node("research", NodeType.AI_AGENT, [2, 0], {
        variableName: "research",
        provider: "ANTHROPIC",
        credentialId: "",
        goal: "Write a one-page report about: {{request.topic}}.\nStart at {{request.source}} and follow at most three other pages. List the pages you used at the end.",
        tools: ["fetch_page", "current_time"],
        maxSteps: 8,
      }),
      node("page", NodeType.NOTION, [3, 0], {
        variableName: "page",
        credentialId: "",
        databaseId: "",
        titleProperty: "Name",
        title: "{{request.topic}}",
        content: "{{research.text}}",
      }),
    ],
    edges: [
      edge("start", "request"),
      edge("request", "research"),
      edge("research", "page"),
    ],
  },
};

const leadQualifier: WorkflowTemplate = {
  id: "lead-qualifier",
  title: "Qualify form leads",
  description:
    "Reads Google Form answers, tells your team about good leads and replies to the others.",
  graph: {
    nodes: [
      node("form", NodeType.GOOGLE_FORM_TRIGGER, [0, 0]),
      node("lead", NodeType.EXTRACT, [1, 0], {
        variableName: "lead",
        provider: "GEMINI",
        credentialId: "",
        text: "{{json googleForm.responses}}",
        fields: [
          { name: "company", type: "text", description: "Company name" },
          {
            name: "need",
            type: "text",
            description: "What they need, in one sentence",
          },
          {
            name: "qualified",
            type: "boolean",
            description:
              "True if they have a budget and want to start within three months",
          },
        ],
      }),
      node("qualified", NodeType.CONDITION, [2, 0], {
        left: "{{lead.qualified}}",
        operator: "equals",
        right: "true",
      }),
      node("team", NodeType.SLACK, [3, -0.5], {
        variableName: "teamAlert",
        webhookUrl: "",
        content:
          "New lead from {{lead.company}} ({{googleForm.respondentEmail}}): {{lead.need}}",
      }),
      node("reply", NodeType.EMAIL, [3, 0.5], {
        variableName: "reply",
        credentialId: "",
        from: "",
        to: "{{googleForm.respondentEmail}}",
        subject: "Thanks for getting in touch",
        body: "Thanks for your message. We'll read it and reply within a few days.",
      }),
    ],
    edges: [
      edge("form", "lead"),
      edge("lead", "qualified"),
      edge("qualified", "team", "true"),
      edge("qualified", "reply", "false"),
    ],
  },
};

const priceAlert: WorkflowTemplate = {
  id: "price-alert",
  title: "Bitcoin price alert",
  description:
    "Checks the Bitcoin price every hour and messages you on Telegram when it is below your limit.",
  graph: {
    nodes: [
      node("schedule", NodeType.SCHEDULE_TRIGGER, [0, 0], schedule("hourly")),
      node("price", NodeType.HTTP_REQUEST, [1, 0], {
        variableName: "price",
        method: "GET",
        endpoint:
          "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd",
      }),
      node("limit", NodeType.CONDITION, [2, 0], {
        left: "{{price.httpResponse.data.bitcoin.usd}}",
        operator: "less_than",
        right: "50000",
      }),
      node("alert", NodeType.TELEGRAM, [3, -0.5], {
        variableName: "alert",
        credentialId: "",
        chatId: "",
        content: "Bitcoin is at {{price.httpResponse.data.bitcoin.usd}} USD.",
      }),
    ],
    edges: [
      edge("schedule", "price"),
      edge("price", "limit"),
      edge("limit", "alert", "true"),
    ],
  },
};

const paymentThanks: WorkflowTemplate = {
  id: "payment-thanks",
  title: "Thank new customers",
  description:
    "Emails a thank-you after each Stripe checkout and posts the sale to Discord.",
  graph: {
    nodes: [
      node("stripe", NodeType.STRIPE_TRIGGER, [0, 0]),
      node("checkout", NodeType.CONDITION, [1, 0], {
        left: "{{stripe.eventType}}",
        operator: "equals",
        right: "checkout.session.completed",
      }),
      node("sale", NodeType.CODE, [2, 0], {
        variableName: "sale",
        code: `const { amount, currency } = input.stripe;
// Stripe sends the amount in cents.
return { total: (amount / 100).toFixed(2) + " " + currency.toUpperCase() };`,
      }),
      node("thanks", NodeType.EMAIL, [3, -0.5], {
        variableName: "thanks",
        credentialId: "",
        from: "",
        to: "{{stripe.raw.customer_details.email}}",
        subject: "Thank you for your order",
        body: "Hi {{stripe.raw.customer_details.name}},\n\nThanks for your order. We received your payment of {{sale.result.total}}.",
      }),
      node("post", NodeType.DISCORD, [3, 0.5], {
        variableName: "post",
        webhookUrl: "",
        content: "New sale: {{sale.result.total}}",
      }),
    ],
    edges: [
      edge("stripe", "checkout"),
      edge("checkout", "sale", "true"),
      edge("sale", "thanks"),
      edge("sale", "post"),
    ],
  },
};

const welcomeSeries: WorkflowTemplate = {
  id: "welcome-series",
  title: "Welcome new sign-ups",
  description:
    "Sends a welcome email when your app reports a sign-up, then follows up two days later.",
  graph: {
    nodes: [
      node("signup", NodeType.WEBHOOK_TRIGGER, [0, 0]),
      node("welcome", NodeType.EMAIL, [1, 0], {
        variableName: "welcome",
        credentialId: "",
        from: "",
        to: "{{webhook.body.email}}",
        subject: "Welcome aboard",
        body: "Hi {{webhook.body.name}},\n\nThanks for signing up. Reply to this email if you need a hand.",
      }),
      node("pause", NodeType.WAIT, [2, 0], { amount: 2, unit: "days" }),
      node("followUp", NodeType.EMAIL, [3, 0], {
        variableName: "followUp",
        credentialId: "",
        from: "",
        to: "{{webhook.body.email}}",
        subject: "How is it going?",
        body: "Hi {{webhook.body.name}},\n\nYou signed up two days ago. Is there anything we can help with?",
      }),
    ],
    edges: [
      edge("signup", "welcome"),
      edge("welcome", "pause"),
      edge("pause", "followUp"),
    ],
  },
};

export const TEMPLATES: WorkflowTemplate[] = [
  weatherCheck,
  newsDigest,
  supportRouter,
  researchAgent,
  leadQualifier,
  priceAlert,
  paymentThanks,
  welcomeSeries,
];
