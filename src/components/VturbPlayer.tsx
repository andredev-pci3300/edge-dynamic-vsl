import React, { useEffect, useState } from "react";

// Regex de validação dos IDs da Vturb antes de injetar no DOM
// vturbVideoId: string hexadecimal de 24 chars (MongoDB ObjectId)
const VTURB_VIDEO_ID_REGEX = /^[a-f0-9]{24}$/i;
// vturbAccountId: UUID v4 padrão
const VTURB_ACCOUNT_ID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface VturbPlayerProps {
  videoId: string;
  accountId: string;
}

export const VturbPlayer: React.FC<VturbPlayerProps> = ({ videoId, accountId }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isValidInput, setIsValidInput] = useState(false);

  useEffect(() => {
    // Valida o formato dos IDs antes de qualquer manipulação do DOM
    // Previne injeção de URLs malformadas ou arbitrárias caso o window.__DYNAMIC_DATA__ seja adulterado
    const validVideo = VTURB_VIDEO_ID_REGEX.test(videoId);
    const validAccount = VTURB_ACCOUNT_ID_REGEX.test(accountId);

    if (!validVideo || !validAccount) {
      console.warn("[VturbPlayer] ID de vídeo ou conta inválido. Player não será carregado.");
      setIsValidInput(false);
      return;
    }

    setIsValidInput(true);
    setIsLoaded(false);

    // Identificador único do script
    const scriptId = `scr_${videoId}`;
    const existingScript = document.getElementById(scriptId);

    // Remove script antigo se já existir para evitar conflitos na troca de UTM/vídeo
    if (existingScript) {
      existingScript.remove();
    }

    // Constrói a URL do script com os IDs já validados por regex
    const scriptSrc = `https://scripts.converteai.net/${accountId}/players/${videoId}/player.js`;

    // Criação dinâmica da tag script do player Vturb
    const script = document.createElement("script");
    script.id = scriptId;
    script.type = "text/javascript";
    script.src = scriptSrc;
    script.async = true;

    script.onload = () => {
      setIsLoaded(true);
    };

    script.onerror = () => {
      console.warn("[VturbPlayer] Falha ao carregar o script da Vturb.");
    };

    // Injeta na cabeça do documento para executar
    document.head.appendChild(script);

    // Cleanup ao desmontar ou ao mudar de vídeo
    return () => {
      const activeScript = document.getElementById(scriptId);
      if (activeScript) {
        activeScript.remove();
      }
    };
  }, [videoId, accountId]);

  // ID inválido: renderiza mensagem de erro neutra para o usuário
  if (!isValidInput) {
    return (
      <div className="relative w-full max-w-4xl mx-auto overflow-hidden rounded-2xl border border-red-900/40 bg-slate-900 flex items-center justify-center"
        style={{ paddingTop: "56.25%" }}>
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-xs text-slate-500">Vídeo temporariamente indisponível.</p>
        </div>
      </div>
    );
  }

  // URL de thumbnail — segura pois os IDs já foram validados via regex acima
  const thumbnailUrl = `https://images.converteai.net/${accountId}/players/${videoId}/thumbnail.jpg`;

  return (
    <div className="relative w-full max-w-4xl mx-auto overflow-hidden rounded-2xl border border-slate-800 shadow-2xl shadow-purple-950/20 bg-slate-900">
      {/* Wrapper Div exigido pela Vturb com a ID no padrão vid_VIDEOID e proporção 16:9 */}
      <div
        id={`vid_${videoId}`}
        style={{ position: "relative", width: "100%", padding: "56.25% 0 0 0" }}
        className="w-full"
      >
        {/* Placeholder estático para evitar CLS (Cumulative Layout Shift) */}
        {!isLoaded && (
          <div className="absolute inset-0 w-full h-full z-10 flex items-center justify-center bg-slate-950">
            <img
              id={`thumb_${videoId}`}
              src={thumbnailUrl}
              alt="Capa do Vídeo"
              style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }}
              className="opacity-50"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <div
              id={`backdrop_${videoId}`}
              style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
              className="backdrop-blur-sm bg-slate-950/30"
            />
            {/* Animação elegante de loading */}
            <div className="relative z-20 flex flex-col items-center gap-3">
              <div className="w-10 h-10 rounded-full border-3 border-purple-500 border-t-transparent animate-spin"></div>
              <p className="text-xs text-purple-300 font-medium tracking-wider uppercase">Preparando vídeo...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
