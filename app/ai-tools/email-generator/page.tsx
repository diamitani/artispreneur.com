"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ChevronLeft, Mail, Send, Bot, User, Copy, Loader2, Sparkles, AlertCircle } from "lucide-react"
import CourseHeader from "@/components/course-header"
import { generateStreamContent, isGeminiConfigured, testGeminiConnection } from "@/lib/gemini"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

interface QuickPrompt {
  label: string
  prompt: string
  category: string
}

const quickPrompts: QuickPrompt[] = [
  {
    label: "Venue Booking Inquiry",
    prompt:
      "I need help writing an email to a venue about booking a show. Can you help me craft a professional inquiry?",
    category: "Venues",
  },
  {
    label: "Playlist Submission",
    prompt: "I want to submit my music to a Spotify playlist curator. Help me write a compelling pitch email.",
    category: "Playlists",
  },
  {
    label: "Blog Feature Request",
    prompt:
      "I'd like to reach out to a music blog for a potential feature or interview. Can you help me write this email?",
    category: "Media",
  },
  {
    label: "Brand Partnership",
    prompt:
      "I want to propose a brand partnership or sponsorship opportunity. Help me write a professional proposal email.",
    category: "Brands",
  },
  {
    label: "Radio Station Pitch",
    prompt: "I need to pitch my music to a radio station for airplay consideration. Can you help me write this email?",
    category: "Radio",
  },
  {
    label: "Festival Application",
    prompt: "I want to apply to perform at a music festival. Help me write a compelling application email.",
    category: "Festivals",
  },
  {
    label: "Collaboration Request",
    prompt: "I'd like to reach out to another artist for a potential collaboration. Can you help me write this email?",
    category: "Artists",
  },
  {
    label: "Press Release",
    prompt: "I need to write an email to music journalists about my new release. Help me craft a press outreach email.",
    category: "Press",
  },
]

