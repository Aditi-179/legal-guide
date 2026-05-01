import { NextRequest, NextResponse } from "next/server";
import { search, SafeSearchType } from "duck-duck-scrape";
import { Groq } from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q");

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    // 1. LIVE SEARCH
    let resultsText = "";
    try {
      const searchResults = await search(`${query} Indian Government official scheme`, {
        safeSearch: SafeSearchType.STRICT,
      });
      
      resultsText = searchResults.results
        .slice(0, 5)
        .map(r => `Title: ${r.title}\nLink: ${r.url}\nDescription: ${r.description}`)
        .join("\n\n");
    } catch (err) {
      console.warn("Live search failed, falling back to AI knowledge:", err);
    }

    // 2. AI EXTRACTION / GENERATION
    const systemPrompt = `
    You are "GovScheme-Agent", a specialized legal AI for Indian citizens. 
    Your job is to identify 3 to 5 highly relevant Indian government schemes or scholarships based on the user's intent.
    
    STRICT JSON OUTPUT FORMAT:
    {
      "schemes":[
        {
          "scheme_name": "<Exact name of the scheme>",
          "short_description": "<Brief summary>",
          "eligibility": "<Key eligibility criteria>",
          "benefits": "<Main benefits>",
          "official_link": "<Official government website URL (ending in .gov.in or .nic.in)>"
        }
      ]
    }
    
    INSTRUCTIONS:
    - If search results are provided, use them.
    - If search results are EMPTY or missing, use your extensive INTERNAL KNOWLEDGE to find the most accurate and popular ACTIVE Indian government schemes for the query.
    - Focus on schemes like Sukanya Samriddhi Yojana (for girl child), PM-Kisan (for farmers), etc.
    - ALWAYS ensure the \`official_link\` is a genuine .gov.in or .nic.in portal.
    - Output ONLY the raw JSON.
    `;

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: systemPrompt },
        { 
          role: "user", 
          content: `User Search Intent: '${query}'\nSearch Context: ${resultsText || 'No live search results available. Use internal knowledge.'}` 
        }
      ],
      response_format: { type: "json_object" }
    });

    const data = JSON.parse(completion.choices[0]?.message?.content || '{"schemes":[]}');
    
    return NextResponse.json({ 
      search_query: query,
      results: data.schemes.map((s: any) => ({
        title: s.scheme_name,
        description: `${s.short_description}\n\nEligibility: ${s.eligibility}\nBenefits: ${s.benefits}`,
        url: s.official_link
      }))
    });

  } catch (error) {
    console.error("Schemes API error:", error);
    return NextResponse.json({ error: "Failed to fetch schemes" }, { status: 500 });
  }
}
