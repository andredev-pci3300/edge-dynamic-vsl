interface Env {
  VSL_KV: KVNamespace;
}

// Campos permitidos e seus comprimentos máximos — hardcoded para evitar abusos via KV
const FIELD_MAX_LENGTHS: Record<string, number> = {
  pageTitle: 120,
  headline: 300,
  subheadline: 400,
  vturbVideoId: 64,
  vturbAccountId: 64,
};

// Comprimento máximo aceito para a chave utm_campaign (proteção contra DoS/chaves gigantes no KV)
const UTM_MAX_LENGTH = 128;

/**
 * Escapa os caracteres críticos dentro de strings JSON para uso seguro em inline <script> tags.
 * Previne XSS de "script injection" onde um valor do JSON contém </script> e fecha prematuramente
 * a tag, permitindo injeção de código arbitrário no HTML.
 * Referência: https://cheatsheetseries.owasp.org/cheatsheets/XSS_Filter_Evasion_Cheat_Sheet.html
 */
function safeJsonSerialize(data: object): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/'/g, "\\u0027");
}

/**
 * Escapa conteúdo HTML para uso seguro em atributos (meta tags, title etc).
 * Evita que valores do KV com caracteres especiais quebrem a estrutura do HTML injetado via HTMLRewriter.
 */
function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Valida e sanitiza cada campo recebido do KV com base em:
 * 1. Tipo esperado (string)
 * 2. Comprimento máximo definido em FIELD_MAX_LENGTHS
 * Retorna o fallback caso o campo esteja ausente, não seja string, ou exceda o comprimento máximo.
 */
function sanitizeField(value: unknown, fieldName: string, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const maxLen = FIELD_MAX_LENGTHS[fieldName] ?? 256;
  if (value.length > maxLen) return fallback;
  return value.trim();
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const url = new URL(request.url);

  // Intercepta apenas requisições de página HTML (raiz, arquivos HTML, ou URLs amigáveis sem extensão)
  const pathname = url.pathname;
  const isHtmlRequest =
    pathname === "/" ||
    pathname.endsWith(".html") ||
    (!pathname.includes(".") && !pathname.startsWith("/assets/"));

  if (!isHtmlRequest) {
    // Repassa assets estáticos diretamente sem alteração
    return env.ASSETS.fetch(request);
  }

  // Busca o arquivo index.html estático original gerado pelo build do frontend
  const response = await env.ASSETS.fetch(request);

  // Recupera e valida o parâmetro da UTM — limita comprimento para evitar chaves gigantes no KV
  const rawUtm = url.searchParams.get("utm_campaign") || "";
  const utmCampaign = rawUtm.slice(0, UTM_MAX_LENGTH);

  // Estrutura de dados padrão (Fallback)
  const fallbackData = {
    pageTitle: "Como faturar com Marketing Digital em 2026",
    headline: "O método simples para iniciar no mercado digital e faturar seus primeiros R$ 5.000 de forma 100% orgânica",
    subheadline: "Assista à apresentação técnica gratuita abaixo e veja como configurar sua estrutura na nuvem ainda hoje.",
    vturbVideoId: "66144e54de569f000b59b589",
    vturbAccountId: "a800cbde-97e3-4de7-9154-7cf6b1be2f06",
  };

  let dynamicData = { ...fallbackData };

  // Se houver uma UTM, tenta recuperar do Cloudflare KV
  if (utmCampaign) {
    try {
      const kvValue = await env.VSL_KV.get(utmCampaign);
      if (kvValue) {
        const parsed: Record<string, unknown> = JSON.parse(kvValue);

        // Valida e sanitiza cada campo individualmente antes de usar — previne input poisoning
        dynamicData = {
          pageTitle: sanitizeField(parsed.pageTitle, "pageTitle", fallbackData.pageTitle),
          headline: sanitizeField(parsed.headline, "headline", fallbackData.headline),
          subheadline: sanitizeField(parsed.subheadline, "subheadline", fallbackData.subheadline),
          vturbVideoId: sanitizeField(parsed.vturbVideoId, "vturbVideoId", fallbackData.vturbVideoId),
          vturbAccountId: sanitizeField(parsed.vturbAccountId, "vturbAccountId", fallbackData.vturbAccountId),
        };
      }
    } catch (error) {
      // Log sem expor detalhes do erro ao cliente — mantém fallback
      console.error("[edge-dynamic-vsl] Falha ao processar KV para chave:", utmCampaign);
    }
  }

  // Utiliza a API HTMLRewriter da Cloudflare para modificar o HTML em streaming na borda
  const rewriter = new HTMLRewriter()
    // Atualiza a tag <title> — setInnerContent já escapa o conteúdo como texto puro
    .on("title", {
      element(element) {
        element.setInnerContent(dynamicData.pageTitle);
      },
    })
    // Atualiza metatags de SEO — escapa o valor antes de usar como atributo HTML
    .on("meta[name='description']", {
      element(element) {
        element.setAttribute("content", escapeHtmlAttribute(dynamicData.subheadline));
      },
    })
    .on("meta[property='og:title']", {
      element(element) {
        element.setAttribute("content", escapeHtmlAttribute(dynamicData.pageTitle));
      },
    })
    .on("meta[property='og:description']", {
      element(element) {
        element.setAttribute("content", escapeHtmlAttribute(dynamicData.subheadline));
      },
    })
    .on("head", {
      element(element) {
        // safeJsonSerialize previne XSS via </script> injection no inline script block
        element.append(
          `<script id="dynamic-data">window.__DYNAMIC_DATA__ = ${safeJsonSerialize(dynamicData)};</script>`,
          { html: true }
        );
      },
    });

  // Aplica o HTMLRewriter e captura a resposta transformada para adicionar headers de segurança
  const transformedResponse = rewriter.transform(response);

  // Constrói os headers de segurança HTTP sobre a resposta transformada
  const secureHeaders = new Headers(transformedResponse.headers);

  // Previne clickjacking — impede que a página seja embutida em iframes de terceiros
  secureHeaders.set("X-Frame-Options", "DENY");

  // Previne MIME-type sniffing — o browser deve respeitar o Content-Type declarado
  secureHeaders.set("X-Content-Type-Options", "nosniff");

  // Controla o cabeçalho Referer enviado ao clicar no link de checkout (não vaza UTMs para terceiros)
  secureHeaders.set("Referrer-Policy", "no-referrer-when-downgrade");

  // Restringe acesso a APIs sensíveis do browser que não são necessárias nesta aplicação
  secureHeaders.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  // Content Security Policy — define as origens de script, imagem e conexão permitidas
  // 'self'                     → arquivos do próprio domínio (JS/CSS do build do Vite)
  // scripts.converteai.net     → player da Vturb
  // images.converteai.net      → thumbnails da Vturb
  // 'unsafe-inline'            → necessário para o inline <script> do window.__DYNAMIC_DATA__
  secureHeaders.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://scripts.converteai.net",
      "img-src 'self' data: https://images.converteai.net",
      "media-src 'self' https://scripts.converteai.net https://images.converteai.net",
      "connect-src 'self' https://scripts.converteai.net",
      "frame-src https://scripts.converteai.net",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ")
  );

  return new Response(transformedResponse.body, {
    status: transformedResponse.status,
    statusText: transformedResponse.statusText,
    headers: secureHeaders,
  });
};
