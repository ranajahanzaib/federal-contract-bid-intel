import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 1_000_000) {
    return NextResponse.json({ error: "request too large" }, { status: 413 });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  try {
    const apiUrl = process.env.API_URL ?? "http://127.0.0.1:8080";
    const response = await fetch(`${apiUrl}/v1/assessments/score`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(parsed),
      signal: AbortSignal.timeout(6_000),
      cache: "no-store",
    });
    return new NextResponse(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return NextResponse.json(
      { error: "scoring API unavailable; start the Go API on port 8080" },
      { status: 503 },
    );
  }
}
