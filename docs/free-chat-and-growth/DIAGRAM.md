# Free-chat routing diagram (this branch)

```
                         Artist sends Ask Artie message
                                   |
                          signed in? --no--> 401
                                   | yes
                          rate limit ok? --no--> 429 (retry-after)
                                   | yes
                +---------------------------------------------+
                | Has own key saved (BYOK flag on)?           |
                +---------------------------------------------+
              yes |                             no            |
                  |                             |             |
   BYOK path: artist's provider   +---------------------------+
   (google/openai/xai/            | Free plan? (messageLimit) |
   openrouter/groq/ollama)        +---------------------------+
   cost-free tools,               |                    no (paid tier)
   no Artispreneur spend,        pool configured?        paid gateway
   their quota, no tracing        |                    (full tools,
                            yes   |   no                 token budget)
                                  |   |
                     +------------+   +------------------+
                     |                                |
              FREE POOL path                    GATEWAY free path
              20 msgs/day counter               20 msgs/day counter
              Groq free -> Gemini free          paid gateway + 20k reserve
              (one attempt each,                + 400k/day token backstop
               stream-peek failover)
                     |
              provider refuses? --all refuse--> 429 "free pool is busy"
                     |                            (message NOT counted,
                     |                             BYOK CTA, no paid fallback)
                     v
              cost-free tools (docs, EPK, split sheets,
              contacts, roadmap, directory), 4 steps max,
              1200 output tokens, no Langfuse tracing
                     |
              failure at any point -> message refunded
```

## Interactive help (proposed interpretation of the owner request)

```
visitor session (client-side only)
  page view -> sessionStorage counter++
  dwell 35s on /intake, /pricing, /app/home, /app
     OR 4th page view without acting ("lost browsing")
       -> Artie tip card (labeled "Artie tip", dismissible,
          max 2 per session, data-artie-tip attr for analytics)
```
