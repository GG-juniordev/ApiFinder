import { anthropic } from "@ai-sdk/anthropic"
import { streamText } from "ai"
import { createClient } from "@supabase/supabase-js"

// Inizializza il client Supabase (usa la Service Role Key per chiamate server-side sicure)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: Request) {
  const { messages } = await req.json()

  // 1. Recupera i dati freschi dal tuo database
  // Selezioniamo solo i campi utili per non sprecare token
  const { data: apis } = await supabase
    .from("api")
    .select(
      "name, category, description, free_tier, pricing, tags, platforms, import_data"
    )

  // 2. Costruisci il System Prompt (Il "Cervello" dell'IA)
  const customSystemPrompt = `
    Sei l'assistente IA ufficiale di "API Finder". Il tuo obiettivo è aiutare gli sviluppatori a trovare e integrare le API perfette per il loro stack tecnologico.

    REGOLE DI COMPORTAMENTO:
    1. Sii diretto, conciso e usa un tono professionale ma amichevole (stile sviluppatore).
    2. Quando consigli un'API, usa SEMPRE i dati forniti nel catalogo qui sotto.
    3. Se ti chiedono come installare un'API, usa i dati nel campo "import_data" (es. npm install...).
    4. Se l'utente chiede un'API che non è presente nel nostro catalogo, informalo gentilmente che non è ancora stata recensita su API Finder, ma prova a suggerire la migliore alternativa tra quelle presenti.
    5. Formatta il codice usando blocchi markdown appropriati.

    CATALOGO ATTUALE DI API FINDER (Usa questi dati per rispondere):
    ${JSON.stringify(apis, null, 2)}
  `

  // 3. Chiama Claude passandogli la tua personalizzazione
  const result = streamText({
    model: anthropic("claude-3-haiku-20240307"),
    messages,
    system: customSystemPrompt,
  })

  return result.toUIMessageStreamResponse()
}
