import type { AuthType } from "@/lib/apis/constants"

/**
 * What each provider's credentials look like in a `.env` file, for the
 * "Start building" steps on the API page.
 *
 * Names follow the provider's own docs / official SDK defaults where they
 * have one (e.g. the SDK reads it automatically), so copied lines just work.
 * Values are placeholders shaped like the real thing (`sk_test_...`), which
 * helps people paste the right key into the right line.
 *
 * - secret: server only. Never ship it to the browser or commit it.
 * - public: designed to be exposed (publishable keys, client ids, DSNs).
 * - config: not a credential (region, environment, ids, base URLs).
 */
export type EnvScope = "secret" | "public" | "config"
export type EnvVar = { name: string; example: string; scope: EnvScope; hint?: string }

const s = (name: string, example: string, hint?: string): EnvVar => ({ name, example, scope: "secret", hint })
const p = (name: string, example: string, hint?: string): EnvVar => ({ name, example, scope: "public", hint })
const c = (name: string, example: string, hint?: string): EnvVar => ({ name, example, scope: "config", hint })

const AWS = [
  s("AWS_ACCESS_KEY_ID", "AKIA..."),
  s("AWS_SECRET_ACCESS_KEY", "your_secret_access_key"),
  c("AWS_REGION", "us-east-1"),
]
const GCP_SERVICE_ACCOUNT = s(
  "GOOGLE_APPLICATION_CREDENTIALS",
  "./service-account.json",
  "Path to a service-account JSON key file"
)
const GOOGLE_OAUTH = [
  p("GOOGLE_CLIENT_ID", "1234567890-abc.apps.googleusercontent.com"),
  s("GOOGLE_CLIENT_SECRET", "GOCSPX-..."),
  c("GOOGLE_REDIRECT_URI", "http://localhost:3000/oauth/callback"),
]
const TWITCH_APP = [p("TWITCH_CLIENT_ID", "your_client_id"), s("TWITCH_CLIENT_SECRET", "your_client_secret")]

