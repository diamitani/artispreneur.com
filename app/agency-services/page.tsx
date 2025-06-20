"use client"

import CourseHeader from "@/components/course-header"
import {
  FileText,
  Send,
  Brain,
  Globe,
  Library,
  Users,
  Palette,
  TicketIcon as TicketIconLucide,
  TrendingUp,
  Briefcase,
  Megaphone,
  Handshake,
  DollarSign,
  ShieldCheck,
  Check,
  Star,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import AgencyContactForm from "@/components/agency-contact-form"
import { Button } from "@/components/ui/button"

// Helper icons (ensure these are imported or defined if not already)
const Mail = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className || "w-6 h-6"}>
    <path d="M1.5 8.67v8.58a3 3 0 003 3h15a3 3 0 003-3V8.67l-8.928 5.493a3 3 0 01-3.144 0L1.5 8.67z" />
    <path d="M22.5 6.908V6.75a3 3 0 00-3-3h-15a3 3 0 00-3 3v.158l9.714 5.978a1.5 1.5 0 001.572 0L22.5 6.908z" />
  </svg>
)

const Shirt = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className || "w-6 h-6"}>
    <path
      fillRule="evenodd"
      d="M5.226 1.092A.75.75 0 016 .75h12a.75.75 0 01.774.342l1.136 2.272a.75.75 0 01-.097.837l-2.523 3.153a.75.75 0 00.03.967l2.072 2.416a.75.75 0 01-.029.967l-2.524 3.154a.75.75 0 00.098.837l1.135 2.272a.75.75 0 01-.774.342H6a.75.75 0 01-.774-.342L4.09 17.472a.75.75 0 00-.097-.837l2.523-3.153a.75.75 0 01-.03-.967L4.414 9.097a.75.75 0 00.029-.967l2.524-3.154a.75.75 0 01-.098-.837L5.226 1.092zM8.06 4.75A.75.75 0 018.75 4h6.5a.75.75 0 01.69.475L16.445 6H7.555L8.06 4.75zM7.5 12a.75.75 0 01.75-.75h8a.75.75 0 010 1.5h-8a.75.75 0 01-.75-.75zm.195 3.92a.75.75 0 01.48-.47L12 14.057l3.826 1.392a.75.75 0 01.48.47l.504 1.008H7.19l.504-1.008z"
      clipRule="evenodd"
    />
  </svg>
)

const CalendarPlus = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className || "w-6 h-6"}>
    <path
      fillRule="evenodd"
      d="M12 2.25c-.83 0-1.5.67-1.5 1.5v.75h3v-.75c0-.83-.67-1.5-1.5-1.5zM6.75 3.75A.75.75 0 006 4.5v.75H3.75a2.25 2.25 0 00-2.25 2.25v11.25c0 1.24 1.01 2.25 2.25 2.25h16.5A2.25 2.25 0 0022.5 18.75V7.5A2.25 2.25 0 0020.25 5.25H18v-.75a.75.75 0 00-.75-.75h-3.75V3.75c0-.83-.67-1.5-1.5-1.5H6.75zM12 12.75a.75.75 0 00-.75.75v2.25H9a.75.75 0 000 1.5h2.25v2.25a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25V13.5a.75.75 0 00-.75-.75z"
      clipRule="evenodd"
    />
  </svg>
)

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/[^\w-]+/g, "") // Remove all non-word chars
    .replace(/--+/g, "-") // Replace multiple - with single -
    .replace(/^-+/, "") // Trim - from start of text
    .replace(/-+$/, "") // Trim - from end of text

