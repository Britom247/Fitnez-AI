type Json = Record<string, unknown>;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type"
};

function jsonResponse(status: number, payload: Json) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}

function extractOutputText(responseJson: any): string {
  if (typeof responseJson?.output_text === "string" && responseJson.output_text.length > 0) {
    return responseJson.output_text;
  }
  const output = responseJson?.output;
  if (Array.isArray(output) && output.length > 0) {
    for (const item of output) {
      const content = item?.content;
      if (Array.isArray(content)) {
        for (const c of content) {
          if (typeof c?.text === "string" && c.text.length > 0) {
            return c.text;
          }
        }
      }
    }
  }
  return "";
}

async function callOpenAI(system: string, user: string): Promise<string> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set.");
  }

  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [{ type: "input_text", text: system }]
        },
        {
          role: "user",
          content: [{ type: "input_text", text: user }]
        }
      ]
    })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI request failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  const outputText = extractOutputText(json);
  if (!outputText) {
    throw new Error("No output text from OpenAI.");
  }

  return outputText;
}

function parseJsonSafe<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  try {
    const body = (await req.json()) as {
      mode?: "insights" | "chat";
      message?: string;
      profile?: unknown;
      weeklyPlan?: unknown;
      history?: unknown;
      chatHistory?: unknown;
    };

    if (body.mode === "insights") {
      const system =
        "You are an AI fitness planner. Return ONLY JSON. Keep responses practical, safe, and concise.";
      const user = JSON.stringify({
        task: "Generate adaptive workout adjustment + smart recommendations",
        requiredJsonShape: {
          adaptive: {
            summary: "string",
            changes: ["string"]
          },
          recommendations: [{ title: "string", detail: "string" }]
        },
        context: {
          profile: body.profile,
          weeklyPlan: body.weeklyPlan,
          history: body.history
        },
        constraints: [
          "Include at least 3 adaptive changes.",
          "Include at least 4 recommendations.",
          "Cover rest/deload/volume swap considerations where relevant."
        ]
      });

      const output = await callOpenAI(system, user);
      const parsed = parseJsonSafe<{
        adaptive: { summary: string; changes: string[] };
        recommendations: Array<{ title: string; detail: string }>;
      }>(output);

      if (!parsed?.adaptive || !Array.isArray(parsed.recommendations)) {
        return jsonResponse(502, { error: "Invalid AI JSON response for insights." });
      }

      return jsonResponse(200, parsed as unknown as Json);
    }

    if (body.mode === "chat") {
      const system =
        "You are an AI workout coach in a mobile app. Keep answers direct, actionable, and motivating. Max 120 words.";
      const user = JSON.stringify({
        task: "Respond to user fitness query with adaptive guidance",
        context: {
          profile: body.profile,
          weeklyPlan: body.weeklyPlan,
          history: body.history,
          recentChat: body.chatHistory
        },
        userMessage: body.message,
        requiredJsonShape: {
          reply: "string"
        }
      });

      const output = await callOpenAI(system, user);
      const parsed = parseJsonSafe<{ reply: string }>(output);
      if (!parsed?.reply) {
        return jsonResponse(502, { error: "Invalid AI JSON response for chat." });
      }

      return jsonResponse(200, parsed as unknown as Json);
    }

    return jsonResponse(400, { error: "Invalid mode. Use 'insights' or 'chat'." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse(500, { error: message });
  }
});
