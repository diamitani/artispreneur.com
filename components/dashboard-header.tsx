import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { User, LogOut } from "lucide-react"

interface DashboardHeaderProps {
  user?: any
  profile?: any
}

export function DashboardHeader({ user, profile }: DashboardHeaderProps) {
  return (
    <Card className="w-full rounded-none border-b border-border bg-background">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        </div>

        <div className="flex items-center space-x-4">
          {profile?.artist_name && (
            <span className="text-sm text-muted-foreground">Welcome, {profile.artist_name}</span>
          )}

          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm">
              <User className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}
