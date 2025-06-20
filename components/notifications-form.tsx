"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, Save, Bell, Mail, TrendingUp } from "lucide-react"

interface NotificationSettings {
  email_notifications: boolean
  push_notifications: boolean
  marketing_emails: boolean
  course_updates: boolean
  ai_tool_updates: boolean
  epk_activity: boolean
  booking_inquiries: boolean
  platform_updates: boolean
  weekly_digest: boolean
  monthly_report: boolean
}

export default function NotificationsForm({ user }: { user: any }) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [settings, setSettings] = useState<NotificationSettings>({
    email_notifications: true,
    push_notifications: true,
    marketing_emails: false,
    course_updates: true,
    ai_tool_updates: true,
    epk_activity: true,
    booking_inquiries: true,
    platform_updates: true,
    weekly_digest: true,
    monthly_report: false,
  })

  const handleSettingChange = (key: keyof NotificationSettings, value: boolean) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  const handleSave = async () => {
    setIsLoading(true)
    setMessage(null)

    try {
      // Here you would save to your database
      // For now, we'll simulate a successful save
      await new Promise((resolve) => setTimeout(resolve, 1000))

      setMessage({ type: "success", text: "Notification preferences updated successfully!" })
    } catch (error) {
      setMessage({ type: "error", text: "Failed to update notification preferences" })
    } finally {
      setIsLoading(false)
    }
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

      {/* General Notifications */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Bell className="h-5 w-5" />
            General Notifications
          </CardTitle>
          <CardDescription className="text-gray-400">
            Control how you receive notifications from our platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Email Notifications</Label>
              <p className="text-gray-400 text-sm">Receive notifications via email</p>
            </div>
            <Switch
              checked={settings.email_notifications}
              onCheckedChange={(checked) => handleSettingChange("email_notifications", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Push Notifications</Label>
              <p className="text-gray-400 text-sm">Receive browser push notifications</p>
            </div>
            <Switch
              checked={settings.push_notifications}
              onCheckedChange={(checked) => handleSettingChange("push_notifications", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Marketing Emails</Label>
              <p className="text-gray-400 text-sm">Receive promotional content and offers</p>
            </div>
            <Switch
              checked={settings.marketing_emails}
              onCheckedChange={(checked) => handleSettingChange("marketing_emails", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Platform Activity */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Platform Activity
          </CardTitle>
          <CardDescription className="text-gray-400">
            Get notified about activity related to your account and content
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Course Updates</Label>
              <p className="text-gray-400 text-sm">New courses and chapter releases</p>
            </div>
            <Switch
              checked={settings.course_updates}
              onCheckedChange={(checked) => handleSettingChange("course_updates", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">AI Tool Updates</Label>
              <p className="text-gray-400 text-sm">New AI tools and feature announcements</p>
            </div>
            <Switch
              checked={settings.ai_tool_updates}
              onCheckedChange={(checked) => handleSettingChange("ai_tool_updates", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">EPK Activity</Label>
              <p className="text-gray-400 text-sm">Views, downloads, and contact requests</p>
            </div>
            <Switch
              checked={settings.epk_activity}
              onCheckedChange={(checked) => handleSettingChange("epk_activity", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Booking Inquiries</Label>
              <p className="text-gray-400 text-sm">New booking requests and messages</p>
            </div>
            <Switch
              checked={settings.booking_inquiries}
              onCheckedChange={(checked) => handleSettingChange("booking_inquiries", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Platform Updates</Label>
              <p className="text-gray-400 text-sm">Important platform announcements</p>
            </div>
            <Switch
              checked={settings.platform_updates}
              onCheckedChange={(checked) => handleSettingChange("platform_updates", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Digest & Reports */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Digest & Reports
          </CardTitle>
          <CardDescription className="text-gray-400">
            Receive periodic summaries of your activity and progress
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Weekly Digest</Label>
              <p className="text-gray-400 text-sm">Weekly summary of your activity and progress</p>
            </div>
            <Switch
              checked={settings.weekly_digest}
              onCheckedChange={(checked) => handleSettingChange("weekly_digest", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Monthly Report</Label>
              <p className="text-gray-400 text-sm">Detailed monthly analytics and insights</p>
            </div>
            <Switch
              checked={settings.monthly_report}
              onCheckedChange={(checked) => handleSettingChange("monthly_report", checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isLoading} className="bg-red-600 hover:bg-red-700 text-white">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Preferences
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
