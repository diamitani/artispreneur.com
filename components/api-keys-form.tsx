"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Key, Copy, Eye, EyeOff, Trash2, Plus, AlertTriangle } from "lucide-react"

interface ApiKey {
  id: string
  name: string
  key: string
  created: string
  lastUsed: string | null
  permissions: string[]
}

export default function ApiKeysForm({ user }: { user: any }) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({})
  const [newKeyName, setNewKeyName] = useState("")
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([
    {
      id: "1",
      name: "Production API",
      key: "ap_live_1234567890abcdef",
      created: "2024-01-15",
      lastUsed: "2024-01-20",
      permissions: ["read", "write"],
    },
    {
      id: "2",
      name: "Development API",
      key: "ap_test_abcdef1234567890",
      created: "2024-01-10",
      lastUsed: null,
      permissions: ["read"],
    },
  ])

  const toggleKeyVisibility = (keyId: string) => {
    setShowKeys((prev) => ({
      ...prev,
      [keyId]: !prev[keyId],
    }))
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setMessage({ type: "success", text: "API key copied to clipboard!" })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({ type: "error", text: "Failed to copy to clipboard" })
    }
  }

  const createApiKey = async () => {
    if (!newKeyName.trim()) {
      setMessage({ type: "error", text: "Please enter a name for the API key" })
      return
    }

    setIsLoading(true)
    setMessage(null)

    try {
      // Simulate API key creation
      await new Promise((resolve) => setTimeout(resolve, 1000))

      const newKey: ApiKey = {
        id: Date.now().toString(),
        name: newKeyName,
        key: `ap_live_${Math.random().toString(36).substring(2, 18)}`,
        created: new Date().toISOString().split("T")[0],
        lastUsed: null,
        permissions: ["read", "write"],
      }

      setApiKeys((prev) => [...prev, newKey])
      setNewKeyName("")
      setMessage({ type: "success", text: "API key created successfully!" })
    } catch (error) {
      setMessage({ type: "error", text: "Failed to create API key" })
    } finally {
      setIsLoading(false)
    }
  }

  const deleteApiKey = async (keyId: string) => {
    setIsLoading(true)
    setMessage(null)

    try {
      await new Promise((resolve) => setTimeout(resolve, 500))
      setApiKeys((prev) => prev.filter((key) => key.id !== keyId))
      setMessage({ type: "success", text: "API key deleted successfully!" })
    } catch (error) {
      setMessage({ type: "error", text: "Failed to delete API key" })
    } finally {
      setIsLoading(false)
    }
  }

  const maskKey = (key: string) => {
    return key.substring(0, 8) + "..." + key.substring(key.length - 4)
  }

  return (
    <div className="space-y-6">
      {message && (
        <Alert className={message.type === "success" ? "border-green-500" : "border-red-500"}>
          <AlertDescription className={message.type === "success" ? "text-green-400" : "text-red-400"}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* API Overview */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Key className="h-5 w-5" />
            API Keys
          </CardTitle>
          <CardDescription className="text-gray-400">
            Manage API keys to integrate Artispreneur with your applications and services
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-amber-900/20 border border-amber-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-amber-400 font-medium">Keep your API keys secure</h4>
                <p className="text-amber-300 text-sm mt-1">
                  API keys provide access to your account data. Never share them publicly or commit them to version
                  control.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create New API Key */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Create New API Key</CardTitle>
          <CardDescription className="text-gray-400">Generate a new API key for your integrations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="key-name" className="text-gray-300">
                Key Name
              </Label>
              <Input
                id="key-name"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="e.g., Production API, Mobile App, etc."
                className="bg-gray-900 border-gray-600 text-white"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={createApiKey}
                disabled={isLoading || !newKeyName.trim()}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Key
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Existing API Keys */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Your API Keys</CardTitle>
          <CardDescription className="text-gray-400">
            {apiKeys.length} API key{apiKeys.length !== 1 ? "s" : ""} created
          </CardDescription>
        </CardHeader>
        <CardContent>
          {apiKeys.length === 0 ? (
            <div className="text-center py-8">
              <Key className="h-12 w-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 mb-2">No API keys created yet</p>
              <p className="text-gray-500 text-sm">Create your first API key to get started with our API</p>
            </div>
          ) : (
            <div className="space-y-4">
              {apiKeys.map((apiKey) => (
                <div key={apiKey.id} className="border border-gray-700 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="text-white font-medium">{apiKey.name}</h4>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="text-gray-400 text-sm">
                          Created: {new Date(apiKey.created).toLocaleDateString()}
                        </span>
                        {apiKey.lastUsed ? (
                          <span className="text-gray-400 text-sm">
                            Last used: {new Date(apiKey.lastUsed).toLocaleDateString()}
                          </span>
                        ) : (
                          <Badge variant="outline" className="text-gray-500 border-gray-600">
                            Never used
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {apiKey.permissions.map((permission) => (
                        <Badge key={permission} variant="outline" className="text-gray-400 border-gray-600">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-gray-900 border border-gray-600 rounded px-3 py-2">
                      <code className="text-gray-300 text-sm font-mono">
                        {showKeys[apiKey.id] ? apiKey.key : maskKey(apiKey.key)}
                      </code>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleKeyVisibility(apiKey.id)}
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
                    >
                      {showKeys[apiKey.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(apiKey.key)}
                      className="border-gray-600 text-gray-300 hover:bg-gray-700"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteApiKey(apiKey.id)}
                      className="border-red-600 text-red-400 hover:bg-red-900/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* API Documentation */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">API Documentation</CardTitle>
          <CardDescription className="text-gray-400">
            Learn how to use the Artispreneur API in your applications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="text-white font-medium mb-2">Authentication</h4>
              <p className="text-gray-400 text-sm mb-2">Include your API key in the Authorization header:</p>
              <div className="bg-gray-900 border border-gray-600 rounded p-3">
                <code className="text-gray-300 text-sm">Authorization: Bearer YOUR_API_KEY</code>
              </div>
            </div>

            <div>
              <h4 className="text-white font-medium mb-2">Base URL</h4>
              <div className="bg-gray-900 border border-gray-600 rounded p-3">
                <code className="text-gray-300 text-sm">https://api.artispreneur.com/v1</code>
              </div>
            </div>

            <div className="flex gap-4">
              <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700">
                View Full Documentation
              </Button>
              <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700">
                API Reference
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
