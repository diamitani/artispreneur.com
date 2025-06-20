"use client"

import type React from "react"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, Shield, Key, Mail, Trash2, AlertTriangle } from "lucide-react"

export default function AccountSecurityForm({ user }: { user: any }) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setMessage(null)

    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "New passwords don't match" })
      setIsLoading(false)
      return
    }

    if (newPassword.length < 8) {
      setMessage({ type: "error", text: "Password must be at least 8 characters long" })
      setIsLoading(false)
      return
    }

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (error) throw error

      setMessage({ type: "success", text: "Password updated successfully!" })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (error: any) {
      setMessage({ type: "error", text: error.message || "Failed to update password" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmailChange = async () => {
    // This would typically open a modal or redirect to email change flow
    setMessage({ type: "error", text: "Email change functionality coming soon" })
  }

  const handleDeleteAccount = async () => {
    // This would typically open a confirmation modal
    setMessage({ type: "error", text: "Account deletion requires additional confirmation" })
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

      {/* Account Information */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Account Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Email Address</Label>
              <p className="text-white">{user.email}</p>
            </div>
            <Button
              variant="outline"
              onClick={handleEmailChange}
              className="border-gray-600 text-gray-300 hover:bg-gray-700"
            >
              Change Email
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Account Created</Label>
              <p className="text-white">{new Date(user.created_at).toLocaleDateString()}</p>
            </div>
            <Badge variant="outline" className="text-green-400 border-green-600">
              Verified
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Password Change */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Key className="h-5 w-5" />
            Change Password
          </CardTitle>
          <CardDescription className="text-gray-400">Update your password to keep your account secure</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <Label htmlFor="current-password" className="text-gray-300">
                Current Password
              </Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="bg-gray-900 border-gray-600 text-white"
                required
              />
            </div>

            <div>
              <Label htmlFor="new-password" className="text-gray-300">
                New Password
              </Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="bg-gray-900 border-gray-600 text-white"
                minLength={8}
                required
              />
            </div>

            <div>
              <Label htmlFor="confirm-password" className="text-gray-300">
                Confirm New Password
              </Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-gray-900 border-gray-600 text-white"
                minLength={8}
                required
              />
            </div>

            <Button type="submit" disabled={isLoading} className="bg-red-600 hover:bg-red-700 text-white">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-4 w-4" />
                  Update Password
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Two-Factor Authentication</Label>
              <p className="text-gray-400 text-sm">Add an extra layer of security to your account</p>
            </div>
            <Badge variant="outline" className="text-gray-400 border-gray-600">
              Coming Soon
            </Badge>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Login Notifications</Label>
              <p className="text-gray-400 text-sm">Get notified when someone logs into your account</p>
            </div>
            <Badge variant="outline" className="text-green-400 border-green-600">
              Enabled
            </Badge>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-gray-300">Session Management</Label>
              <p className="text-gray-400 text-sm">View and manage your active sessions</p>
            </div>
            <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700">
              Manage Sessions
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="bg-red-900/20 border-red-800">
        <CardHeader>
          <CardTitle className="text-red-400 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Danger Zone
          </CardTitle>
          <CardDescription className="text-red-300">Irreversible and destructive actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-red-400">Delete Account</Label>
              <p className="text-red-300 text-sm">Permanently delete your account and all associated data</p>
            </div>
            <Button variant="destructive" onClick={handleDeleteAccount} className="bg-red-600 hover:bg-red-700">
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