export default function EmailGeneratorPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content:
        "Hey there! I'm here to help you write amazing emails for your music career. Whether you're reaching out to venues, playlist curators, blogs, or anyone else in the industry, I've got you covered. What kind of email are you looking to write today?",
      timestamp: new Date(),
    },
  ])
  const [inputMessage, setInputMessage] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState("")
  const [connectionStatus, setConnectionStatus] = useState<"checking" | "connected" | "error">("checking")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    // Test connection on component mount
    const checkConnection = async () => {
      try {
        const isConnected = await testGeminiConnection()
        setConnectionStatus(isConnected ? "connected" : "error")
        if (!isConnected) {
          setError("Unable to connect to AI service. Please try refreshing the page.")
        }
      } catch (err) {
        setConnectionStatus("error")
        setError("Unable to connect to AI service. Please try refreshing the page.")
      }
    }

    checkConnection()
  }, [])

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || isGenerating) return

    if (!isGeminiConfigured() || connectionStatus !== "connected") {
      setError("AI service is not available. Please try refreshing the page.")
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: message,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputMessage("")
    setIsGenerating(true)
    setError("")

    try {
      const systemContext = `You are a friendly, conversational email writing assistant who specializes in helping musicians and artists with their professional communications. You have a casual, approachable tone but you know the music industry inside and out.

Your communication style:
- Write in a natural, conversational way like you're talking to a friend
- Keep responses flowing and easy to read - no bullet points, bold text, or formatting
- Ask follow-up questions naturally in conversation
- Be encouraging and supportive
- Share practical tips casually within the conversation
- Keep things concise but helpful

You help with all kinds of music industry emails like venue bookings, playlist submissions, blog outreach, brand partnerships, radio pitches, festival applications, artist collaborations, and press outreach.

When someone asks for help, have a natural conversation to understand what they need, then provide email content that sounds professional but authentic. Always ask what specific details they want to include to make the email more personal and effective.

Never use formatting like ** or ## or bullet points. Just write naturally like you're having a conversation.`

      const conversationHistory = messages
        .map((msg) => `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}`)
        .join("\n\n")

      const fullPrompt = `${conversationHistory}\n\nUser: ${message}`

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])

      let fullResponse = ""
      try {
        for await (const chunk of generateStreamContent(fullPrompt, systemContext)) {
          fullResponse += chunk
          setMessages((prev) =>
            prev.map((msg) => (msg.id === assistantMessage.id ? { ...msg, content: fullResponse } : msg)),
          )
        }
      } catch (streamError) {
        console.error("Streaming failed, trying non-streaming approach:", streamError)
        // If streaming fails, remove the empty message and show error
        setMessages((prev) => prev.filter((msg) => msg.id !== assistantMessage.id))
        throw streamError
      }
    } catch (err) {
      console.error("Error in handleSendMessage:", err)
      setError("Failed to generate response. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleQuickPrompt = (prompt: string) => {
    if (connectionStatus === "connected") {
      handleSendMessage(prompt)
    }
  }

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage(inputMessage)
    }
  }

  const categories = Array.from(new Set(quickPrompts.map((p) => p.category)))

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <CourseHeader />
      <main className="flex-1">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 max-w-7xl">
          <div className="mb-6">
            <Link
              href="/ai-tools"
              className="inline-flex items-center text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back to AI Tools
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Quick Prompts Sidebar */}
            <div className="lg:col-span-1 space-y-4">
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    Quick Start
                    {connectionStatus === "checking" && <Loader2 className="h-3 w-3 animate-spin text-yellow-500" />}
                    {connectionStatus === "connected" && <div className="w-2 h-2 bg-green-500 rounded-full" />}
                    {connectionStatus === "error" && <AlertCircle className="h-3 w-3 text-red-500" />}
                  </CardTitle>
                  <CardDescription className="text-gray-300 text-xs">
                    {connectionStatus === "checking" && "Connecting to AI..."}
                    {connectionStatus === "connected" && "Choose a template to get started"}
                    {connectionStatus === "error" && "AI service unavailable"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {categories.map((category) => (
                    <div key={category} className="space-y-2">
                      <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wide">{category}</h4>
                      {quickPrompts
                        .filter((prompt) => prompt.category === category)
                        .map((prompt, index) => (
                          <Button
                            key={index}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleQuickPrompt(prompt.prompt)}
                            className="w-full justify-start text-left h-auto p-2 text-xs text-gray-300 hover:text-white hover:bg-gray-800"
                            disabled={isGenerating || connectionStatus !== "connected"}
                          >
                            {prompt.label}
                          </Button>
                        ))}
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Email Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-xs text-gray-400 space-y-1">
                    <li>• Be specific about your goals</li>
                    <li>• Include relevant links (music, social media)</li>
                    <li>• Mention mutual connections when possible</li>
                    <li>• Keep it concise but compelling</li>
                    <li>• Always include a clear call-to-action</li>
                    <li>• Personalize for each recipient</li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Chat Interface */}
            <div className="lg:col-span-3">
              <Card className="bg-gray-900 border-gray-700 h-[700px] flex flex-col">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-600 rounded-lg">
                      <Mail className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-white">Email Writing Assistant</CardTitle>
                      <CardDescription className="text-gray-300">
                        Professional email content for music industry outreach
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col p-0">
                  {error && (
                    <div className="px-6 pb-4">
                      <Alert className="bg-red-900 border-red-700">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-red-200">{error}</AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {connectionStatus === "checking" && (
                    <div className="px-6 pb-4">
                      <Alert className="bg-yellow-900 border-yellow-700">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <AlertDescription className="text-yellow-200">Connecting to AI service...</AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto px-6 space-y-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`flex gap-3 max-w-[80%] ${message.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                              message.role === "user" ? "bg-blue-600" : "bg-red-600"
                            }`}
                          >
                            {message.role === "user" ? (
                              <User className="h-4 w-4 text-white" />
                            ) : (
                              <Bot className="h-4 w-4 text-white" />
                            )}
                          </div>
                          <div
                            className={`rounded-lg p-4 ${
                              message.role === "user" ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-200"
                            }`}
                          >
                            <div className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</div>
                            {message.role === "assistant" && message.content && (
                              <Button
                                onClick={() => copyMessage(message.content)}
                                variant="ghost"
                                size="sm"
                                className="mt-2 h-6 px-2 text-xs text-gray-400 hover:text-white"
                              >
                                <Copy className="h-3 w-3 mr-1" />
                                Copy
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {isGenerating && (
                      <div className="flex gap-3 justify-start">
                        <div className="flex gap-3 max-w-[80%]">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-red-600">
                            <Bot className="h-4 w-4 text-white" />
                          </div>
                          <div className="rounded-lg p-4 bg-gray-800 text-gray-200">
                            <div className="flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span className="text-sm">Writing your email...</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input */}
                  <div className="border-t border-gray-700 p-4">
                    <div className="flex gap-2">
                      <Input
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={
                          connectionStatus === "connected"
                            ? "Tell me about the email you need help with..."
                            : "Connecting to AI service..."
                        }
                        className="flex-1 bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                        disabled={isGenerating || connectionStatus !== "connected"}
                      />
                      <Button
                        onClick={() => handleSendMessage(inputMessage)}
                        disabled={isGenerating || !inputMessage.trim() || connectionStatus !== "connected"}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
