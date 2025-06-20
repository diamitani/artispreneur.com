"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

const serviceOptions = [
  "Custom EPKs",
  "Email Campaign Management",
  "Custom AI Tools",
  "Custom Artist Website Design",
  "Publishing Administration",
  "Talent Booking",
]

export default function AgencyContactForm() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [selectedService, setSelectedService] = useState("")
  const [message, setMessage] = useState("")
  const [submissionStatus, setSubmissionStatus] = useState<"idle" | "submitting" | "success" | "error">("idle")
  const [feedbackMessage, setFeedbackMessage] = useState("")

  const isValidEmail = (email: string) => {
    // Basic email validation regex
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmissionStatus("submitting")
    setFeedbackMessage("")

    if (!isValidEmail(email)) {
      setSubmissionStatus("error")
      setFeedbackMessage("Please enter a valid email address.")
      return
    }

    if (!name || !selectedService || !message) {
      setSubmissionStatus("error")
      setFeedbackMessage("Please fill out all required fields.")
      return
    }

    const webhookUrl = process.env.NEXT_PUBLIC_MAKE_WEBHOOK_URL
    if (!webhookUrl) {
      console.error("Make.com webhook URL is not configured.")
      setSubmissionStatus("error")
      setFeedbackMessage("Form submission is currently unavailable. Please try again later.")
      return
    }

    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          service: selectedService,
          message,
          submittedAt: new Date().toISOString(),
        }),
      })

      if (response.ok) {
        setSubmissionStatus("success")
        setFeedbackMessage("Thank you! Your message has been sent successfully. We will get back to you shortly.")
        setName("")
        setEmail("")
        setSelectedService("")
        setMessage("")
      } else {
        const errorData = await response.text()
        console.error("Submission failed:", response.status, errorData)
        setSubmissionStatus("error")
        setFeedbackMessage(
          `Sorry, there was an issue sending your message (Status: ${response.status}). Please try again.`,
        )
      }
    } catch (error) {
      console.error("Network error or other issue:", error)
      setSubmissionStatus("error")
      setFeedbackMessage("A network error occurred. Please check your connection and try again.")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 w-full max-w-lg mx-auto">
      <div>
        <Label htmlFor="name" className="text-gray-300">
          Full Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:ring-red-500 focus:border-red-500 mt-1"
          placeholder="e.g. Jane Doe"
        />
      </div>

      <div>
        <Label htmlFor="email" className="text-gray-300">
          Email Address <span className="text-red-500">*</span>
        </Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:ring-red-500 focus:border-red-500 mt-1"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <Label htmlFor="service" className="text-gray-300">
          Service of Interest <span className="text-red-500">*</span>
        </Label>
        <Select value={selectedService} onValueChange={setSelectedService} required>
          <SelectTrigger
            id="service"
            className="bg-gray-800 border-gray-700 text-white focus:ring-red-500 focus:border-red-500 mt-1 [&>span]:line-clamp-none"
            aria-label="Select a service"
          >
            <SelectValue placeholder="Select a service..." />
          </SelectTrigger>
          <SelectContent className="bg-gray-800 border-gray-700 text-white">
            {serviceOptions.map((option) => (
              <SelectItem key={option} value={option} className="hover:bg-gray-700 focus:bg-red-600">
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="message" className="text-gray-300">
          Your Message / Inquiry <span className="text-red-500">*</span>
        </Label>
        <Textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          rows={5}
          className="bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:ring-red-500 focus:border-red-500 mt-1"
          placeholder="Tell us more about your project or needs..."
        />
      </div>

      {submissionStatus === "success" && feedbackMessage && (
        <Alert variant="default" className="bg-green-900/30 border-green-500 text-green-300">
          <CheckCircle2 className="h-5 w-5 text-green-400" />
          <AlertTitle className="font-semibold text-green-300">Success!</AlertTitle>
          <AlertDescription>{feedbackMessage}</AlertDescription>
        </Alert>
      )}

      {submissionStatus === "error" && feedbackMessage && (
        <Alert variant="destructive" className="bg-red-900/30 border-red-500 text-red-300">
          <AlertCircle className="h-5 w-5 text-red-400" />
          <AlertTitle className="font-semibold text-red-300">Error</AlertTitle>
          <AlertDescription>{feedbackMessage}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        disabled={submissionStatus === "submitting"}
        className="w-full bg-red-600 hover:bg-red-700 text-white text-lg py-3 disabled:opacity-70"
      >
        {submissionStatus === "submitting" ? "Submitting..." : "Send Message"}
      </Button>
    </form>
  )
}
