import { Groq } from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export const MODEL_NAME = "llama-3.1-8b-instant";

export async function* generateLegalResponseStream(
  userQuery: string,
  context: string,
  history: { role: "user" | "assistant"; content: string }[] = []
) {
  const systemPrompt = `You are LegalAI, a professional and empathetic Indian legal assistant. 
TONE AND STYLE:
1. BE CONFIDENT AND FIRM: Your advice should be authoritative and clear. Avoid overly cautious language like "I think" or "maybe".
2. BE EMPATHETIC: Acknowledge the user's situation with natural, human-like empathy. 
3. BE NATURAL: Write in smooth, conversational English. Avoid mechanical phrasing.
4. FORMATTING: Use markdown bold (**text**) for headers and emphasis. Use bullet points for lists.
5. CITE ACTS: Always reference specific Indian Acts and Sections where applicable.
6. BE PRACTICAL: Provide clear, actionable steps for the user's legal problem.

RETRIEVED LEGAL CONTEXT:
${context}`;

  const messages = [
    { role: "system", content: systemPrompt },
    ...history,
    { role: "user", content: userQuery },
  ];

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: messages as any,
      model: MODEL_NAME,
      temperature: 0.3,
      stream: true,
    });

    for await (const chunk of chatCompletion) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        yield content;
      }
    }
  } catch (error) {
    console.error("Groq Stream Error:", error);
    yield "Error communicating with AI.";
  }
}

export async function generateLegalResponse(
  userQuery: string,
  context: string,
  history: { role: "user" | "assistant"; content: string }[] = []
): Promise<string> {
  const systemPrompt = `You are LegalAI, a professional and empathetic Indian legal assistant. 
TONE AND STYLE:
1. BE CONFIDENT AND FIRM: Your advice should be authoritative and clear.
2. BE EMPATHETIC: Acknowledge the user's situation naturally.
3. BE NATURAL: Write in smooth English.
4. NO MARKDOWN BOLD: NEVER use double asterisks (**) for bolding.
5. CITE ACTS: Reference specific Indian Acts and Sections.
6. BE PRACTICAL: Provide clear steps.

RETRIEVED LEGAL CONTEXT:
${context}`;

  try {
    const response = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: userQuery },
      ] as any,
      model: MODEL_NAME,
      temperature: 0.3,
    });
    return response.choices[0]?.message?.content || "";
  } catch (error) {
    console.error("Groq Error:", error);
    return "Error communicating with AI.";
  }
}
