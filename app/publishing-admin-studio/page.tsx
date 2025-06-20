import type { NextPage } from "next"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CheckCircle, ExternalLinkIcon, AlertTriangle, Info } from "lucide-react"
import CourseHeader from "@/components/course-header" // Import the standardized header

const PublishingAdminStudioPage: NextPage = () => {
  const proSteps = [
    {
      title: "Understand Performing Rights Organizations (PROs)",
      description:
        "PROs like ASCAP, BMI, SESAC, and SoundExchange collect and distribute royalties for public performances of your music (radio, TV, streaming, live venues).",
    },
    {
      title: "Choose the Right PRO for You",
      description:
        "Consider factors like your music genre, where it's played, membership fees (BMI is often free for songwriters, ASCAP has a fee), and the PRO's reputation. You can typically only affiliate with one PRO as a songwriter for traditional performance royalties (ASCAP, BMI, or SESAC). SoundExchange is separate and handles digital performance royalties.",
    },
    {
      title: "Create an Account",
      description:
        "Visit the chosen PRO's website and register as a songwriter and/or publisher. You'll need to provide personal and banking information.",
    },
    {
      title: "Submit Your Works (Song Registrations)",
      description:
        "Register all your original songs with your PRO. This includes titles, co-writer information (including their PRO affiliation and IPI numbers), and publisher details. Accurate registration is crucial for royalty collection.",
    },
    {
      title: "Monitor Your Royalties",
      description:
        "Use your PRO's online portal to track performances and royalty statements. Payments are typically made quarterly.",
    },
  ]

  const einSteps = [
    {
      title: "Determine if You Need an EIN",
      description:
        "An Employer IdentificationNumber (EIN) is like a Social Security Number for your business. You'll likely need one if you plan to operate as a business entity (even a sole proprietorship wanting a business bank account), hire employees, or open a business bank account.",
    },
    {
      title: "Visit the Official IRS Website",
      description: "The application is free and can be completed online directly with the IRS.",
      link: "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online",
    },
    {
      title: "Select Your Business Structure",
      description:
        "Choose the structure that fits your situation (e.g., sole proprietor, LLC, partnership, corporation).",
    },
    {
      title: "Provide Business Information",
      description:
        "You'll need to provide details like your business name, address, and the responsible party's information.",
    },
    {
      title: "Submit the Application",
      description:
        "If applying online, you typically receive your EIN immediately upon successful completion. Keep this number safe.",
    },
  ]

  const pros = [
    { name: "ASCAP", website: "https://www.ascap.com/join", note: "Membership-driven, strong songwriter support." },
    {
      name: "BMI",
      website: "https://www.bmi.com/join",
      note: "Often free for songwriters, popular with independent artists.",
    },
    {
      name: "SESAC",
      website: "https://www.sesac.com/#!/join",
      note: "Invite-only for songwriters, known for personalized service.",
    },
    {
      name: "SoundExchange",
      website: "https://www.soundexchange.com/register/",
      note: "Collects digital performance royalties (e.g., SiriusXM, Pandora). Separate from ASCAP/BMI/SESAC.",
    },
  ]

  return (
    <div className="flex flex-col min-h-screen">
      {" "}
      {/* Added flex flex-col */}
      <CourseHeader /> {/* Use the standardized header here */}
      <main className="flex-1 bg-gradient-to-b from-black via-slate-900 to-slate-800 text-gray-100 py-12 px-4 sm:px-6 lg:px-8">
        {" "}
        {/* Moved background to main, added flex-1 */}
        <div className="container mx-auto max-w-5xl">
          <header className="text-center mb-12">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-red-500 via-pink-500 to-purple-500">
              Publishing Administration Studio
            </h1>
            <p className="mt-4 text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto">
              Your central hub for establishing your music publishing operations and managing your rights effectively.
            </p>
          </header>

          <section id="pro-setup" className="mb-16">
            <Card className="bg-slate-900/70 border-slate-700 shadow-xl">
              <CardHeader>
                <CardTitle className="text-3xl font-semibold text-red-400">Set Up Your Publishing with a PRO</CardTitle>
                <CardDescription className="text-gray-400">
                  Performing Rights Organizations (PROs) are essential for collecting royalties when your music is
                  performed publicly.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Alert className="mb-6 bg-slate-800 border-slate-600 text-gray-300">
                  <Info className="h-5 w-5 text-blue-400" />
                  <AlertTitle className="font-semibold text-blue-300">What is a PRO?</AlertTitle>
                  <AlertDescription>
                    A PRO licenses your music, collects royalties from businesses that play music (radio, TV, venues,
                    streaming services), and distributes these royalties to you as a songwriter and publisher.
                  </AlertDescription>
                </Alert>
                <h3 className="text-xl font-semibold text-gray-200 mb-4">Checklist for PRO Registration:</h3>
                <ul className="space-y-4 mb-8">
                  {proSteps.map((step, index) => (
                    <li key={index} className="flex items-start p-3 bg-slate-800/50 rounded-lg border border-slate-700">
                      <CheckCircle className="h-6 w-6 text-green-400 mr-3 mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-medium text-gray-100">{step.title}</h4>
                        <p className="text-gray-400 text-sm">{step.description}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <h3 className="text-xl font-semibold text-gray-200 mb-4">Major U.S. PROs:</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {pros.map((pro) => (
                    <Card
                      key={pro.name}
                      className="bg-slate-800 border-slate-700 hover:border-red-500 transition-colors"
                    >
                      <CardHeader>
                        <CardTitle className="text-lg text-red-400">{pro.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-gray-400 mb-3">{pro.note}</p>
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
                        >
                          <a href={pro.website} target="_blank" rel="noopener noreferrer">
                            Visit {pro.name} <ExternalLinkIcon className="ml-2 h-4 w-4" />
                          </a>
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>

          <section id="ein-setup" className="mb-16">
            <Card className="bg-slate-900/70 border-slate-700 shadow-xl">
              <CardHeader>
                <CardTitle className="text-3xl font-semibold text-red-400">
                  Obtain Your Employer Identification Number (EIN)
                </CardTitle>
                <CardDescription className="text-gray-400">
                  An EIN is crucial for operating your music career as a legitimate business.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Alert className="mb-6 bg-slate-800 border-slate-600 text-gray-300">
                  <Info className="h-5 w-5 text-blue-400" />
                  <AlertTitle className="font-semibold text-blue-300">What is an EIN?</AlertTitle>
                  <AlertDescription>
                    An EIN, or Federal Tax Identification Number, is used by the IRS to identify your business for tax
                    purposes. It's essential for opening business bank accounts, hiring employees, and filing business
                    taxes.
                  </AlertDescription>
                </Alert>
                <h3 className="text-xl font-semibold text-gray-200 mb-4">Checklist for EIN Application:</h3>
                <ul className="space-y-4 mb-8">
                  {einSteps.map((step, index) => (
                    <li key={index} className="flex items-start p-3 bg-slate-800/50 rounded-lg border border-slate-700">
                      <CheckCircle className="h-6 w-6 text-green-400 mr-3 mt-1 flex-shrink-0" />
                      <div>
                        <h4 className="font-medium text-gray-100">{step.title}</h4>
                        <p className="text-gray-400 text-sm">{step.description}</p>
                        {step.link && (
                          <Button
                            variant="link"
                            size="sm"
                            asChild
                            className="p-0 h-auto text-red-400 hover:text-red-300"
                          >
                            <a
                              href={step.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm mt-1 inline-flex items-center"
                            >
                              Apply via IRS.gov <ExternalLinkIcon className="ml-1 h-3 w-3" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                <Alert variant="default" className="bg-yellow-900/30 border-yellow-700 text-yellow-300">
                  <AlertTriangle className="h-5 w-5 text-yellow-400" />
                  <AlertTitle className="font-semibold text-yellow-200">Important Note!</AlertTitle>
                  <AlertDescription>
                    Applying for an EIN directly through the IRS website is{" "}
                    <strong className="text-yellow-100">FREE</strong>. Be cautious of third-party services that charge a
                    fee for this process.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </section>

          <section id="next-steps" className="text-center">
            <h2 className="text-2xl font-semibold text-gray-200 mb-4">Expand Your Business Foundation</h2>
            <p className="text-gray-400 mb-6 max-w-2xl mx-auto">
              Once your PRO and EIN are set up, consider these next steps to fully protect and manage your music career:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-slate-800 border-slate-700 hover:border-red-500 transition-colors">
                <CardHeader>
                  <CardTitle className="text-xl text-red-400">Copyright Your Music</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-400 mb-4">
                    Officially register your songs with the U.S. Copyright Office to protect your ownership of both
                    compositions and sound recordings.
                  </p>
                  <Button
                    variant="outline"
                    asChild
                    className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
                  >
                    <Link href="/academy">Learn in Academy (Coming Soon)</Link>
                  </Button>
                </CardContent>
              </Card>
              <Card className="bg-slate-800 border-slate-700 hover:border-red-500 transition-colors">
                <CardHeader>
                  <CardTitle className="text-xl text-red-400">Trademark Your Brand</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-400 mb-4">
                    Protect your artist name, logo, and slogans by registering them as trademarks.
                  </p>
                  <Button
                    variant="outline"
                    asChild
                    className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
                  >
                    <Link href="/academy">Learn in Academy (Coming Soon)</Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      </main>
      {/* Footer can be added here if needed, or handled by app/layout.tsx */}
    </div>
  )
}

export default PublishingAdminStudioPage
