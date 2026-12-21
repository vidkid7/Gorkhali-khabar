import { NextResponse } from "next/server";
import { z } from "zod";
import { isContactTopic, type ContactTopic } from "@/lib/contact-topics";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, hasControlCharacters, normalizeEmail } from "@/lib/security";

const maxBytes = 16_384;
const contactInput = z.object({
  name: z.string().trim().min(2).max(100).refine((value) => !hasControlCharacters(value)),
  email: z.string().trim().email().max(254),
  topic: z.custom<ContactTopic>(isContactTopic),
  message: z.string().trim().min(10).max(2000).refine((value) => !value.includes("\0")),
  website: z.string().max(250).optional(),
});

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json({ success: false }, { status: 415 });
  }
  if (Number(request.headers.get("content-length")) > maxBytes) {
    return NextResponse.json({ success: false }, { status: 413 });
  }

  const limit = checkRateLimit(`contact:${getClientIp(request)}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ success: false }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });
  }

  let input: unknown;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > maxBytes) return NextResponse.json({ success: false }, { status: 413 });
    input = JSON.parse(body);
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const result = contactInput.safeParse(input);
  if (!result.success) {
    return NextResponse.json({ success: false, errors: result.error.flatten().fieldErrors }, { status: 400 });
  }

  const { name, email, topic, message, website } = result.data;
  try {
    if (!website) await prisma.contactMessage.create({ data: { name, email: normalizeEmail(email), topic, message } });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    console.error("Contact submission could not be saved");
    return NextResponse.json({ success: false }, { status: 503 });
  }
}
