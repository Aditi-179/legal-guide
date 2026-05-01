import { NextRequest, NextResponse } from "next/server";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pdf = require("pdf-parse/lib/pdf-parse.js");
import { Groq } from "groq-sdk";

console.log("Upload route initialized");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    let extractedText = "";
    if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
      try {
        const data = await pdf(buffer);
        extractedText = data.text;
      } catch (pdfError) {
        console.error("PDF parse error:", pdfError);
        return NextResponse.json({ error: "Failed to parse PDF" }, { status: 422 });
      }
    } else {
      extractedText = buffer.toString("utf-8");
    }

    if (!extractedText.trim()) {
      return NextResponse.json({ error: "Document is empty or unreadable" }, { status: 422 });
    }

    // Use AI to explain the document
    const systemPrompt = `
    You are a legal document expert. 
    Analyze the provided document text and return a clear, simple explanation for a non-lawyer.
    Also extract 3-5 critical highlights (dates, obligations, or risks).
    
    STRICT JSON OUTPUT FORMAT:
    {
      "explanation": "<Concise summary of the document>",
      "highlights": ["<Point 1>", "<Point 2>", "<Point 3>"]
    }
    `;

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Document Content:\n${extractedText.slice(0, 15000)}` }
      ],
      response_format: { type: "json_object" }
    });

    const aiResult = JSON.parse(completion.choices[0]?.message?.content || '{"explanation": "", "highlights": []}');

    return NextResponse.json({
      filename: file.name,
      explanation: aiResult.explanation,
      highlights: aiResult.highlights,
      rawText: extractedText // Optional: return for frontend context
    });

  } catch (error) {
    console.error("Upload API error:", error);
    return NextResponse.json({ error: "Internal server error during document analysis" }, { status: 500 });
  }
}
