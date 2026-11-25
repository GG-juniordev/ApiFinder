/**
 * Rich detail data for API pages (/api/[slug]), keyed by slug. Merged into
 * supabase/seed.sql by scripts/generate-seed-sql.mjs. APIs without an entry
 * still get a full page (website, docs, languages) without these sections.
 *
 * - `sdks`: install commands. `community: true` marks well-known unofficial
 *   libraries (shown with a "Community" label).
 */
export type SeedSdk = { language: string; install: string; community?: boolean }
export type SeedDetails = {
  baseUrl: string
  githubUrl?: string
  statusUrl?: string
  curl: string
  sdks: SeedSdk[]
}

const sdk = (language: string, install: string, community = false): SeedSdk =>
  community ? { language, install, community } : { language, install }

export const seedDetails: Record<string, SeedDetails> = {
  /* ------------------------------- AI & ML -------------------------------- */
  openai: {
    baseUrl: "https://api.openai.com",
    githubUrl: "https://github.com/openai",
    statusUrl: "https://status.openai.com",
    curl: `curl https://api.openai.com/v1/responses \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-5", "input": "Hello!"}'`,
    sdks: [
      sdk("Python", "pip install openai"),
      sdk("TypeScript", "npm install openai"),
      sdk("Go", "go get github.com/openai/openai-go"),
      sdk("Java", 'implementation("com.openai:openai-java")'),
      sdk("C#", "dotnet add package OpenAI"),
    ],
  },
  anthropic: {
    baseUrl: "https://api.anthropic.com",
    githubUrl: "https://github.com/anthropics",
    statusUrl: "https://status.anthropic.com",
    curl: `curl https://api.anthropic.com/v1/messages \\
  -H "x-api-key: $ANTHROPIC_API_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -H "content-type: application/json" \\
  -d '{"model": "claude-sonnet-5-5", "max_tokens": 1024,
       "messages": [{"role": "user", "content": "Hello!"}]}'`,
    sdks: [
      sdk("Python", "pip install anthropic"),
      sdk("TypeScript", "npm install @anthropic-ai/sdk"),
      sdk("Go", "go get github.com/anthropics/anthropic-sdk-go"),
      sdk("Java", 'implementation("com.anthropic:anthropic-java")'),
      sdk("Ruby", "gem install anthropic"),
      sdk("C#", "dotnet add package Anthropic"),
      sdk("PHP", "composer require anthropic-ai/sdk"),
    ],
  },
  "google-gemini": {
    baseUrl: "https://generativelanguage.googleapis.com",
    githubUrl: "https://github.com/google-gemini",
    statusUrl: "https://aistudio.google.com/status",
    curl: `curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent" \\
  -H "x-goog-api-key: $GEMINI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"contents": [{"parts": [{"text": "Hello!"}]}]}'`,
    sdks: [
      sdk("Python", "pip install google-genai"),
      sdk("TypeScript", "npm install @google/genai"),
      sdk("Go", "go get google.golang.org/genai"),
      sdk("Java", 'implementation("com.google.genai:google-genai")'),
      sdk("C#", "dotnet add package Google.GenAI"),
    ],
  },
  "hugging-face": {
    baseUrl: "https://router.huggingface.co",
    githubUrl: "https://github.com/huggingface",
    statusUrl: "https://status.huggingface.co",
    curl: `curl https://router.huggingface.co/v1/chat/completions \\
  -H "Authorization: Bearer $HF_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "meta-llama/Llama-3.1-8B-Instruct",
       "messages": [{"role": "user", "content": "Hello!"}]}'`,
    sdks: [
      sdk("Python", "pip install huggingface_hub"),
      sdk("TypeScript", "npm install @huggingface/inference"),
      sdk("Rust", "cargo add hf-hub"),
    ],
  },
  "mistral-ai": {
    baseUrl: "https://api.mistral.ai",
    githubUrl: "https://github.com/mistralai",
    statusUrl: "https://status.mistral.ai",
    curl: `curl https://api.mistral.ai/v1/chat/completions \\
  -H "Authorization: Bearer $MISTRAL_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "mistral-large-latest",
       "messages": [{"role": "user", "content": "Hello!"}]}'`,
    sdks: [
      sdk("Python", "pip install mistralai"),
      sdk("TypeScript", "npm install @mistralai/mistralai"),
    ],
  },
  elevenlabs: {
    baseUrl: "https://api.elevenlabs.io",
    githubUrl: "https://github.com/elevenlabs",
    statusUrl: "https://status.elevenlabs.io",
    curl: `curl https://api.elevenlabs.io/v1/text-to-speech/{voice_id} \\
  -H "xi-api-key: $ELEVENLABS_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"text": "Hello!", "model_id": "eleven_multilingual_v2"}' \\
  --output hello.mp3`,
    sdks: [
      sdk("Python", "pip install elevenlabs"),
      sdk("TypeScript", "npm install @elevenlabs/elevenlabs-js"),
      sdk(
        "Swift",
        '.package(url: "https://github.com/elevenlabs/elevenlabs-swift-sdk")'
      ),
    ],
  },
  replicate: {
    baseUrl: "https://api.replicate.com",
    githubUrl: "https://github.com/replicate",
    statusUrl: "https://replicatestatus.com",
    curl: `curl https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions \\
  -H "Authorization: Bearer $REPLICATE_API_TOKEN" \\
  -H "Content-Type: application/json" \\
  -H "Prefer: wait" \\
  -d '{"input": {"prompt": "a lighthouse at dusk"}}'`,
    sdks: [
      sdk("Python", "pip install replicate"),
      sdk("TypeScript", "npm install replicate"),
      sdk("Go", "go get github.com/replicate/replicate-go"),
      sdk(
        "Swift",
        '.package(url: "https://github.com/replicate/replicate-swift")'
      ),
    ],
  },
  pinecone: {
    baseUrl: "https://api.pinecone.io",
    githubUrl: "https://github.com/pinecone-io",
    statusUrl: "https://status.pinecone.io",
    curl: `curl https://api.pinecone.io/indexes \\
  -H "Api-Key: $PINECONE_API_KEY" \\
  -H "X-Pinecone-API-Version: 2025-04"`,
    sdks: [
      sdk("Python", "pip install pinecone"),
      sdk("TypeScript", "npm install @pinecone-database/pinecone"),
      sdk("Java", 'implementation("io.pinecone:pinecone-client")'),
      sdk("Go", "go get github.com/pinecone-io/go-pinecone"),
      sdk("C#", "dotnet add package Pinecone.Client"),
      sdk("Rust", "cargo add pinecone-sdk"),
    ],
  },

  /* ------------------------------- Payments ------------------------------- */
  stripe: {
    baseUrl: "https://api.stripe.com",
    githubUrl: "https://github.com/stripe",
    statusUrl: "https://status.stripe.com",
    curl: `curl https://api.stripe.com/v1/payment_intents \\
  -u "$STRIPE_SECRET_KEY:" \\
  -d amount=2000 \\
  -d currency=usd`,
    sdks: [
      sdk("Python", "pip install stripe"),
      sdk("TypeScript", "npm install stripe"),
      sdk("Go", "go get github.com/stripe/stripe-go/v82"),
      sdk("Java", 'implementation("com.stripe:stripe-java")'),
      sdk("Ruby", "gem install stripe"),
      sdk("PHP", "composer require stripe/stripe-php"),
      sdk("C#", "dotnet add package Stripe.net"),
    ],
  },
  paypal: {
    baseUrl: "https://api-m.paypal.com",
    githubUrl: "https://github.com/paypal",
    statusUrl: "https://www.paypal-status.com",
    curl: `curl https://api-m.sandbox.paypal.com/v1/oauth2/token \\
  -u "$PAYPAL_CLIENT_ID:$PAYPAL_CLIENT_SECRET" \\
  -d "grant_type=client_credentials"`,
    sdks: [
      sdk("TypeScript", "npm install @paypal/paypal-server-sdk"),
      sdk("Python", "pip install paypal-server-sdk"),
      sdk("Java", 'implementation("com.paypal.sdk:paypal-server-sdk")'),
      sdk("PHP", "composer require paypal/paypal-server-sdk"),
      sdk("Ruby", "gem install paypal-server-sdk"),
      sdk("C#", "dotnet add package PayPalServerSDK"),
    ],
  },
  adyen: {
    baseUrl: "https://checkout-test.adyen.com",
    githubUrl: "https://github.com/Adyen",
    statusUrl: "https://status.adyen.com",
    curl: `curl https://checkout-test.adyen.com/v71/paymentMethods \\
  -H "X-API-Key: $ADYEN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"merchantAccount": "YOUR_MERCHANT_ACCOUNT"}'`,
    sdks: [
      sdk("Python", "pip install Adyen"),
      sdk("TypeScript", "npm install @adyen/api-library"),
      sdk("Java", 'implementation("com.adyen:adyen-java-api-library")'),
      sdk("Ruby", "gem install adyen-ruby-api-library"),
      sdk("PHP", "composer require adyen/php-api-library"),
      sdk("C#", "dotnet add package Adyen"),
    ],
  },
  paddle: {
    baseUrl: "https://api.paddle.com",
    githubUrl: "https://github.com/PaddleHQ",
    statusUrl: "https://paddlestatus.com",
    curl: `curl https://api.paddle.com/products \\
  -H "Authorization: Bearer $PADDLE_API_KEY"`,
    sdks: [
      sdk("TypeScript", "npm install @paddle/paddle-node-sdk"),
      sdk("Python", "pip install paddle-python-sdk"),
      sdk("Go", "go get github.com/PaddleHQ/paddle-go-sdk"),
      sdk("PHP", "composer require paddlehq/paddle-php-sdk"),
    ],
  },

  /* -------------------------------- Finance ------------------------------- */
  plaid: {
    baseUrl: "https://production.plaid.com",
    githubUrl: "https://github.com/plaid",
    statusUrl: "https://status.plaid.com",
    curl: `curl https://sandbox.plaid.com/link/token/create \\
  -H "Content-Type: application/json" \\
  -d '{"client_id": "'"$PLAID_CLIENT_ID"'", "secret": "'"$PLAID_SECRET"'",
       "client_name": "My App", "language": "en", "country_codes": ["US"],
       "user": {"client_user_id": "user-123"}, "products": ["transactions"]}'`,
    sdks: [
      sdk("Python", "pip install plaid-python"),
      sdk("TypeScript", "npm install plaid"),
      sdk("Java", 'implementation("com.plaid:plaid-java")'),
      sdk("Ruby", "gem install plaid"),
    ],
  },
  coinbase: {
    baseUrl: "https://api.coinbase.com",
    githubUrl: "https://github.com/coinbase",
    statusUrl: "https://status.coinbase.com",
    curl: `curl https://api.coinbase.com/api/v3/brokerage/market/products/BTC-USD`,
    sdks: [
      sdk("Python", "pip install coinbase-advanced-py"),
      sdk("TypeScript", "npm install @coinbase/cdp-sdk"),
    ],
  },
  coingecko: {
    baseUrl: "https://api.coingecko.com/api/v3",
    githubUrl: "https://github.com/coingecko",
    statusUrl: "https://status.coingecko.com",
    curl: `curl "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd" \\
  -H "x-cg-demo-api-key: $COINGECKO_API_KEY"`,
    sdks: [
      sdk("Python", "pip install coingecko-sdk"),
      sdk("TypeScript", "npm install @coingecko/coingecko-typescript"),
    ],
  },
  "alpha-vantage": {
    baseUrl: "https://www.alphavantage.co",
    curl: `curl "https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=IBM&apikey=$ALPHA_VANTAGE_API_KEY"`,
    sdks: [sdk("Python", "pip install alpha_vantage", true)],
  },
  binance: {
    baseUrl: "https://api.binance.com",
    githubUrl: "https://github.com/binance",
    curl: `curl "https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT"`,
    sdks: [
      sdk("Python", "pip install binance-sdk-spot"),
      sdk("TypeScript", "npm install @binance/spot"),
    ],
  },

  /* ------------------------------ Maps & Geo ------------------------------ */
  "google-maps": {
    baseUrl: "https://maps.googleapis.com",
    githubUrl: "https://github.com/googlemaps",
    statusUrl:
      "https://status.cloud.google.com/maps-platform/products/i3CZYPyLB1zevsm2AV6M/history",
    curl: `curl "https://maps.googleapis.com/maps/api/geocode/json?address=Lisbon&key=$GOOGLE_MAPS_API_KEY"`,
    sdks: [
      sdk("Python", "pip install googlemaps"),
      sdk("TypeScript", "npm install @googlemaps/google-maps-services-js"),
      sdk("Java", 'implementation("com.google.maps:google-maps-services")'),
      sdk("Go", "go get googlemaps.github.io/maps"),
    ],
  },
  mapbox: {
    baseUrl: "https://api.mapbox.com",
    githubUrl: "https://github.com/mapbox",
    statusUrl: "https://status.mapbox.com",
    curl: `curl "https://api.mapbox.com/search/geocode/v6/forward?q=Lisbon&access_token=$MAPBOX_ACCESS_TOKEN"`,
    sdks: [
      sdk("TypeScript", "npm install @mapbox/mapbox-sdk"),
      sdk(
        "Swift",
        '.package(url: "https://github.com/mapbox/mapbox-maps-ios")'
      ),
      sdk("Kotlin", 'implementation("com.mapbox.maps:android")'),
    ],
  },
  "openstreetmap-nominatim": {
    baseUrl: "https://nominatim.openstreetmap.org",
    githubUrl: "https://github.com/osm-search/Nominatim",
    curl: `curl "https://nominatim.openstreetmap.org/search?q=Lisbon&format=json" \\
  -H "User-Agent: MyApp/1.0 (contact@example.com)"`,
    sdks: [sdk("Python", "pip install geopy", true)],
  },

  /* --------------------------- Cloud & DevTools --------------------------- */
  github: {
    baseUrl: "https://api.github.com",
    githubUrl: "https://github.com/octokit",
    statusUrl: "https://www.githubstatus.com",
    curl: `curl https://api.github.com/user \\
  -H "Authorization: Bearer $GITHUB_TOKEN" \\
  -H "X-GitHub-Api-Version: 2022-11-28"`,
    sdks: [
      sdk("TypeScript", "npm install octokit"),
      sdk("Ruby", "gem install octokit"),
      sdk("C#", "dotnet add package Octokit"),
      sdk("Python", "pip install PyGithub", true),
      sdk("Go", "go get github.com/google/go-github/v74", true),
      sdk("Rust", "cargo add octocrab", true),
    ],
  },
  gitlab: {
    baseUrl: "https://gitlab.com/api/v4",
    githubUrl: "https://gitlab.com/gitlab-org",
    statusUrl: "https://status.gitlab.com",
    curl: `curl https://gitlab.com/api/v4/projects?membership=true \\
  -H "PRIVATE-TOKEN: $GITLAB_TOKEN"`,
    sdks: [
      sdk("Go", "go get gitlab.com/gitlab-org/api/client-go"),
      sdk("Python", "pip install python-gitlab", true),
      sdk("TypeScript", "npm install @gitbeaker/rest", true),
      sdk("Ruby", "gem install gitlab", true),
    ],
  },
  cloudflare: {
    baseUrl: "https://api.cloudflare.com/client/v4",
    githubUrl: "https://github.com/cloudflare",
    statusUrl: "https://www.cloudflarestatus.com",
    curl: `curl https://api.cloudflare.com/client/v4/user/tokens/verify \\
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"`,
    sdks: [
      sdk("TypeScript", "npm install cloudflare"),
      sdk("Python", "pip install cloudflare"),
      sdk("Go", "go get github.com/cloudflare/cloudflare-go/v4"),
      sdk("Rust", "cargo add worker"),
    ],
  },
  vercel: {
    baseUrl: "https://api.vercel.com",
    githubUrl: "https://github.com/vercel",
    statusUrl: "https://www.vercel-status.com",
    curl: `curl https://api.vercel.com/v9/projects \\
  -H "Authorization: Bearer $VERCEL_TOKEN"`,
    sdks: [sdk("TypeScript", "npm install @vercel/sdk")],
  },
  supabase: {
    baseUrl: "https://<project-ref>.supabase.co",
    githubUrl: "https://github.com/supabase",
    statusUrl: "https://status.supabase.com",
    curl: `curl "https://<project-ref>.supabase.co/rest/v1/todos?select=*" \\
  -H "apikey: $SUPABASE_PUBLISHABLE_KEY"`,
    sdks: [
      sdk("TypeScript", "npm install @supabase/supabase-js"),
      sdk("Python", "pip install supabase"),
      sdk(
        "Swift",
        '.package(url: "https://github.com/supabase/supabase-swift")'
      ),
      sdk(
        "Kotlin",
        'implementation("io.github.jan-tennert.supabase:postgrest-kt")',
        true
      ),
      sdk("C#", "dotnet add package Supabase", true),
    ],
  },
  firebase: {
    baseUrl: "https://firestore.googleapis.com/v1",
    githubUrl: "https://github.com/firebase",
    statusUrl: "https://status.firebase.google.com",
    curl: `curl "https://firestore.googleapis.com/v1/projects/$PROJECT_ID/databases/(default)/documents/cities/LA" \\
  -H "Authorization: Bearer $(gcloud auth print-access-token)"`,
    sdks: [
      sdk("TypeScript", "npm install firebase"),
      sdk("Python", "pip install firebase-admin"),
      sdk("Java", 'implementation("com.google.firebase:firebase-admin")'),
      sdk("Go", "go get firebase.google.com/go/v4"),
      sdk("C++", "Firebase C++ SDK (firebase.google.com/download/cpp)"),
      sdk(
        "Swift",
        '.package(url: "https://github.com/firebase/firebase-ios-sdk")'
      ),
      sdk("Kotlin", 'implementation("com.google.firebase:firebase-firestore")'),
    ],
  },
  sentry: {
    baseUrl: "https://sentry.io/api/0",
    githubUrl: "https://github.com/getsentry",
    statusUrl: "https://status.sentry.io",
    curl: `curl "https://sentry.io/api/0/organizations/{org}/issues/?query=is:unresolved" \\
  -H "Authorization: Bearer $SENTRY_AUTH_TOKEN"`,
    sdks: [
      sdk("Python", "pip install sentry-sdk"),
      sdk("TypeScript", "npm install @sentry/node"),
      sdk("Go", "go get github.com/getsentry/sentry-go"),
      sdk("Java", 'implementation("io.sentry:sentry")'),
      sdk("Rust", "cargo add sentry"),
      sdk("C++", "vcpkg install sentry-native"),
      sdk("C#", "dotnet add package Sentry"),
    ],
  },

  /* ----------------------------- Communication ---------------------------- */
  twilio: {
    baseUrl: "https://api.twilio.com/2010-04-01",
    githubUrl: "https://github.com/twilio",
    statusUrl: "https://status.twilio.com",
    curl: `curl "https://api.twilio.com/2010-04-01/Accounts/$TWILIO_ACCOUNT_SID/Messages.json" \\
  -u "$TWILIO_ACCOUNT_SID:$TWILIO_AUTH_TOKEN" \\
  --data-urlencode "To=+15558675310" \\
  --data-urlencode "From=+15017122661" \\
  --data-urlencode "Body=Hello from Twilio"`,
    sdks: [
      sdk("Python", "pip install twilio"),
      sdk("TypeScript", "npm install twilio"),
      sdk("Java", 'implementation("com.twilio.sdk:twilio")'),
      sdk("Go", "go get github.com/twilio/twilio-go"),
      sdk("C#", "dotnet add package Twilio"),
      sdk("PHP", "composer require twilio/sdk"),
      sdk("Ruby", "gem install twilio-ruby"),
    ],
  },
  slack: {
    baseUrl: "https://slack.com/api",
    githubUrl: "https://github.com/slackapi",
    statusUrl: "https://slack-status.com",
    curl: `curl https://slack.com/api/chat.postMessage \\
  -H "Authorization: Bearer $SLACK_BOT_TOKEN" \\
  -H "Content-Type: application/json; charset=utf-8" \\
  -d '{"channel": "C0123456789", "text": "Hello from my app!"}'`,
    sdks: [
      sdk("Python", "pip install slack_bolt"),
      sdk("TypeScript", "npm install @slack/bolt"),
      sdk("Java", 'implementation("com.slack.api:bolt")'),
    ],
  },
  discord: {
    baseUrl: "https://discord.com/api/v10",
    githubUrl: "https://github.com/discord",
    statusUrl: "https://discordstatus.com",
    curl: `curl https://discord.com/api/v10/channels/{channel_id}/messages \\
  -H "Authorization: Bot $DISCORD_BOT_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"content": "Hello from my bot!"}'`,
    sdks: [
      sdk("TypeScript", "npm install discord.js", true),
      sdk("Python", "pip install discord.py", true),
      sdk("Rust", "cargo add serenity", true),
      sdk("Go", "go get github.com/bwmarrin/discordgo", true),
      sdk("Java", 'implementation("net.dv8tion:JDA")', true),
      sdk("C++", "vcpkg install dpp", true),
    ],
  },
  resend: {
    baseUrl: "https://api.resend.com",
    githubUrl: "https://github.com/resend",
    statusUrl: "https://resend-status.com",
    curl: `curl https://api.resend.com/emails \\
  -H "Authorization: Bearer $RESEND_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"from": "you@example.com", "to": "user@example.com",
       "subject": "Hello", "html": "<p>Hello!</p>"}'`,
    sdks: [
      sdk("TypeScript", "npm install resend"),
      sdk("Python", "pip install resend"),
      sdk("Go", "go get github.com/resend/resend-go/v2"),
      sdk("Rust", "cargo add resend-rs"),
      sdk("Java", 'implementation("com.resend:resend-java")'),
      sdk("Ruby", "gem install resend"),
      sdk("PHP", "composer require resend/resend-php"),
    ],
  },
  sendgrid: {
    baseUrl: "https://api.sendgrid.com/v3",
    githubUrl: "https://github.com/sendgrid",
    statusUrl: "https://status.sendgrid.com",
    curl: `curl https://api.sendgrid.com/v3/mail/send \\
  -H "Authorization: Bearer $SENDGRID_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"personalizations": [{"to": [{"email": "user@example.com"}]}],
       "from": {"email": "you@example.com"}, "subject": "Hello",
       "content": [{"type": "text/plain", "value": "Hello!"}]}'`,
    sdks: [
      sdk("Python", "pip install sendgrid"),
      sdk("TypeScript", "npm install @sendgrid/mail"),
      sdk("Java", 'implementation("com.sendgrid:sendgrid-java")'),
      sdk("Go", "go get github.com/sendgrid/sendgrid-go"),
      sdk("C#", "dotnet add package SendGrid"),
      sdk("PHP", "composer require sendgrid/sendgrid"),
      sdk("Ruby", "gem install sendgrid-ruby"),
    ],
  },
  "telegram-bot": {
    baseUrl: "https://api.telegram.org/bot<token>",
    githubUrl: "https://github.com/tdlib",
    curl: `curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/sendMessage" \\
  -d chat_id=123456789 \\
  -d text="Hello from my bot!"`,
    sdks: [
      sdk("Python", "pip install python-telegram-bot", true),
      sdk("TypeScript", "npm install grammy", true),
      sdk(
        "Go",
        "go get github.com/go-telegram-bot-api/telegram-bot-api/v5",
        true
      ),
      sdk("Rust", "cargo add teloxide", true),
    ],
  },

  /* --------------------------------- Media -------------------------------- */
  spotify: {
    baseUrl: "https://api.spotify.com/v1",
    githubUrl: "https://github.com/spotify",
    curl: `curl "https://api.spotify.com/v1/search?q=daft%20punk&type=artist" \\
  -H "Authorization: Bearer $SPOTIFY_ACCESS_TOKEN"`,
    sdks: [
      sdk("TypeScript", "npm install @spotify/web-api-ts-sdk"),
      sdk("Python", "pip install spotipy", true),
    ],
  },
  "youtube-data": {
    baseUrl: "https://www.googleapis.com/youtube/v3",
    githubUrl: "https://github.com/googleapis",
    curl: `curl "https://www.googleapis.com/youtube/v3/search?part=snippet&q=lofi&key=$YOUTUBE_API_KEY"`,
    sdks: [
      sdk("Python", "pip install google-api-python-client"),
      sdk("TypeScript", "npm install googleapis"),
      sdk(
        "Java",
        'implementation("com.google.apis:google-api-services-youtube")'
      ),
      sdk("Go", "go get google.golang.org/api/youtube/v3"),
      sdk("C#", "dotnet add package Google.Apis.YouTube.v3"),
      sdk("PHP", "composer require google/apiclient"),
    ],
  },
  tmdb: {
    baseUrl: "https://api.themoviedb.org/3",
    statusUrl: "https://status.themoviedb.org",
    curl: `curl "https://api.themoviedb.org/3/search/movie?query=inception" \\
  -H "Authorization: Bearer $TMDB_READ_ACCESS_TOKEN"`,
    sdks: [],
  },
  unsplash: {
    baseUrl: "https://api.unsplash.com",
    githubUrl: "https://github.com/unsplash",
    curl: `curl "https://api.unsplash.com/search/photos?query=mountains" \\
  -H "Authorization: Client-ID $UNSPLASH_ACCESS_KEY"`,
    sdks: [sdk("TypeScript", "npm install unsplash-js")],
  },
  cloudinary: {
    baseUrl: "https://api.cloudinary.com/v1_1/{cloud_name}",
    githubUrl: "https://github.com/cloudinary",
    statusUrl: "https://status.cloudinary.com",
    curl: `curl "https://api.cloudinary.com/v1_1/$CLOUD_NAME/image/upload" \\
  -F "file=@photo.jpg" \\
  -F "upload_preset=$UPLOAD_PRESET"`,
    sdks: [
      sdk("TypeScript", "npm install cloudinary"),
      sdk("Python", "pip install cloudinary"),
      sdk("Java", 'implementation("com.cloudinary:cloudinary-http5")'),
      sdk("Go", "go get github.com/cloudinary/cloudinary-go/v2"),
      sdk("Ruby", "gem install cloudinary"),
      sdk("PHP", "composer require cloudinary/cloudinary_php"),
      sdk("C#", "dotnet add package CloudinaryDotNet"),
    ],
  },

  /* -------------------------------- Social -------------------------------- */
  reddit: {
    baseUrl: "https://oauth.reddit.com",
    githubUrl: "https://github.com/reddit",
    statusUrl: "https://www.redditstatus.com",
    curl: `curl https://oauth.reddit.com/r/programming/hot?limit=10 \\
  -H "Authorization: Bearer $REDDIT_ACCESS_TOKEN" \\
  -H "User-Agent: web:my-app:v1.0 (by /u/yourname)"`,
    sdks: [sdk("Python", "pip install praw", true)],
  },
  x: {
    baseUrl: "https://api.x.com/2",
    githubUrl: "https://github.com/xdevplatform",
    curl: `curl "https://api.x.com/2/tweets/search/recent?query=api" \\
  -H "Authorization: Bearer $X_BEARER_TOKEN"`,
    sdks: [sdk("Python", "pip install tweepy", true)],
  },

  /* --------------------------- Weather & Science -------------------------- */
  openweather: {
    baseUrl: "https://api.openweathermap.org",
    curl: `curl "https://api.openweathermap.org/data/2.5/weather?q=Lisbon&units=metric&appid=$OPENWEATHER_API_KEY"`,
    sdks: [],
  },
  nasa: {
    baseUrl: "https://api.nasa.gov",
    githubUrl: "https://github.com/nasa",
    curl: `curl "https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY"`,
    sdks: [],
  },

  /* ---------------------------- Security & Auth --------------------------- */
  auth0: {
    baseUrl: "https://{tenant}.auth0.com",
    githubUrl: "https://github.com/auth0",
    statusUrl: "https://status.auth0.com",
    curl: `curl "https://$AUTH0_DOMAIN/oauth/token" \\
  -H "Content-Type: application/json" \\
  -d '{"client_id": "'"$AUTH0_CLIENT_ID"'", "client_secret": "'"$AUTH0_CLIENT_SECRET"'",
       "audience": "https://'"$AUTH0_DOMAIN"'/api/v2/", "grant_type": "client_credentials"}'`,
    sdks: [
      sdk("TypeScript", "npm install auth0"),
      sdk("Python", "pip install auth0-python"),
      sdk("Java", 'implementation("com.auth0:auth0")'),
      sdk("Go", "go get github.com/auth0/go-auth0"),
      sdk("C#", "dotnet add package Auth0.ManagementApi"),
      sdk("PHP", "composer require auth0/auth0-php"),
    ],
  },
  clerk: {
    baseUrl: "https://api.clerk.com/v1",
    githubUrl: "https://github.com/clerk",
    statusUrl: "https://status.clerk.com",
    curl: `curl https://api.clerk.com/v1/users \\
  -H "Authorization: Bearer $CLERK_SECRET_KEY"`,
    sdks: [
      sdk("TypeScript", "npm install @clerk/backend"),
      sdk("Python", "pip install clerk-backend-api"),
      sdk("Go", "go get github.com/clerk/clerk-sdk-go/v2"),
      sdk("C#", "dotnet add package Clerk.BackendAPI"),
    ],
  },
  okta: {
    baseUrl: "https://{yourOktaDomain}/api/v1",
    githubUrl: "https://github.com/okta",
    statusUrl: "https://status.okta.com",
    curl: `curl "https://$OKTA_DOMAIN/api/v1/users?limit=25" \\
  -H "Authorization: SSWS $OKTA_API_TOKEN" \\
  -H "Accept: application/json"`,
    sdks: [
      sdk("TypeScript", "npm install @okta/okta-sdk-nodejs"),
      sdk("Java", 'implementation("com.okta.sdk:okta-sdk-api")'),
      sdk("Python", "pip install okta"),
      sdk("Go", "go get github.com/okta/okta-sdk-golang/v5"),
      sdk("C#", "dotnet add package Okta.Sdk"),
    ],
  },

  /* ----------------------------- Data & Search ---------------------------- */
  algolia: {
    baseUrl: "https://{APPLICATION_ID}.algolia.net",
    githubUrl: "https://github.com/algolia",
    statusUrl: "https://status.algolia.com",
    curl: `curl "https://$ALGOLIA_APP_ID-dsn.algolia.net/1/indexes/products/query" \\
  -H "X-Algolia-Application-Id: $ALGOLIA_APP_ID" \\
  -H "X-Algolia-API-Key: $ALGOLIA_SEARCH_KEY" \\
  -d '{"query": "phone"}'`,
    sdks: [
      sdk("TypeScript", "npm install algoliasearch"),
      sdk("Python", "pip install algoliasearch"),
      sdk("Java", 'implementation("com.algolia:algoliasearch")'),
      sdk("Go", "go get github.com/algolia/algoliasearch-client-go/v4"),
      sdk(
        "Kotlin",
        'implementation("com.algolia:algoliasearch-client-kotlin")'
      ),
      sdk("C#", "dotnet add package Algolia.Search"),
      sdk("PHP", "composer require algolia/algoliasearch-client-php"),
      sdk("Ruby", "gem install algolia"),
    ],
  },

  /* ------------------------------ Productivity ---------------------------- */
  notion: {
    baseUrl: "https://api.notion.com/v1",
    githubUrl: "https://github.com/makenotion",
    statusUrl: "https://www.notion-status.com",
    curl: `curl https://api.notion.com/v1/search \\
  -H "Authorization: Bearer $NOTION_API_KEY" \\
  -H "Notion-Version: 2022-06-28" \\
  -H "Content-Type: application/json" \\
  -d '{"query": "Roadmap"}'`,
    sdks: [
      sdk("TypeScript", "npm install @notionhq/client"),
      sdk("Python", "pip install notion-client", true),
    ],
  },
  airtable: {
    baseUrl: "https://api.airtable.com/v0",
    githubUrl: "https://github.com/Airtable",
    statusUrl: "https://status.airtable.com",
    curl: `curl "https://api.airtable.com/v0/$BASE_ID/Tasks?maxRecords=10" \\
  -H "Authorization: Bearer $AIRTABLE_TOKEN"`,
    sdks: [
      sdk("TypeScript", "npm install airtable"),
      sdk("Python", "pip install pyairtable", true),
    ],
  },

  /* -------------------------------- Gaming -------------------------------- */
  "steam-web": {
    baseUrl: "https://api.steampowered.com",
    githubUrl: "https://github.com/ValveSoftware",
    curl: `curl "https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=$STEAM_API_KEY&steamids=76561197960435530"`,
    sdks: [sdk("C++", "Steamworks SDK (partner.steamgames.com)")],
  },
  twitch: {
    baseUrl: "https://api.twitch.tv/helix",
    githubUrl: "https://github.com/twitchdev",
    curl: `curl "https://api.twitch.tv/helix/streams?first=10" \\
  -H "Authorization: Bearer $TWITCH_APP_TOKEN" \\
  -H "Client-Id: $TWITCH_CLIENT_ID"`,
    sdks: [sdk("TypeScript", "npm install @twurple/api", true)],
  },
}