const services = [
  {
    icon: <FileText className="h-10 w-10 text-red-500 mb-4" />,
    title: "Custom Electronic Press Kits (EPKs)",
    description:
      "Professionally designed EPKs tailored to showcase your unique brand and talent. We craft compelling narratives and visuals that capture attention.",
    benefits: ["Unique, branded EPK design.", "Effective skills & achievement showcase.", "Easy digital distribution."],
    pricing: [
      {
        tier: "Essential EPK",
        price: "$299",
        features: ["Digital EPK", "1 Design Concept", "2 Revisions", "Quick Turnaround"],
        popular: false,
      },
      {
        tier: "Pro EPK",
        price: "$499",
        features: [
          "Digital & Printable EPK",
          "2 Design Concepts",
          "4 Revisions",
          "Press Release Draft",
          "Social Media Snippets",
        ],
        popular: true,
      },
    ],
  },
  {
    icon: <Send className="h-10 w-10 text-red-500 mb-4" />,
    title: "Email Campaign Management",
    description:
      "Strategic email marketing to engage fans, promote releases, and drive sales. Full service from list building to performance tracking.",
    benefits: [
      "Nurture direct fan relationships.",
      "Automate promotional sequences.",
      "Optimize outreach with trackable results.",
    ],
    pricing: [
      {
        tier: "Starter",
        price: "$199/mo",
        features: ["1 Campaign/month", "Up to 1,000 Subscribers", "Basic Reporting"],
        popular: false,
      },
      {
        tier: "Growth",
        price: "$399/mo",
        features: ["3 Campaigns/month", "Up to 5,000 Subscribers", "A/B Testing", "Detailed Analytics"],
        popular: true,
      },
    ],
  },
  {
    icon: <Brain className="h-10 w-10 text-red-500 mb-4" />,
    title: "Custom AI Tools",
    description:
      "Bespoke AI tools for social media automation and hyper-personalized email outreach. Save time and scale your promotional efforts.",
    subServices: [
      {
        title: "Social Media Automation",
        details: "AI-driven content scheduling & engagement.",
        icon: <TrendingUp className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "AI Email Outreach",
        details: "Personalized email generation & campaigns.",
        icon: <Mail className="h-5 w-5 text-red-400 mr-2" />,
      },
    ],
    pricing: [
      {
        tier: "Consultation & Scoping",
        price: "$150",
        features: ["Initial needs assessment", "Feasibility study", "Basic tool proposal"],
        popular: false,
      },
      {
        tier: "Custom Tool Development",
        price: "Starts at $799",
        features: ["Bespoke AI tool build", "Integration support", "Basic training"],
        popular: true,
      },
    ],
  },
  {
    icon: <Globe className="h-10 w-10 text-red-500 mb-4" />,
    title: "Custom Artist Website Design",
    description:
      "Beautifully designed, functionally robust websites reflecting your artistic identity and providing a seamless fan experience.",
    subServices: [
      {
        title: "One-Page Layouts",
        details: "Sleek, modern single-page designs.",
        icon: <Palette className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "E-commerce Integration",
        details: "Sell merchandise directly.",
        icon: <DollarSign className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "Merch Design Assistance",
        details: "Conceptualize appealing merch.",
        icon: <Shirt className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "Ticketing Integration",
        details: "Seamless ticket sales.",
        icon: <TicketIconLucide className="h-5 w-5 text-red-400 mr-2" />,
      },
    ],
    pricing: [
      {
        tier: "Landing Page / One-Pager",
        price: "$599",
        features: ["Custom Design", "Mobile Responsive", "Contact Form", "SEO Basics"],
        popular: false,
      },
      {
        tier: "Standard Artist Site",
        price: "$999",
        features: ["Up to 5 Pages", "Blog Setup", "Gallery", "Social Integration"],
        popular: true,
      },
      {
        tier: "E-commerce Site",
        price: "$1499+",
        features: ["Standard Site Features", "Shop Setup (up to 10 products)", "Payment Gateway Integration"],
        popular: false,
      },
    ],
  },
  {
    icon: <Library className="h-10 w-10 text-red-500 mb-4" />,
    title: "Publishing Administration",
    description:
      "Expert administration for music publishing. We ensure correct registration and efficient royalty collection.",
    subServices: [
      {
        title: "PRO Registration",
        details: "Accurate registration with PROs.",
        icon: <ShieldCheck className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "Royalty Claims",
        details: "Diligent tracking & collection.",
        icon: <DollarSign className="h-5 w-5 text-red-400 mr-2" />,
      },
    ],
    pricing: [
      {
        tier: "Admin Services",
        price: "15% of Royalties",
        features: [
          "Global PRO registration",
          "Royalty collection & accounting",
          "Song catalog management",
          "$99 one-time setup fee applies",
        ],
        popular: true,
      },
    ],
  },
  {
    icon: <Users className="h-10 w-10 text-red-500 mb-4" />,
    title: "Talent Booking Services",
    description:
      "Connecting you with opportunities to perform and grow your audience. Tailored booking services for your goals and genre.",
    subServices: [
      {
        title: "Gig Outreach",
        details: "Proactive outreach to venues.",
        icon: <Megaphone className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "Support Slots",
        details: "Opportunities with established acts.",
        icon: <Briefcase className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "Event Production Support",
        details: "Guidance for your own shows.",
        icon: <CalendarPlus className="h-5 w-5 text-red-400 mr-2" />,
      },
      {
        title: "Brand Partnerships",
        details: "Securing brand alignments.",
        icon: <Handshake className="h-5 w-5 text-red-400 mr-2" />,
      },
    ],
    pricing: [
      {
        tier: "Booking Retainer",
        price: "Contact for Quote",
        features: ["Dedicated agent", "Monthly outreach targets", "Tour routing assistance"],
        popular: false,
      },
      {
        tier: "Commission Basis",
        price: "10-20% per booking",
        features: ["Performance-based", "Access to network", "Contract negotiation"],
        popular: true,
      },
    ],
  },
]

