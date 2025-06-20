"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ExternalLink, Settings, CheckCircle2, AlertCircle, Music, Mail, Calendar, BarChart2, Zap } from "lucide-react"

interface Integration {
  id: string
  name: string
  description: string
  icon: React.ElementType
  category: string
  connected: boolean
  status: "active" | "error" | "pending"
  features: string[]
  website: string
}

const integrations: Integration[] = [
  {
    id: "spotify",
    name: "Spotify for Artists",
    description: "Sync your Spotify analytics and track performance",
    icon: Music,
    category: "streaming",
    connected: true,
    status: "active",
    features: ["Stream analytics", "Playlist tracking", "Fan insights"],
    website: "https://artists.spotify.com",
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    description: "Sync your fan email list and send newsletters",
    icon: Mail,
    category: "marketing",
    connected: false,
    status: "pending",
    features: ["Email campaigns", "Fan segmentation", "Analytics"],
    website: "https://mailchimp.com",
  },
  {
    id: "bandsintown",
    name: "Bandsintown",
    description: "Automatically sync your tour dates and events",
    icon: Calendar,
    category: "events",
    connected: true,
    status: "error",
    features: ["Event sync", "Fan notifications", "Ticket sales"],
    website: "https://bandsintown.com",
  },
  {
    id: "google-analytics",
    name: "Google Analytics",
    description: "Track website and EPK performance",
    icon: BarChart2,
    category: "analytics",
    connected: false,
    status: "pending",
    features: ["Website analytics", "EPK views", "Traffic sources"],
    website: "https://analytics.google.com",
  },
  {
    id: "zapier",
    name: "Zapier",
    description: "Connect with 5000+ apps and automate workflows",
    icon: Zap,
    category: "automation",
    connected: false,
    status: "pending",
    features: ["Workflow automation", "Custom triggers", "Multi-app sync"],
    website: "https://zapier.com",
  },
]

const categories = [
  { id: "all", label: "All Integrations" },
  { id: "streaming", label: "Streaming" },
  { id: "marketing", label: "Marketing" },
  { id: "events", label: "Events" },
  { id: "analytics", label: "Analytics" },
  { id: "automation", label: "Automation" },
]

export default function IntegrationsForm({ user }: { user: any }) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [integrationStates, setIntegrationStates] = useState<Record<string, boolean>>(
    integrations.reduce(
      (acc, integration) => ({
        ...acc,
        [integration.id]: integration.connected,
      }),
      {},
    ),
  )

  const handleToggleIntegration = async (integrationId: string, enabled: boolean) => {
    setIsLoading(true)
    setMessage(null)

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      setIntegrationStates((prev) => ({
        ...prev,
        [integrationId]: enabled,
      }))

      const integration = integrations.find((i) => i.id === integrationId)
      setMessage({
        type: "success",
        text: `${integration?.name} ${enabled ? "connected" : "disconnected"} successfully!`,
      })
    } catch (error) {
      setMessage({ type: "error", text: "Failed to update integration" })
    } finally {
      setIsLoading(false)
    }
  }

  const filteredIntegrations =
    selectedCategory === "all"
      ? integrations
      : integrations.filter((integration) => integration.category === selectedCategory)

  const connectedCount = Object.values(integrationStates).filter(Boolean).length

  return (
    <div className="space-y-6">
      {message && (
        <Alert className={message.type === "success" ? "border-green-500" : "border-red-500"}>
          <AlertDescription className={message.type === "success" ? "text-green-400" : "text-red-400"}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Overview */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Integrations Overview
          </CardTitle>
          <CardDescription className="text-gray-400">
            Connect your favorite tools and services to streamline your workflow
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{connectedCount}</div>
              <div className="text-gray-400 text-sm">Connected</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{integrations.length - connectedCount}</div>
              <div className="text-gray-400 text-sm">Available</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">{categories.length - 1}</div>
              <div className="text-gray-400 text-sm">Categories</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-white">24/7</div>
              <div className="text-gray-400 text-sm">Sync</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.id ? "default" : "outline"}
            onClick={() => setSelectedCategory(category.id)}
          >
            {category.label}
          </Button>
        ))}
      </div>

      {/* Integrations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredIntegrations.map((integration) => (
          <Card key={integration.id} className="bg-gray-800 border-gray-700">
            <CardHeader className="space-y-0 pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {/* @ts-expect-error */}
                  <integration.icon className="h-5 w-5 text-white" />
                  <CardTitle className="text-white">{integration.name}</CardTitle>
                </div>
                {integration.status === "active" && (
                  <Badge variant="secondary">
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Active
                  </Badge>
                )}
                {integration.status === "pending" && (
                  <Badge variant="outline">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Pending
                  </Badge>
                )}
                {integration.status === "error" && (
                  <Badge variant="destructive">
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Error
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-400">{integration.description}</CardDescription>
              <Separator className="my-4 bg-gray-700" />
              <div className="space-y-2">
                <div className="font-bold text-white">Features</div>
                <ul className="list-disc list-inside text-sm text-gray-400">
                  {integration.features.map((feature, index) => (
                    <li key={index}>{feature}</li>
                  ))}
                </ul>
              </div>
              <Separator className="my-4 bg-gray-700" />
              <div className="flex items-center justify-between">
                <Label htmlFor={integration.id} className="text-white">
                  {integration.connected ? "Connected" : "Disconnected"}
                </Label>
                <Switch
                  id={integration.id}
                  checked={integrationStates[integration.id]}
                  onCheckedChange={(checked) => handleToggleIntegration(integration.id, checked)}
                  disabled={isLoading}
                />
              </div>
              <div className="flex justify-end">
                <Button variant="link" asChild>
                  <a
                    href={integration.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-gray-300"
                  >
                    Learn More
                    <ExternalLink className="h-4 w-4 ml-1" />
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
