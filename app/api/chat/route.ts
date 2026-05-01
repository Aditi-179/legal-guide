import { NextRequest } from "next/server";
import { hybridSearch } from "@/lib/db/retrieval";
import { generateLegalResponseStream } from "@/lib/ai/groq";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { message, history = [], contextText } = await req.json();

    if (!message) {
      return new Response("Message is required", { status: 400 });
    }

    // 1. Prepare context
    let contextString = "";
    
    if (contextText) {
      // Use provided document context
      contextString = `UPLOADED DOCUMENT CONTEXT:\n${contextText}`;
    } else {
      // Use database retrieval
      const contextResults = await hybridSearch(message);
      contextString = contextResults
        .map((r, i) => `[${i + 1}] Act: ${r.act_name}, Section: ${r.section}, Title: ${r.title}\nContent: ${r.content}`)
        .join("\n\n");
    }

    // 2. Create a ReadableStream for the response
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        
        try {
          const generator = generateLegalResponseStream(message, contextString, history);
          
          for await (const chunk of generator) {
            controller.enqueue(encoder.encode(chunk));
          }
          
          controller.close();
        } catch (error) {
          console.error("Streaming error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}
