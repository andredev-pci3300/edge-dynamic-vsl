import React from "react";
import { VturbPlayer } from "./components/VturbPlayer";

// Dados de fallback para desenvolvimento local direto via Vite (npm run dev)
// Quando rodando no Cloudflare Pages, esses dados são injetados pelo Worker no objeto window.__DYNAMIC_DATA__
const fallbackData = {
  pageTitle: "Como faturar com Marketing Digital em 2026",
  headline: "O método simples para iniciar no mercado digital e faturar seus primeiros R$ 5.000 de forma 100% orgânica",
  subheadline: "Assista à apresentação técnica gratuita abaixo e veja como configurar sua estrutura na nuvem ainda hoje.",
  vturbVideoId: "66144e54de569f000b59b589",
  vturbAccountId: "a800cbde-97e3-4de7-9154-7cf6b1be2f06"
};

// Lê a injeção síncrona feita pelo HTMLRewriter no Edge
const data = window.__DYNAMIC_DATA__ || fallbackData;

const App: React.FC = () => {
  // Captura as UTMs da URL atual para propagar no botão de checkout/conversão
  const getCheckoutUrl = () => {
    const params = new URLSearchParams(window.location.search);
    // Adiciona parâmetros adicionais se necessário, propagando a campanha original
    const utmCampaign = params.get("utm_campaign") || "organico";
    const utmSource = params.get("utm_source") || "vsl_page";
    
    // checkout fictício da Kiwify/Hotmart/etc.
    return `https://pay.hotmart.com/XYZ12345?utm_campaign=${encodeURIComponent(utmCampaign)}&utm_source=${encodeURIComponent(utmSource)}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-purple-600 selection:text-white">
      {/* Barra de Alerta Premium Superior */}
      <div className="w-full bg-gradient-to-r from-purple-900/60 via-indigo-900/60 to-purple-900/60 border-b border-purple-500/20 py-2.5 px-4 text-center">
        <p className="text-xs md:text-sm font-semibold tracking-wide text-purple-200 animate-pulse flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-500 inline-block animate-ping"></span>
          APRESENTAÇÃO EXCLUSIVA DISPONÍVEL POR TEMPO LIMITADO
        </p>
      </div>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-5xl mx-auto px-4 py-8 md:py-16 flex flex-col items-center justify-center gap-8 md:gap-12 w-full">
        {/* Header/Logotipo Falso para dar autoridade */}
        <div className="flex items-center gap-2 border border-slate-800 bg-slate-900/40 px-4 py-1.5 rounded-full text-xs font-medium text-slate-400 tracking-wider uppercase">
          🛡️ Servidor Edge Seguro (Cloudflare)
        </div>

        {/* Headline Section */}
        <div className="text-center space-y-4 max-w-4xl">
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-purple-400">
            {data.headline}
          </h1>
          <p className="text-base md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed font-light">
            {data.subheadline}
          </p>
        </div>

        {/* VSL Player Container */}
        <section className="w-full relative py-2">
          {/* Efeito Glow atrás do Player para dar profundidade visual */}
          <div className="absolute inset-0 max-w-4xl mx-auto bg-purple-600/10 blur-3xl rounded-full pointer-events-none -z-10" />
          
          <VturbPlayer 
            videoId={data.vturbVideoId} 
            accountId={data.vturbAccountId} 
          />
        </section>

        {/* Call to Action Section (Micro-animações / Hover) */}
        <section className="w-full max-w-md mx-auto text-center space-y-4 mt-2">
          <a
            href={getCheckoutUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex items-center justify-center w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-bold py-4.5 px-8 rounded-2xl shadow-xl shadow-green-950/20 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            {/* Efeito de Reflexo no Botão */}
            <span className="absolute inset-0 w-full h-full rounded-2xl bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            
            <div className="flex flex-col items-center">
              <span className="text-lg md:text-xl tracking-wide uppercase font-black">
                Quero Iniciar Agora
              </span>
              <span className="text-xs font-normal text-green-100 opacity-90 group-hover:opacity-100">
                Acesso imediato e seguro
              </span>
            </div>
          </a>

          {/* Selos de Segurança e Informações do Checkout */}
          <div className="flex justify-center items-center gap-6 text-[10px] md:text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1">🔒 Compra Segura</span>
            <span className="flex items-center gap-1">⚡ Acesso Imediato</span>
            <span className="flex items-center gap-1">🤝 Satisfação Garantida</span>
          </div>
        </section>
      </main>

      {/* Footer Institucional de Conversão (Políticas de Privacidade) */}
      <footer className="w-full border-t border-slate-900 bg-slate-950 py-8 px-4 text-center mt-12 text-xs text-slate-600 space-y-4">
        <p className="max-w-2xl mx-auto">
          Este site não tem fins de representar nenhuma plataforma citada. Quaisquer marcas, marcas registradas e nomes comerciais pertencem aos seus respectivos proprietários.
        </p>
        <div className="flex justify-center gap-4 font-semibold text-slate-500">
          <a href="#" className="hover:text-slate-400 transition-colors">Termos de Uso</a>
          <span>•</span>
          <a href="#" className="hover:text-slate-400 transition-colors">Políticas de Privacidade</a>
          <span>•</span>
          <a href="#" className="hover:text-slate-400 transition-colors">Contato</a>
        </div>
        <p className="font-light">
          © {new Date().getFullYear()} edge-dynamic-vsl. Todos os direitos reservados.
        </p>
      </footer>
    </div>
  );
};

export default App;
