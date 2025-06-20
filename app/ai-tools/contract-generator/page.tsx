"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, FileText, Download, Copy, Loader2, LayoutTemplateIcon as Template, Eye } from "lucide-react"
import CourseHeader from "@/components/course-header"
import { generateContent, isGeminiConfigured } from "@/lib/gemini"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { contractTemplates, getTemplateById, getAllCategories, type ContractTemplate } from "@/lib/contract-templates"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export default function ContractGeneratorPage() {
  const [selectedTemplate, setSelectedTemplate] = useState("")
  const [artistName, setArtistName] = useState("")
  const [clientName, setClientName] = useState("")
  const [eventDate, setEventDate] = useState("")
  const [venue, setVenue] = useState("")
  const [fee, setFee] = useState("")
  const [additionalTerms, setAdditionalTerms] = useState("")
  const [generatedContract, setGeneratedContract] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState("")
  const [previewTemplate, setPreviewTemplate] = useState<ContractTemplate | null>(null)

  const categories = getAllCategories()

  const generateContract = async () => {
    if (!isGeminiConfigured()) {
      setError("AI service is not configured. Please check your connection and try again.")
      return
    }

    if (!selectedTemplate || !artistName || !clientName) {
      setError("Please select a template and fill in all required fields.")
      return
    }

    setIsGenerating(true)
    setError("")

    try {
      const template = getTemplateById(selectedTemplate)
      if (!template) {
        setError("Selected template not found.")
        return
      }

      const context = `You are a legal assistant specializing in music industry contracts. Use the following contract template as your foundation and guide to generate a comprehensive, professional contract. Maintain the structure, legal language, and key clauses from the template while customizing it with the provided information.

TEMPLATE TO USE AS FOUNDATION:
${template.content}

Instructions:
1. Use the above template as your structural and legal foundation
2. Replace placeholder text with the specific information provided
3. Maintain all important legal clauses and protections from the template
4. Ensure the contract is comprehensive and professionally formatted
5. Include standard industry terms and conditions appropriate for this type of contract
6. Make sure all sections are complete and legally sound`

      const prompt = `Generate a ${template.name} based on the template provided, customized with the following details:

Artist/Performer: ${artistName}
Client/Venue/Label: ${clientName}
${eventDate ? `Event Date: ${eventDate}` : ""}
${venue ? `Venue/Location: ${venue}` : ""}
${fee ? `Fee/Compensation: $${fee}` : ""}
${additionalTerms ? `Additional Terms: ${additionalTerms}` : ""}

Please create a complete, professional contract that:
1. Follows the structure and legal framework of the provided template
2. Incorporates all the specific details provided above
3. Includes comprehensive terms and conditions
4. Maintains professional legal language
5. Ensures all parties' rights and obligations are clearly defined

Format the contract professionally with clear sections and appropriate legal language for the music industry.`

      const result = await generateContent(prompt, context)
      setGeneratedContract(result)
    } catch (err) {
      setError("Failed to generate contract. Please try again.")
      console.error(err)
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedContract)
  }

  const downloadContract = () => {
    const blob = new Blob([generatedContract], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    const template = getTemplateById(selectedTemplate)
    const fileName = template
      ? `${template.name.replace(/\s+/g, "-").toLowerCase()}-${artistName.replace(/\s+/g, "-").toLowerCase()}.txt`
      : `contract-${artistName.replace(/\s+/g, "-").toLowerCase()}.txt`
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const downloadTemplate = (template: ContractTemplate) => {
    const blob = new Blob([template.content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${template.name.replace(/\s+/g, "-").toLowerCase()}-template.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const selectedTemplateData = selectedTemplate ? getTemplateById(selectedTemplate) : null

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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-red-600 rounded-lg">
                    <FileText className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-white">Contract Generator</h1>
                    <p className="text-gray-400">Generate professional music industry contracts with AI</p>
                  </div>
                </div>
              </div>

              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Contract Template Selection</CardTitle>
                  <CardDescription className="text-gray-300">
                    Choose from professional contract templates
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {error && (
                    <Alert className="bg-red-900 border-red-700">
                      <AlertDescription className="text-red-200">{error}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="contractTemplate" className="text-white">
                      Contract Template *
                    </Label>
                    <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                        <SelectValue placeholder="Select a contract template" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        {categories.map((category) => (
                          <div key={category}>
                            <div className="px-2 py-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                              {category}
                            </div>
                            {contractTemplates
                              .filter((template) => template.category === category)
                              .map((template) => (
                                <SelectItem key={template.id} value={template.id} className="text-white">
                                  <div className="flex items-center justify-between w-full">
                                    <span>{template.name}</span>
                                  </div>
                                </SelectItem>
                              ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedTemplateData && (
                    <div className="bg-gray-800 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-white">{selectedTemplateData.name}</h4>
                          <p className="text-sm text-gray-400">{selectedTemplateData.description}</p>
                        </div>
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-gray-600 text-gray-300 hover:text-white"
                                onClick={() => setPreviewTemplate(selectedTemplateData)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="bg-gray-900 border-gray-700 max-w-4xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle className="text-white">
                                  {selectedTemplateData.name} - Template Preview
                                </DialogTitle>
                                <DialogDescription className="text-gray-300">
                                  {selectedTemplateData.description}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="bg-gray-800 rounded-lg p-4 max-h-[60vh] overflow-y-auto">
                                <pre className="text-sm text-gray-200 whitespace-pre-wrap font-mono">
                                  {selectedTemplateData.content}
                                </pre>
                              </div>
                            </DialogContent>
                          </Dialog>
                          <Button
                            onClick={() => downloadTemplate(selectedTemplateData)}
                            variant="outline"
                            size="sm"
                            className="border-gray-600 text-gray-300 hover:text-white"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="artistName" className="text-white">
                      Artist/Performer Name *
                    </Label>
                    <Input
                      id="artistName"
                      value={artistName}
                      onChange={(e) => setArtistName(e.target.value)}
                      placeholder="Enter artist or band name"
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="clientName" className="text-white">
                      Client/Venue/Label Name *
                    </Label>
                    <Input
                      id="clientName"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Enter client, venue, or label name"
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="eventDate" className="text-white">
                        Event Date
                      </Label>
                      <Input
                        id="eventDate"
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        className="bg-gray-800 border-gray-600 text-white"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="fee" className="text-white">
                        Fee/Compensation
                      </Label>
                      <Input
                        id="fee"
                        value={fee}
                        onChange={(e) => setFee(e.target.value)}
                        placeholder="Enter amount (numbers only)"
                        className="bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="venue" className="text-white">
                      Venue/Location
                    </Label>
                    <Input
                      id="venue"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="Enter venue name and address"
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="additionalTerms" className="text-white">
                      Additional Terms
                    </Label>
                    <Textarea
                      id="additionalTerms"
                      value={additionalTerms}
                      onChange={(e) => setAdditionalTerms(e.target.value)}
                      placeholder="Enter any specific terms, requirements, or conditions"
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400 min-h-[100px]"
                    />
                  </div>

                  <Button
                    onClick={generateContract}
                    disabled={isGenerating || !selectedTemplate || !artistName || !clientName}
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating Contract...
                      </>
                    ) : (
                      <>
                        <Template className="h-4 w-4 mr-2" />
                        Generate Contract from Template
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">Generated Contract</CardTitle>
                      <CardDescription className="text-gray-300">
                        Your AI-generated contract based on the selected template
                      </CardDescription>
                    </div>
                    {generatedContract && (
                      <div className="flex gap-2">
                        <Button
                          onClick={copyToClipboard}
                          variant="outline"
                          size="sm"
                          className="border-gray-600 text-gray-300 hover:text-white"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          onClick={downloadContract}
                          variant="outline"
                          size="sm"
                          className="border-gray-600 text-gray-300 hover:text-white"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {generatedContract ? (
                    <div className="bg-gray-800 rounded-lg p-4 max-h-[600px] overflow-y-auto">
                      <pre className="text-sm text-gray-200 whitespace-pre-wrap font-mono">{generatedContract}</pre>
                    </div>
                  ) : (
                    <div className="bg-gray-800 rounded-lg p-8 text-center">
                      <Template className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-400">
                        Select a contract template, fill in the details, and click "Generate Contract from Template" to
                        create your professional contract.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Template Benefits</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-xs text-gray-400 space-y-2">
                    <li>
                      • <strong>Professional Foundation:</strong> Based on industry-standard contract templates
                    </li>
                    <li>
                      • <strong>Comprehensive Coverage:</strong> Includes all essential legal clauses and protections
                    </li>
                    <li>
                      • <strong>AI Enhancement:</strong> Customized with your specific details while maintaining legal
                      integrity
                    </li>
                    <li>
                      • <strong>Download Originals:</strong> Access original templates for reference and comparison
                    </li>
                    <li>
                      • <strong>Multiple Categories:</strong> Performance, Recording, Management, and Licensing
                      contracts
                    </li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Important Legal Notice</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-gray-400">
                    These AI-generated contracts are based on professional templates but are for informational purposes
                    only and should not be considered legal advice. Always consult with a qualified attorney before
                    using any contract for business purposes. Review and customize the contract to meet your specific
                    needs and local laws.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
