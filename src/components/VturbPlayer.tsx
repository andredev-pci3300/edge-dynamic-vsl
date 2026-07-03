import React, { useEffect, useState } from "react";

interface VturbPlayerProps {
  videoId: string;
  accountId: string;
}

export const VturbPlayer: React.FC<VturbPlayerProps> = ({ videoId, accountId }) => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!videoId || !accountId) return;

    setIsLoaded(false);

    // Identificador único do script
    const scriptId = `scr_${videoId}`;
    const existingScript = document.getElementById(scriptId);

    // Remove script antigo se já existir para evitar conflitos na troca de UTM/vídeo
    if (existingScript) {
      existingScript.remove();
    }

    // Criação dinâmica da tag script do player Vturb
    const script = document.createElement("script");
    script.id = scriptId;
    script.type = "text/javascript";
    script.src = `https://scripts.converteai.net/${accountId}/players/${videoId}/player.js`;
    script.async = true;

    script.onload = () => {
      setIsLoaded(true);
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

  // URL padrão da imagem de capa (Thumbnail) hospedada pela Vturb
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
