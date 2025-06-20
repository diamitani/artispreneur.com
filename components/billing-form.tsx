"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CreditCard, Calendar, Zap, Star, Crown, CheckCircle2 } from "lucide-react"

const plans = [
  {
    id: "free",
    name: "Free",
    price: 0,
    interval: "forever",
    description: "Perfect for getting started",
    features: [
      "Basic EPK creation",
      "3 AI tool uses per month",
      "Access to free courses",
      "Basic analytics",
      "Community support",
    ],
    limitations: ["Limited AI tool usage", "Basic templates only", "Artispreneur branding"],
  },
  {
    id: "pro",
    name: "Pro",
    price: 19,
    interval: "month",
    description: "For serious independent artists",
    features: [
      "Unlimited AI tool usage",
      "Premium EPK templates",
      "All courses included",
      "Advanced analytics",
      "Priority support",
      "Custom domain",
      "Remove branding",
      "Export capabilities",
    ],
    popular: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: 49,
    interval: "month",
    description: "For labels and management companies",
    features: [
      "Everything in Pro",
      "Multiple artist profiles",
      "Team collaboration",
      "White-label options",
      "API access",
      "Dedicated support",
      "Custom integrations",
    ],
  },
]

export default function BillingForm({ user }: { user: any }) {
  const [currentPlan] = useState("free") // This would come from your database
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const handleUpgrade = async (planId: string) => {
    setIsLoading(true)
    setMessage(null)

    try {
      // Here you would integrate with your payment processor (Stripe, etc.)
      await new Promise((resolve) => setTimeout(resolve, 2000))
      setMessage({ type: "success", text: "Upgrade initiated! Redirecting to payment..." })
    } catch (error) {
      setMessage({ type: "error", text: "Failed to initiate upgrade. Please try again." })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDowngrade = async () => {
    setIsLoading(true)
    setMessage(null)

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      setMessage({ type: "success", text: "Plan downgraded successfully!" })
    } catch (error) {
      setMessage({ type: "error", text: "Failed to downgrade plan. Please contact support." })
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

      {/* Current Plan */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-xl font-semibold text-white">{plans.find((p) => p.id === currentPlan)?.name}</h3>
                {currentPlan === "pro" && <Badge className="bg-amber-600">Popular</Badge>}
                {currentPlan === "enterprise" && <Badge className="bg-purple-600">Enterprise</Badge>}
              </div>
              <p className="text-gray-400">{plans.find((p) => p.id === currentPlan)?.description}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-2xl font-bold text-white">${plans.find((p) => p.id === currentPlan)?.price}</span>
                <span className="text-gray-400">/{plans.find((p) => p.id === currentPlan)?.interval}</span>
              </div>
            </div>
            <div className="text-right">
              <Badge variant="outline" className="text-green-400 border-green-600 mb-2">
                Active
              </Badge>
              <p className="text-gray-400 text-sm">
                {currentPlan === "free" ? "No billing" : "Next billing: Jan 15, 2024"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Available Plans */}
      <div>
        <h3 className="text-xl font-semibold text-white mb-4">Available Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className={`bg-gray-800 border-gray-700 relative ${
                plan.popular ? "ring-2 ring-amber-500" : ""
              } ${currentPlan === plan.id ? "opacity-60" : ""}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-amber-600 text-white">
                    <Star className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}

              <CardHeader className="text-center">
                <div className="flex items-center justify-center mb-2">
                  {plan.id === "free" && <Zap className="h-6 w-6 text-gray-400" />}
                  {plan.id === "pro" && <Star className="h-6 w-6 text-amber-500" />}
                  {plan.id === "enterprise" && <Crown className="h-6 w-6 text-purple-500" />}
                </div>
                <CardTitle className="text-white">{plan.name}</CardTitle>
                <CardDescription className="text-gray-400">{plan.description}</CardDescription>
                <div className="flex items-center justify-center gap-1 mt-4">
                  <span className="text-3xl font-bold text-white">${plan.price}</span>
                  <span className="text-gray-400">/{plan.interval}</span>
                </div>
              </CardHeader>

              <CardContent>
                <ul className="space-y-2 mb-6">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm text-gray-300">
                      <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                  {plan.limitations &&
                    plan.limitations.map((limitation, index) => (
                      <li key={index} className="flex items-center gap-2 text-sm text-gray-500">
                        <div className="h-4 w-4 rounded-full border border-gray-600 flex-shrink-0" />
                        {limitation}
                      </li>
                    ))}
                </ul>

                {currentPlan === plan.id ? (
                  <Button disabled className="w-full bg-gray-700 text-gray-400">
                    Current Plan
                  </Button>
                ) : currentPlan === "free" ? (
                  <Button
                    onClick={() => handleUpgrade(plan.id)}
                    disabled={isLoading}
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                  >
                    Upgrade to {plan.name}
                  </Button>
                ) : (
                  <Button
                    onClick={plan.id === "free" ? handleDowngrade : () => handleUpgrade(plan.id)}
                    disabled={isLoading}
                    variant={plan.id === "free" ? "outline" : "default"}
                    className={
                      plan.id === "free"
                        ? "w-full border-gray-600 text-gray-300 hover:bg-gray-700"
                        : "w-full bg-red-600 hover:bg-red-700 text-white"
                    }
                  >
                    {plan.id === "free" ? "Downgrade" : `Upgrade to ${plan.name}`}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Billing History */}
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Billing History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-gray-400 mb-4">No billing history available</p>
            <p className="text-gray-500 text-sm">
              {currentPlan === "free"
                ? "Upgrade to a paid plan to see billing history"
                : "Your billing history will appear here after your first payment"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Payment Method */}
      {currentPlan !== "free" && (
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Method
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-6 bg-blue-600 rounded flex items-center justify-center">
                  <span className="text-white text-xs font-bold">VISA</span>
                </div>
                <div>
                  <p className="text-white">•••• •••• •••• 4242</p>
                  <p className="text-gray-400 text-sm">Expires 12/25</p>
                </div>
              </div>
              <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-700">
                Update
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
