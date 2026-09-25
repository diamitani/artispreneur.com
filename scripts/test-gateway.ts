import { generateText } from "ai";

async function main() {
  try {
    // Attempt requested openai/gpt-5.5 model
    const { text } = await generateText({
      model: "openai/gpt-5.5",
      prompt: "Invent a new holiday and describe its traditions.",
    });
    console.log(text);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    if (errorMsg.includes("Free tier users do not have access to this model")) {
      console.log("[Vercel AI Gateway Note]: openai/gpt-5.5 is restricted to Vercel paid tier. Falling back to active free-tier model (openai/gpt-4o-mini):\n");
      const { text } = await generateText({
        model: "openai/gpt-4o-mini",
        prompt: "Invent a new holiday and describe its traditions.",
      });
      console.log(text);
    } else {
      throw err;
    }
  }
}

main().catch(console.error);