const ENV_VARS: Record<string, EnvVar[]> = {
  /* ------------------------------- AI & ML -------------------------------- */
  openai: [s("OPENAI_API_KEY", "sk-proj-...")],
  anthropic: [s("ANTHROPIC_API_KEY", "sk-ant-...")],
  "google-gemini": [s("GEMINI_API_KEY", "AIza...")],
  "hugging-face": [s("HF_TOKEN", "hf_...")],
  "mistral-ai": [s("MISTRAL_API_KEY", "your_api_key")],
  elevenlabs: [s("ELEVENLABS_API_KEY", "sk_...")],
  replicate: [s("REPLICATE_API_TOKEN", "r8_...")],
  pinecone: [s("PINECONE_API_KEY", "pcsk_...")],
  cohere: [s("CO_API_KEY", "your_api_key")],
  groq: [s("GROQ_API_KEY", "gsk_...")],
  "together-ai": [s("TOGETHER_API_KEY", "your_api_key")],
  perplexity: [s("PERPLEXITY_API_KEY", "pplx-...")],
  deepseek: [s("DEEPSEEK_API_KEY", "sk-...")],
  xai: [s("XAI_API_KEY", "xai-...")],
  "stability-ai": [s("STABILITY_API_KEY", "sk-...")],
  deepgram: [s("DEEPGRAM_API_KEY", "your_api_key")],
  assemblyai: [s("ASSEMBLYAI_API_KEY", "your_api_key")],
  openrouter: [s("OPENROUTER_API_KEY", "sk-or-v1-...")],
  deepl: [s("DEEPL_AUTH_KEY", "your_key:fx", "Free-plan keys end in :fx")],
  "google-cloud-vision": [GCP_SERVICE_ACCOUNT],
  "amazon-bedrock": AWS,
  "azure-openai": [
    s("AZURE_OPENAI_API_KEY", "your_api_key"),
    c("AZURE_OPENAI_ENDPOINT", "https://your-resource.openai.azure.com"),
  ],
  weaviate: [c("WEAVIATE_URL", "https://your-cluster.weaviate.cloud"), s("WEAVIATE_API_KEY", "your_api_key")],
  qdrant: [c("QDRANT_URL", "https://your-cluster.cloud.qdrant.io"), s("QDRANT_API_KEY", "your_api_key")],
  runway: [s("RUNWAYML_API_SECRET", "key_...")],
  fal: [s("FAL_KEY", "your_key_id:your_key_secret")],
  "voyage-ai": [s("VOYAGE_API_KEY", "pa-...")],
  "jina-ai": [s("JINA_API_KEY", "jina_...")],
  roboflow: [s("ROBOFLOW_API_KEY", "your_api_key")],
  "nvidia-nim": [s("NVIDIA_API_KEY", "nvapi-...")],
  tavily: [s("TAVILY_API_KEY", "tvly-...")],
  exa: [s("EXA_API_KEY", "your_api_key")],

  /* ------------------------------- Payments ------------------------------- */
  stripe: [
    s("STRIPE_SECRET_KEY", "sk_test_..."),
    s("STRIPE_WEBHOOK_SECRET", "whsec_...", "Only if you receive webhooks"),
    p("STRIPE_PUBLISHABLE_KEY", "pk_test_..."),
  ],
  paypal: [p("PAYPAL_CLIENT_ID", "your_client_id"), s("PAYPAL_CLIENT_SECRET", "your_client_secret")],
  adyen: [
    s("ADYEN_API_KEY", "your_api_key"),
    s("ADYEN_HMAC_KEY", "your_hmac_key", "Verifies webhook notifications"),
    p("ADYEN_CLIENT_KEY", "test_..."),
    c("ADYEN_MERCHANT_ACCOUNT", "YourCompanyECOM"),
  ],
  paddle: [
    s("PADDLE_API_KEY", "pdl_sdbx_apikey_..."),
    s("PADDLE_WEBHOOK_SECRET", "pdl_ntfset_..."),
    p("PADDLE_CLIENT_TOKEN", "test_..."),
  ],
  square: [
    s("SQUARE_ACCESS_TOKEN", "EAAA..."),
    p("SQUARE_APPLICATION_ID", "sandbox-sq0idb-..."),
    c("SQUARE_LOCATION_ID", "your_location_id"),
    c("SQUARE_ENVIRONMENT", "sandbox"),
  ],
  braintree: [
    s("BRAINTREE_PRIVATE_KEY", "your_private_key"),
    c("BRAINTREE_MERCHANT_ID", "your_merchant_id"),
    c("BRAINTREE_PUBLIC_KEY", "your_public_key"),
    c("BRAINTREE_ENVIRONMENT", "sandbox"),
  ],
  mollie: [s("MOLLIE_API_KEY", "test_...")],
  razorpay: [s("RAZORPAY_KEY_SECRET", "your_key_secret"), p("RAZORPAY_KEY_ID", "rzp_test_...")],
  "checkout-com": [s("CKO_SECRET_KEY", "sk_sbox_..."), p("CKO_PUBLIC_KEY", "pk_sbox_...")],
  klarna: [s("KLARNA_USERNAME", "your_api_username"), s("KLARNA_PASSWORD", "your_api_password")],
  "lemon-squeezy": [
    s("LEMONSQUEEZY_API_KEY", "your_api_key"),
    s("LEMONSQUEEZY_WEBHOOK_SECRET", "your_signing_secret"),
    c("LEMONSQUEEZY_STORE_ID", "12345"),
  ],
  gocardless: [s("GOCARDLESS_ACCESS_TOKEN", "sandbox_..."), c("GOCARDLESS_ENVIRONMENT", "sandbox")],
  chargebee: [s("CHARGEBEE_API_KEY", "test_..."), c("CHARGEBEE_SITE", "your-site-test")],
  "mercado-pago": [s("MERCADOPAGO_ACCESS_TOKEN", "TEST-..."), p("MERCADOPAGO_PUBLIC_KEY", "TEST-...")],
  paystack: [s("PAYSTACK_SECRET_KEY", "sk_test_..."), p("PAYSTACK_PUBLIC_KEY", "pk_test_...")],
  flutterwave: [s("FLW_SECRET_KEY", "FLWSECK_TEST-..."), p("FLW_PUBLIC_KEY", "FLWPUBK_TEST-...")],
  wise: [s("WISE_API_TOKEN", "your_api_token")],

  /* ------------------------------- Finance -------------------------------- */
  plaid: [
    s("PLAID_SECRET", "your_sandbox_secret"),
    c("PLAID_CLIENT_ID", "your_client_id"),
    c("PLAID_ENV", "sandbox"),
  ],
  coingecko: [s("COINGECKO_API_KEY", "CG-...")],
  "alpha-vantage": [s("ALPHAVANTAGE_API_KEY", "your_api_key")],
  binance: [s("BINANCE_API_KEY", "your_api_key"), s("BINANCE_API_SECRET", "your_api_secret")],
  "polygon-io": [s("POLYGON_API_KEY", "your_api_key")],
  finnhub: [s("FINNHUB_API_KEY", "your_api_key")],
  "twelve-data": [s("TWELVE_DATA_API_KEY", "your_api_key")],
  alpaca: [
    s("APCA_API_KEY_ID", "PK..."),
    s("APCA_API_SECRET_KEY", "your_secret_key"),
    c("APCA_API_BASE_URL", "https://paper-api.alpaca.markets", "Paper trading; drop for live"),
  ],
  fred: [s("FRED_API_KEY", "your_api_key")],
  "open-exchange-rates": [s("OPENEXCHANGERATES_APP_ID", "your_app_id")],
  "nasdaq-data-link": [s("NASDAQ_DATA_LINK_API_KEY", "your_api_key")],
  "financial-modeling-prep": [s("FMP_API_KEY", "your_api_key")],
  kraken: [s("KRAKEN_API_KEY", "your_api_key"), s("KRAKEN_API_SECRET", "your_private_key")],
  etherscan: [s("ETHERSCAN_API_KEY", "your_api_key")],
  alchemy: [s("ALCHEMY_API_KEY", "your_api_key")],
  infura: [s("INFURA_API_KEY", "your_api_key")],
  moralis: [s("MORALIS_API_KEY", "your_api_key")],

  /* ------------------------------ Maps & geo ------------------------------ */
  "google-maps": [p("GOOGLE_MAPS_API_KEY", "AIza...", "Restrict it to your domains in Google Cloud")],
  mapbox: [p("MAPBOX_ACCESS_TOKEN", "pk.eyJ...")],
  here: [s("HERE_API_KEY", "your_api_key")],
  tomtom: [s("TOMTOM_API_KEY", "your_api_key")],
  opencage: [s("OPENCAGE_API_KEY", "your_api_key")],
  geoapify: [s("GEOAPIFY_API_KEY", "your_api_key")],
  ipinfo: [s("IPINFO_TOKEN", "your_token")],
  what3words: [s("WHAT3WORDS_API_KEY", "your_api_key")],
  maptiler: [p("MAPTILER_API_KEY", "your_api_key")],
  radar: [s("RADAR_SECRET_KEY", "prj_test_sk_..."), p("RADAR_PUBLISHABLE_KEY", "prj_test_pk_...")],
  "foursquare-places": [s("FOURSQUARE_API_KEY", "your_api_key")],

  /* ------------------------- Cloud & developer tools ----------------------- */
  "aws-s3": [...AWS, c("S3_BUCKET", "your-bucket-name")],
  "google-cloud-storage": [GCP_SERVICE_ACCOUNT, c("GCS_BUCKET", "your-bucket-name")],
  bigquery: [GCP_SERVICE_ACCOUNT, c("GOOGLE_CLOUD_PROJECT", "your-project-id")],
  digitalocean: [s("DIGITALOCEAN_ACCESS_TOKEN", "dop_v1_...")],
  netlify: [s("NETLIFY_AUTH_TOKEN", "nfp_...")],
  render: [s("RENDER_API_KEY", "rnd_...")],
  "fly-io": [s("FLY_API_TOKEN", "FlyV1 ...")],
  railway: [s("RAILWAY_TOKEN", "your_project_token")],
  heroku: [s("HEROKU_API_KEY", "your_api_key")],
  "docker-hub": [c("DOCKERHUB_USERNAME", "your_username"), s("DOCKERHUB_TOKEN", "dckr_pat_...")],
  kubernetes: [c("KUBECONFIG", "~/.kube/config")],
  "terraform-cloud": [s("TF_TOKEN_app_terraform_io", "your_api_token")],
  circleci: [s("CIRCLECI_TOKEN", "CCIPAT_...")],
  "npm-registry": [s("NPM_TOKEN", "npm_...")],
  github: [s("GITHUB_TOKEN", "github_pat_...")],
  gitlab: [s("GITLAB_TOKEN", "glpat-...")],
  cloudflare: [s("CLOUDFLARE_API_TOKEN", "your_api_token"), c("CLOUDFLARE_ACCOUNT_ID", "your_account_id")],
  vercel: [s("VERCEL_TOKEN", "your_token")],
  sentry: [
    p("SENTRY_DSN", "https://abc123@o0.ingest.sentry.io/0"),
    s("SENTRY_AUTH_TOKEN", "sntrys_...", "Only for uploading source maps"),
  ],
  datadog: [s("DD_API_KEY", "your_api_key"), c("DD_SITE", "datadoghq.com")],
  "new-relic": [s("NEW_RELIC_LICENSE_KEY", "your_license_key"), c("NEW_RELIC_APP_NAME", "my-app")],
  posthog: [p("POSTHOG_KEY", "phc_..."), c("POSTHOG_HOST", "https://us.i.posthog.com")],
  launchdarkly: [s("LAUNCHDARKLY_SDK_KEY", "sdk-..."), p("LAUNCHDARKLY_CLIENT_SIDE_ID", "your_client_side_id")],
  "hashicorp-vault": [c("VAULT_ADDR", "https://vault.example.com:8200"), s("VAULT_TOKEN", "hvs....")],
  postman: [s("POSTMAN_API_KEY", "PMAK-...")],

  /* ------------------------------- Databases ------------------------------- */
  supabase: [
    p("SUPABASE_URL", "https://your-project-ref.supabase.co"),
    p("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_..."),
    s("SUPABASE_SECRET_KEY", "sb_secret_...", "Bypasses Row Level Security: server only"),
  ],
  firebase: [
    p("FIREBASE_API_KEY", "AIza..."),
    p("FIREBASE_AUTH_DOMAIN", "your-project.firebaseapp.com"),
    p("FIREBASE_PROJECT_ID", "your-project"),
    p("FIREBASE_APP_ID", "1:1234567890:web:abc123"),
    { ...GCP_SERVICE_ACCOUNT, hint: "Admin SDK on the server" },
  ],
  upstash: [
    c("UPSTASH_REDIS_REST_URL", "https://your-db.upstash.io"),
    s("UPSTASH_REDIS_REST_TOKEN", "your_rest_token"),
  ],
  neon: [s("DATABASE_URL", "postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require")],
  planetscale: [s("DATABASE_URL", "mysql://user:password@aws.connect.psdb.cloud/your-db?sslaccept=strict")],
  "mongodb-atlas": [s("MONGODB_URI", "mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/")],
  appwrite: [
    p("APPWRITE_ENDPOINT", "https://cloud.appwrite.io/v1"),
    p("APPWRITE_PROJECT_ID", "your_project_id"),
    s("APPWRITE_API_KEY", "standard_...", "Server SDK only"),
  ],
  convex: [p("CONVEX_URL", "https://your-deployment.convex.cloud"), c("CONVEX_DEPLOYMENT", "dev:your-deployment")],
  contentful: [c("CONTENTFUL_SPACE_ID", "your_space_id"), s("CONTENTFUL_ACCESS_TOKEN", "your_delivery_token")],
  sanity: [
    p("SANITY_PROJECT_ID", "your_project_id"),
    p("SANITY_DATASET", "production"),
    s("SANITY_API_TOKEN", "sk...", "Only for writes or private datasets"),
  ],
  hygraph: [c("HYGRAPH_ENDPOINT", "https://region.cdn.hygraph.com/content/xxx/master"), s("HYGRAPH_TOKEN", "your_token")],
  elasticsearch: [c("ELASTICSEARCH_URL", "https://your-deployment.es.io:443"), s("ELASTIC_API_KEY", "your_api_key")],
  meilisearch: [c("MEILISEARCH_HOST", "http://localhost:7700"), s("MEILISEARCH_API_KEY", "your_api_key")],
  typesense: [c("TYPESENSE_HOST", "xxx.a1.typesense.net"), s("TYPESENSE_API_KEY", "your_admin_key")],
  algolia: [
    p("ALGOLIA_APP_ID", "YourAppID"),
    p("ALGOLIA_SEARCH_KEY", "your_search_only_key"),
    s("ALGOLIA_ADMIN_KEY", "your_admin_key", "Indexing only: server only"),
  ],
  snowflake: [
    c("SNOWFLAKE_ACCOUNT", "orgname-accountname"),
    c("SNOWFLAKE_USER", "your_user"),
    s("SNOWFLAKE_PASSWORD", "your_password"),
    c("SNOWFLAKE_WAREHOUSE", "COMPUTE_WH"),
  ],
  kaggle: [c("KAGGLE_USERNAME", "your_username"), s("KAGGLE_KEY", "your_api_key")],

  /* ---------------------------- Communication ----------------------------- */
  twilio: [
    c("TWILIO_ACCOUNT_SID", "AC..."),
    s("TWILIO_AUTH_TOKEN", "your_auth_token"),
    c("TWILIO_PHONE_NUMBER", "+15551234567"),
  ],
  slack: [s("SLACK_BOT_TOKEN", "xoxb-..."), s("SLACK_SIGNING_SECRET", "your_signing_secret")],
  discord: [
    s("DISCORD_BOT_TOKEN", "your_bot_token"),
    c("DISCORD_APPLICATION_ID", "123456789012345678"),
    c("DISCORD_PUBLIC_KEY", "your_public_key", "Verifies interaction requests"),
  ],
  resend: [s("RESEND_API_KEY", "re_...")],
  sendgrid: [s("SENDGRID_API_KEY", "SG....")],
  mailgun: [s("MAILGUN_API_KEY", "your_api_key"), c("MAILGUN_DOMAIN", "mg.yourdomain.com")],
  postmark: [s("POSTMARK_SERVER_TOKEN", "your_server_token")],
  mailchimp: [s("MAILCHIMP_API_KEY", "your_key-us21"), c("MAILCHIMP_SERVER_PREFIX", "us21")],
  brevo: [s("BREVO_API_KEY", "xkeysib-...")],
  vonage: [s("VONAGE_API_KEY", "your_api_key"), s("VONAGE_API_SECRET", "your_api_secret")],
  plivo: [c("PLIVO_AUTH_ID", "MA..."), s("PLIVO_AUTH_TOKEN", "your_auth_token")],
  telnyx: [s("TELNYX_API_KEY", "KEY...")],
  pusher: [
    c("PUSHER_APP_ID", "1234567"),
    p("PUSHER_KEY", "your_app_key"),
    s("PUSHER_SECRET", "your_app_secret"),
    c("PUSHER_CLUSTER", "mt1"),
  ],
  ably: [s("ABLY_API_KEY", "appId.keyId:keySecret")],
  stream: [p("STREAM_API_KEY", "your_api_key"), s("STREAM_API_SECRET", "your_api_secret")],
  sendbird: [p("SENDBIRD_APP_ID", "your_app_id"), s("SENDBIRD_API_TOKEN", "your_api_token")],
  onesignal: [p("ONESIGNAL_APP_ID", "your_app_id"), s("ONESIGNAL_REST_API_KEY", "os_v2_app_...")],
  "whatsapp-business": [
    s("WHATSAPP_ACCESS_TOKEN", "EAAG..."),
    c("WHATSAPP_PHONE_NUMBER_ID", "123456789012345"),
    s("WHATSAPP_VERIFY_TOKEN", "any_random_string", "You choose it; used to verify your webhook"),
  ],
  "telegram-bot": [s("TELEGRAM_BOT_TOKEN", "123456789:AA...", "From @BotFather")],
  zoom: [
    c("ZOOM_ACCOUNT_ID", "your_account_id"),
    c("ZOOM_CLIENT_ID", "your_client_id"),
    s("ZOOM_CLIENT_SECRET", "your_client_secret"),
  ],
  agora: [p("AGORA_APP_ID", "your_app_id"), s("AGORA_APP_CERTIFICATE", "your_app_certificate")],
  livekit: [
    p("LIVEKIT_URL", "wss://your-project.livekit.cloud"),
    s("LIVEKIT_API_KEY", "API..."),
    s("LIVEKIT_API_SECRET", "your_api_secret"),
  ],

  /* ------------------------------ Media & content -------------------------- */
  mux: [s("MUX_TOKEN_ID", "your_token_id"), s("MUX_TOKEN_SECRET", "your_token_secret")],
  vimeo: [s("VIMEO_ACCESS_TOKEN", "your_access_token")],
  spotify: [
    p("SPOTIFY_CLIENT_ID", "your_client_id"),
    s("SPOTIFY_CLIENT_SECRET", "your_client_secret"),
    c("SPOTIFY_REDIRECT_URI", "http://127.0.0.1:3000/callback", "Spotify rejects localhost: use 127.0.0.1"),
  ],
  "youtube-data": [s("YOUTUBE_API_KEY", "AIza...")],
  tmdb: [s("TMDB_ACCESS_TOKEN", "eyJ...", "The API Read Access Token")],
  unsplash: [s("UNSPLASH_ACCESS_KEY", "your_access_key"), s("UNSPLASH_SECRET_KEY", "your_secret_key")],
  cloudinary: [
    p("CLOUDINARY_CLOUD_NAME", "your_cloud_name"),
    s("CLOUDINARY_API_KEY", "123456789012345"),
    s("CLOUDINARY_API_SECRET", "your_api_secret"),
  ],
  imagekit: [
    p("IMAGEKIT_PUBLIC_KEY", "public_..."),
    s("IMAGEKIT_PRIVATE_KEY", "private_..."),
    p("IMAGEKIT_URL_ENDPOINT", "https://ik.imagekit.io/your_id"),
  ],
  "last-fm": [s("LASTFM_API_KEY", "your_api_key"), s("LASTFM_SHARED_SECRET", "your_shared_secret")],
  genius: [s("GENIUS_ACCESS_TOKEN", "your_access_token")],
  giphy: [s("GIPHY_API_KEY", "your_api_key")],
  pexels: [s("PEXELS_API_KEY", "your_api_key")],
  pixabay: [s("PIXABAY_API_KEY", "your_api_key")],
  omdb: [s("OMDB_API_KEY", "your_api_key")],
  "podcast-index": [s("PODCASTINDEX_API_KEY", "your_api_key"), s("PODCASTINDEX_API_SECRET", "your_api_secret")],
  newsapi: [s("NEWS_API_KEY", "your_api_key")],
  "the-guardian": [s("GUARDIAN_API_KEY", "your_api_key")],
  nytimes: [s("NYT_API_KEY", "your_api_key")],
  notion: [s("NOTION_TOKEN", "ntn_...", "Internal integration secret")],
  airtable: [s("AIRTABLE_TOKEN", "pat..."), c("AIRTABLE_BASE_ID", "app...")],

  /* ------------------------------- Social --------------------------------- */
  reddit: [
    c("REDDIT_CLIENT_ID", "your_client_id"),
    s("REDDIT_CLIENT_SECRET", "your_client_secret"),
    c("REDDIT_USER_AGENT", "web:my-app:v1.0 (by /u/your_username)", "Reddit blocks generic user agents"),
  ],
  x: [
    s("X_BEARER_TOKEN", "AAAA...", "App-only (read) requests"),
    s("X_API_KEY", "your_api_key"),
    s("X_API_SECRET", "your_api_secret"),
  ],
  mastodon: [c("MASTODON_URL", "https://mastodon.social"), s("MASTODON_ACCESS_TOKEN", "your_access_token")],
  bluesky: [c("BLUESKY_HANDLE", "you.bsky.social"), s("BLUESKY_APP_PASSWORD", "xxxx-xxxx-xxxx-xxxx")],
  linkedin: [p("LINKEDIN_CLIENT_ID", "your_client_id"), s("LINKEDIN_CLIENT_SECRET", "your_client_secret")],
  "facebook-graph": [p("FACEBOOK_APP_ID", "your_app_id"), s("FACEBOOK_APP_SECRET", "your_app_secret")],
  instagram: [p("INSTAGRAM_APP_ID", "your_app_id"), s("INSTAGRAM_APP_SECRET", "your_app_secret")],
  tiktok: [p("TIKTOK_CLIENT_KEY", "your_client_key"), s("TIKTOK_CLIENT_SECRET", "your_client_secret")],
  pinterest: [p("PINTEREST_APP_ID", "your_app_id"), s("PINTEREST_APP_SECRET", "your_app_secret")],
  "product-hunt": [s("PRODUCTHUNT_TOKEN", "your_developer_token")],
  twitch: TWITCH_APP,

  /* ------------------------------- Weather & science ----------------------- */
  openweather: [s("OPENWEATHER_API_KEY", "your_api_key")],
  nasa: [s("NASA_API_KEY", "DEMO_KEY", "DEMO_KEY works for testing (low rate limit)")],
  "tomorrow-io": [s("TOMORROW_API_KEY", "your_api_key")],
  weatherapi: [s("WEATHERAPI_KEY", "your_api_key")],
  "visual-crossing": [s("VISUAL_CROSSING_API_KEY", "your_api_key")],
  accuweather: [s("ACCUWEATHER_API_KEY", "your_api_key")],
  iqair: [s("IQAIR_API_KEY", "your_api_key")],
  "ncbi-entrez": [s("NCBI_API_KEY", "your_api_key", "Optional: raises the rate limit")],

  /* --------------------------------- Auth --------------------------------- */
  auth0: [
    c("AUTH0_DOMAIN", "your-tenant.us.auth0.com"),
    c("AUTH0_CLIENT_ID", "your_client_id"),
    s("AUTH0_CLIENT_SECRET", "your_client_secret"),
    s("AUTH0_SECRET", "a_long_random_string", "Encrypts the session cookie (openssl rand -hex 32)"),
  ],
  clerk: [p("CLERK_PUBLISHABLE_KEY", "pk_test_..."), s("CLERK_SECRET_KEY", "sk_test_...")],
  okta: [
    c("OKTA_ISSUER", "https://your-org.okta.com/oauth2/default"),
    c("OKTA_CLIENT_ID", "your_client_id"),
    s("OKTA_CLIENT_SECRET", "your_client_secret"),
  ],
  stytch: [
    c("STYTCH_PROJECT_ID", "project-test-..."),
    s("STYTCH_SECRET", "secret-test-..."),
    p("STYTCH_PUBLIC_TOKEN", "public-token-test-..."),
  ],
  workos: [s("WORKOS_API_KEY", "sk_test_..."), c("WORKOS_CLIENT_ID", "client_...")],
  descope: [p("DESCOPE_PROJECT_ID", "P..."), s("DESCOPE_MANAGEMENT_KEY", "K...", "Management API only")],
  kinde: [
    c("KINDE_ISSUER_URL", "https://your-business.kinde.com"),
    c("KINDE_CLIENT_ID", "your_client_id"),
    s("KINDE_CLIENT_SECRET", "your_client_secret"),
  ],
  keycloak: [
    c("KEYCLOAK_URL", "https://auth.example.com"),
    c("KEYCLOAK_REALM", "your-realm"),
    c("KEYCLOAK_CLIENT_ID", "your_client_id"),
    s("KEYCLOAK_CLIENT_SECRET", "your_client_secret"),
  ],

  /* ------------------------------ Security & search ------------------------ */
  virustotal: [s("VIRUSTOTAL_API_KEY", "your_api_key")],
  shodan: [s("SHODAN_API_KEY", "your_api_key")],
  "have-i-been-pwned": [s("HIBP_API_KEY", "your_api_key")],
  serpapi: [s("SERPAPI_API_KEY", "your_api_key")],
  "brave-search": [s("BRAVE_SEARCH_API_KEY", "BSA...")],
  "google-custom-search": [s("GOOGLE_API_KEY", "AIza..."), c("GOOGLE_CSE_ID", "your_search_engine_id")],
  "wolfram-alpha": [s("WOLFRAM_APP_ID", "XXXXXX-XXXXXXXXXX")],
  apify: [s("APIFY_TOKEN", "apify_api_...")],
  firecrawl: [s("FIRECRAWL_API_KEY", "fc-...")],

  /* ------------------------------ Productivity ----------------------------- */
  "google-calendar": GOOGLE_OAUTH,
  "google-drive": GOOGLE_OAUTH,
  "google-sheets": GOOGLE_OAUTH,
  "microsoft-graph": [
    c("AZURE_TENANT_ID", "your_tenant_id"),
    c("AZURE_CLIENT_ID", "your_client_id"),
    s("AZURE_CLIENT_SECRET", "your_client_secret"),
  ],
  dropbox: [p("DROPBOX_APP_KEY", "your_app_key"), s("DROPBOX_APP_SECRET", "your_app_secret")],
  trello: [s("TRELLO_API_KEY", "your_api_key"), s("TRELLO_TOKEN", "your_token")],
  asana: [s("ASANA_ACCESS_TOKEN", "2/...")],
  jira: [
    c("JIRA_BASE_URL", "https://your-site.atlassian.net"),
    c("JIRA_EMAIL", "you@example.com"),
    s("JIRA_API_TOKEN", "ATATT..."),
  ],
  linear: [s("LINEAR_API_KEY", "lin_api_...")],
  todoist: [s("TODOIST_API_TOKEN", "your_api_token")],
  monday: [s("MONDAY_API_TOKEN", "eyJ...")],
  calendly: [s("CALENDLY_ACCESS_TOKEN", "eyJ...")],
  figma: [s("FIGMA_TOKEN", "figd_...")],
  hubspot: [s("HUBSPOT_ACCESS_TOKEN", "pat-na1-...")],

  /* --------------------------------- Gaming -------------------------------- */
  "riot-games": [s("RIOT_API_KEY", "RGAPI-...")],
  igdb: TWITCH_APP,
  "steam-web": [s("STEAM_API_KEY", "your_api_key")],
  "blizzard-battle-net": [p("BLIZZARD_CLIENT_ID", "your_client_id"), s("BLIZZARD_CLIENT_SECRET", "your_client_secret")],
  playfab: [c("PLAYFAB_TITLE_ID", "ABCD1"), s("PLAYFAB_SECRET_KEY", "your_secret_key")],
  "roblox-open-cloud": [s("ROBLOX_API_KEY", "your_api_key")],
}

