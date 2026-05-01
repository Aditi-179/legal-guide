import { NextRequest, NextResponse } from "next/server";
import { Groq } from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { draftType, inputs } = await req.json();

    const prompt = `Generate a formal Indian legal draft for: ${draftType}.
Details: ${JSON.stringify(inputs)}
Follow standard legal formatting (To, Subject, Body, Signatures). 
DO NOT use markdown symbols. Use double newlines between sections.`;

    const response = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.1-8b-instant",
      temperature: 0.2,
    });

    const content = response.choices[0]?.message?.content || "";

    return NextResponse.json({ content });
  } catch (error) {
    console.error("Draft API error:", error);
    return NextResponse.json({ error: "Failed to generate draft" }, { status: 500 });
  }
}
