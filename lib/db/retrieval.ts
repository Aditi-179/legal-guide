import { prisma } from "@/lib/db";
import { getEmbedding } from "@/lib/ai/embeddings";

export interface SearchResult {
  content: string;
  act_name: string;
  section: string;
  title: string;
  score: number;
}

export async function hybridSearch(query: string, topK: number = 4): Promise<SearchResult[]> {
  try {
    // 1. Get query embedding
    const queryEmbedding = await getEmbedding(query);
    const vectorString = `[${queryEmbedding.join(",")}]`;

    // 2. Perform vector search using raw SQL (pgvector)
    const results = await prisma.$queryRawUnsafe<any[]>(`
      SELECT 
        rag_text as content,
        act_name,
        section_number as section,
        section_title as title,
        1 - (embedding <=> '${vectorString}'::vector) as score
      FROM legal_documents
      ORDER BY embedding <=> '${vectorString}'::vector
      LIMIT ${topK}
    `);

    if (results && results.length > 0) {
      return results.map(r => ({
        ...r,
        score: Math.round(Number(r.score) * 10000) / 10000
      }));
    }
  } catch (error) {
    console.warn("Vector search failed, falling back to keyword:", error);
  }

  // 3. Fallback to keyword search over mapping table if vector search fails
  try {
    const words = query.toLowerCase().split(" ").filter(w => w.length > 2);
    const mappings = await prisma.ipcBnsMapping.findMany();
    
    const scored = mappings
      .map(m => {
        const haystack = `${m.ipcSection} ${m.bnsSection} ${m.title} ${m.summary}`.toLowerCase();
        const score = words.reduce((acc, w) => acc + (haystack.includes(w) ? 1 : 0), 0);
        return { m, score };
      })
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return scored.map(x => ({
      content: `${x.m.title}. ${x.m.summary} ${x.m.notes}`,
      act_name: "IPC/BNS Mapping",
      section: `IPC ${x.m.ipcSection} → BNS ${x.m.bnsSection}`,
      title: x.m.title,
      score: 0.5
    }));
  } catch (error) {
    console.error("Keyword fallback failed:", error);
    return [];
  }
}
