import { createBrowserClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/ssr" // Ensure SupabaseClient type is imported if used for clientInstance

// Singleton pattern for the client
let clientInstance: SupabaseClient | undefined

export function createClient(): SupabaseClient {
  if (clientInstance) {
    return clientInstance
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    // This error is intentionally thrown by @supabase/ssr if env vars are missing.
    // It indicates a configuration issue that must be resolved in the environment.
    throw new Error(
      "Supabase URL or Anon Key is missing. Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in your environment variables.",
    )
  }

  clientInstance = createBrowserClient(supabaseUrl, supabaseAnonKey)
  return clientInstance
}

export const isSupabaseConfigured = (): boolean => {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}