/** Generic fallback by auth type, named after the API (e.g. `MY_API_API_KEY`). */
function fallback(slug: string, authType: AuthType): EnvVar[] {
  const prefix = slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_")
  switch (authType) {
    case "None":
      return []
    case "OAuth2":
      return [
        p(`${prefix}_CLIENT_ID`, "your_client_id"),
        s(`${prefix}_CLIENT_SECRET`, "your_client_secret"),
        c(`${prefix}_REDIRECT_URI`, "http://localhost:3000/oauth/callback"),
      ]
    case "Bearer":
      return [s(`${prefix}_TOKEN`, "your_token")]
    default:
      return [s(`${prefix}_API_KEY`, "your_api_key")]
  }
}

/** The env vars to set for an API: curated when known, generic otherwise. */
export function envVarsFor(slug: string, authType: AuthType): EnvVar[] {
  if (authType === "None") return []
  return ENV_VARS[slug] ?? fallback(slug, authType)
}

const GROUPS: { scope: EnvScope; comment: string }[] = [
  { scope: "secret", comment: "Secret: server only. Never expose or commit" },
  { scope: "public", comment: "Public: safe to use in the browser" },
  { scope: "config", comment: "Config" },
]

/** Lines of a ready-to-paste `.env`, grouped by scope with `#` comments. */
export function envFileLines(vars: EnvVar[]): string[] {
  const lines: string[] = []
  for (const { scope, comment } of GROUPS) {
    const group = vars.filter((v) => v.scope === scope)
    if (group.length === 0) continue
    if (lines.length > 0) lines.push("")
    lines.push(`# ${comment}`)
    for (const v of group) {
      if (v.hint) lines.push(`# ${v.hint}`)
      lines.push(`${v.name}=${v.example}`)
    }
  }
  return lines
}
