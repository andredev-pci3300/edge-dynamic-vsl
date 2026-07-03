interface Env {
  VSL_KV: KVNamespace;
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

  // Recupera o parâmetro da UTM
  const utmCampaign = url.searchParams.get("utm_campaign") || "";

  // Estrutura de dados padrão (Fallback)
  const fallbackData = {
    pageTitle: "Como faturar com Marketing Digital em 2026",
    headline: "O método simples para iniciar no mercado digital e faturar seus primeiros R$ 5.000 de forma 100% orgânica",
    subheadline: "Assista à apresentação técnica gratuita abaixo e veja como configurar sua estrutura na nuvem ainda hoje.",
    vturbVideoId: "66144e54de569f000b59b589", // Exemplo padrão do Vturb
    vturbAccountId: "a800cbde-97e3-4de7-9154-7cf6b1be2f06" // Conta fictícia/exemplo do Vturb
  };

  let dynamicData = { ...fallbackData };

  // Se houver uma UTM, tenta recuperar do Cloudflare KV
  if (utmCampaign) {
    try {
      const kvValue = await env.VSL_KV.get(utmCampaign);
      if (kvValue) {
        const parsed = JSON.parse(kvValue);
        dynamicData = {
          pageTitle: parsed.pageTitle || fallbackData.pageTitle,
          headline: parsed.headline || fallbackData.headline,
          subheadline: parsed.subheadline || fallbackData.subheadline,
          vturbVideoId: parsed.vturbVideoId || fallbackData.vturbVideoId,
          vturbAccountId: parsed.vturbAccountId || fallbackData.vturbAccountId,
        };
      }
    } catch (error) {
      console.error("Erro ao obter dados do KV para chave:", utmCampaign, error);
      // Mantém o fallback caso ocorra erro na rede ou parse JSON
    }
  }

  // Utiliza a API HTMLRewriter da Cloudflare para modificar o HTML em streaming na borda
  const rewriter = new HTMLRewriter()
    // Atualiza a tag <title>
    .on("title", {
      element(element) {
        element.setInnerContent(dynamicData.pageTitle);
      },
    })
    // Atualiza metatags de SEO para compartilhamento social (Facebook/OpenGraph) e indexadores
    .on("meta[name='description']", {
      element(element) {
        element.setAttribute("content", dynamicData.subheadline);
      },
    })
    .on("meta[property='og:title']", {
      element(element) {
        element.setAttribute("content", dynamicData.pageTitle);
      },
    })
    .on("meta[property='og:description']", {
      element(element) {
        element.setAttribute("content", dynamicData.subheadline);
      },
    })
    // Injeta a tag script com o objeto de dados globais na janela (window.__DYNAMIC_DATA__)
    // Permitindo hidratação instantânea sem requisições client-side adicionais
    .on("head", {
      element(element) {
        element.append(
          `<script id="dynamic-data">window.__DYNAMIC_DATA__ = ${JSON.stringify(dynamicData)};</script>`,
          { html: true }
        );
      },
    });

  // Retorna a resposta HTML reescrita
  return rewriter.transform(response);
};
