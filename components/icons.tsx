import {
  Loader2,
  ChromeIcon as GoogleIcon,
  Github,
  type LightbulbIcon as LucideProps,
  Apple,
  Disc3,
} from "lucide-react"

export const Icons = {
  spinner: (props: LucideProps) => <Loader2 {...props} />,
  google: (props: LucideProps) => <GoogleIcon {...props} />, // Use the renamed import
  gitHub: (props: LucideProps) => <Github {...props} />,
  apple: (props: LucideProps) => <Apple {...props} />, // Added Apple icon export
  spotify: (props: LucideProps) => <Disc3 {...props} />, // Added Spotify icon export
}
