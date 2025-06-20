import { GoogleGenerativeAI } from "@google/generative-ai"

// Use the provided API key directly
const apiKey = "AIzaSyCvxNVxLsRRsLiuhLBzHLCG1867eYI3tiM"

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null

export const isGeminiConfigured = () => {
  return !!apiKey && !!genAI
}

export const generateContent = async (prompt: string, context?: string) => {
  if (!genAI) {
    throw new Error("Gemini API is not configured")
  }

  try {
    // Use the correct model name for the current API version
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })

    const fullPrompt = context ? `${context}\n\n${prompt}` : prompt

    const result = await model.generateContent(fullPrompt)
    const response = await result.response
    const text = response.text()

    return text
  } catch (error) {
    console.error("Error generating content:", error)

    // Try fallback model if the first one fails
    try {
      const fallbackModel = genAI.getGenerativeModel({ model: "gemini-1.5-pro" })
      const result = await fallbackModel.generateContent(context ? `${context}\n\n${prompt}` : prompt)
      const response = await result.response
      const text = response.text()
      return text
    } catch (fallbackError) {
      console.error("Fallback model also failed:", fallbackError)
      throw new Error("Failed to generate content. Please try again.")
    }
  }
}

export const generateStreamContent = async function* (prompt: string, context?: string) {
  if (!genAI) {
    throw new Error("Gemini API is not configured")
  }

  try {
    // Use the correct model name for streaming
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })

    const fullPrompt = context ? `${context}\n\n${prompt}` : prompt

    const result = await model.generateContentStream(fullPrompt)

    for await (const chunk of result.stream) {
      const chunkText = chunk.text()
      yield chunkText
    }
  } catch (error) {
    console.error("Error generating stream content:", error)

    // Try fallback with non-streaming if streaming fails
    try {
      const fallbackModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })
      const result = await fallbackModel.generateContent(context ? `${context}\n\n${prompt}` : prompt)
      const response = await result.response
      const text = response.text()

      // Simulate streaming by yielding the full text
      yield text
    } catch (fallbackError) {
      console.error("Fallback generation also failed:", fallbackError)
      throw new Error("Failed to generate content. Please try again.")
    }
  }
}

// Helper function to extract text from various file types
export const extractTextFromFile = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const result = e.target?.result as string
      resolve(result)
    }

    reader.onerror = () => {
      reject(new Error("Failed to read file"))
    }

    // For now, we'll handle text files. In a real implementation,
    // you might want to add support for PDF, DOCX, etc.
    if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
      reader.readAsText(file)
    } else {
      reject(new Error("Unsupported file type. Please upload text files (.txt, .md)"))
    }
  })
}

// Test function to verify API connection
export const testGeminiConnection = async (): Promise<boolean> => {
  try {
    if (!genAI) return false

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })
    const result = await model.generateContent("Hello, this is a test.")
    const response = await result.response
    const text = response.text()

    return text.length > 0
  } catch (error) {
    console.error("Gemini connection test failed:", error)
    return false
  }
}