export default function AgencyServicesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-black text-gray-100">
      <CourseHeader />
      <main className="flex-1">
        <section className="py-16 sm:py-20 md:py-24 bg-gradient-to-br from-gray-900 via-black to-gray-900">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl text-center">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white">
              Our <span className="text-red-500">Agency Services</span>
            </h1>
            <p className="mt-6 mx-auto max-w-3xl text-lg sm:text-xl text-gray-300 leading-relaxed">
              Empowering artists with tailored strategies, professional services, and transparent pricing to elevate
              their careers. Discover how Artispreneur can help you achieve your goals.
            </p>
          </div>
        </section>

        <section className="py-16 sm:py-20 md:py-24 bg-black">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 sm:gap-12">
              {services.map((service) => (
                <div
                  key={service.title}
                  id={slugify(service.title)}
                  className="bg-gray-900 rounded-xl shadow-2xl border border-gray-700/60 hover:border-red-500/70 transition-all duration-300 flex flex-col overflow-hidden"
                >
                  <div className="p-6 sm:p-8">
                    <div className="flex items-start gap-4">
                      {service.icon}
                      <h2 className="text-2xl sm:text-3xl font-semibold text-white mb-1">{service.title}</h2>
                    </div>
                    <p className="text-gray-400 text-sm sm:text-base leading-relaxed mt-3 mb-5">
                      {service.description}
                    </p>

                    {service.subServices && (
                      <div className="mb-5">
                        <h4 className="font-medium text-red-400 text-md mb-2">Key Components:</h4>
                        <div className="space-y-2">
                          {service.subServices.map((sub) => (
                            <div key={sub.title} className="flex items-center text-sm">
                              {sub.icon}
                              <div>
                                <span className="text-gray-300">{sub.title}:</span>
                                <span className="text-gray-400 ml-1">{sub.details}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {service.benefits && (
                      <div className="mb-6">
                        <h4 className="font-medium text-red-400 text-md mb-2">Core Benefits:</h4>
                        <ul className="space-y-1.5 text-sm text-gray-400">
                          {service.benefits.map((benefit, idx) => (
                            <li key={idx} className="flex items-start">
                              <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" />
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Pricing Section */}
                  <div className="bg-gray-800/50 p-6 sm:p-8 mt-auto border-t border-gray-700/60">
                    <h3 className="text-xl font-semibold text-white mb-4 text-center sm:text-left">Pricing Options</h3>
                    {service.pricing.length === 1 && service.pricing[0].price.toLowerCase().includes("quote") ? (
                      <div className="text-center">
                        <p className="text-2xl font-bold text-red-500 mb-2">{service.pricing[0].price}</p>
                        <p className="text-gray-400 text-sm mb-3">{service.pricing[0].features.join(", ")}</p>
                        <Button
                          variant="outline"
                          className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white w-full sm:w-auto"
                          onClick={() =>
                            document.getElementById("contact-form-section")?.scrollIntoView({ behavior: "smooth" })
                          }
                        >
                          Request Quote
                        </Button>
                      </div>
                    ) : (
                      <div className={`grid grid-cols-1 ${service.pricing.length > 1 ? "md:grid-cols-2" : ""} gap-4`}>
                        {service.pricing.map((plan) => (
                          <div
                            key={plan.tier}
                            className={`relative p-5 rounded-lg border flex flex-col ${plan.popular ? "border-red-500 bg-red-900/20" : "border-gray-700 bg-gray-800"}`}
                          >
                            {plan.popular && (
                              <div className="absolute top-0 right-0 bg-red-500 text-white text-xs font-semibold px-3 py-1 rounded-bl-lg rounded-tr-md flex items-center gap-1">
                                <Star className="w-3 h-3" /> Popular
                              </div>
                            )}
                            <h4 className="text-lg font-semibold text-white mb-1">{plan.tier}</h4>
                            <p className="text-2xl sm:text-3xl font-bold text-red-500 mb-3">{plan.price}</p>
                            <ul className="space-y-1.5 text-xs text-gray-400 flex-grow mb-4">
                              {plan.features.map((feature, idx) => (
                                <li key={idx} className="flex items-start">
                                  <Check className="h-3.5 w-3.5 text-green-500 mr-2 mt-0.5 shrink-0" />
                                  <span>{feature}</span>
                                </li>
                              ))}
                            </ul>
                            <Button
                              variant={plan.popular ? "default" : "outline"}
                              className={`w-full mt-auto ${plan.popular ? "bg-red-600 hover:bg-red-700 text-white" : "border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"}`}
                              onClick={() =>
                                document.getElementById("contact-form-section")?.scrollIntoView({ behavior: "smooth" })
                              }
                            >
                              Select Plan
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contact-form-section" className="py-16 sm:py-20 md:py-24 bg-gray-900/70">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">Ready to Elevate Your Career?</h2>
            <p className="mt-6 mb-10 text-lg sm:text-xl text-gray-300 leading-relaxed">
              Let's discuss how our agency services can be tailored to your unique needs. Fill out the form below to get
              started.
            </p>
            <AgencyContactForm />
          </div>
        </section>
      </main>

      <footer className="w-full border-t border-gray-800 py-8 sm:py-10 bg-black">
        <div className="container mx-auto flex flex-col md:flex-row items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 max-w-7xl">
          <div className="flex items-center gap-3">
            <Image
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/artispreneur%20logo-kmQC9gWJCCLbCwclwRQC3SqDtOLZes.png"
              alt="Artispreneur Logo"
              width={36}
              height={36}
              className="h-8 w-8 sm:h-9 sm:w-9"
            />
            <p className="text-sm text-gray-400">© {new Date().getFullYear()} Artispreneur. Art Means Business.</p>
          </div>
          <div className="flex gap-5 sm:gap-6">
            <Link href="/terms" className="text-sm text-gray-400 hover:text-red-500 transition-colors">
              Terms of Service
            </Link>
            <Link href="/privacy" className="text-sm text-gray-400 hover:text-red-500 transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
