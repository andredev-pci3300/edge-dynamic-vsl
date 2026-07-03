# Edge Dynamic VSL

Plataforma de Landing Pages dinâmicas para operações de Direct Response (VSL) de alta conversão, operando 100% na borda (Edge) através de Cloudflare Pages, Cloudflare Functions e Cloudflare KV.

---

## 1. Visão Geral da Arquitetura

O grande problema de landing pages dinâmicas tradicionais é o **flicker** (layout shift) e o atraso de rede causado quando a aplicação faz uma chamada de API client-side no React para buscar os dados de copy após carregar a página. 

Este projeto resolve este problema interceptando a requisição HTML no Edge (através de Cloudflare Pages Functions) e injetando a copy diretamente no HTML antes que ele chegue ao navegador do usuário.

```
[Usuário] ──(UTM na URL)──> [Cloudflare Edge Function]
                                   │
                                   ├──> [Consulta KV pelo utm_campaign]
                                   │
                           [HTMLRewriter injeta JSON no head]
                                   │
                                   ▼
[Usuário] <───(HTML Completo sem CLS)───────┘
```

A tecnologia chave é a API **`HTMLRewriter`** da Cloudflare, que atua em tempo de streaming de forma extremamente rápida na borda, realizando substituições no HTML sem precisar fazer o parse completo da árvore DOM em memória. A copy do KV é injetada na variável global `window.__DYNAMIC_DATA__` e as metatags de SEO são atualizadas instantaneamente. Quando a aplicação React inicializa no navegador, ela lê `window.__DYNAMIC_DATA__` síncronamente, garantindo uma hidratação sem flicker e sem latência adicional.

---

## 2. O Problema de Negócio Resolvido

No mercado de Direct Response (Marketing Digital), testar múltiplos ângulos de vendas é o fator crítico para encontrar o "funil vencedor". O fluxo tradicional exige que o desenvolvedor duplique repositórios ou crie dezenas de arquivos estáticos apenas para mudar a headline, a subheadline e o ID do vídeo do player (VSL).

Com o **Edge Dynamic VSL**, a manutenção é 100% centralizada:
*   Apenas **um único repositório** e deploy ativo.
*   Novos ângulos de venda são criados apenas adicionando registros chave-valor no Cloudflare KV.
*   A equipe de mídia/tráfego gera as variações alterando apenas a UTM da campanha na URL (ex: `https://dominio.com/?utm_campaign=renda_extra` vs `https://dominio.com/?utm_campaign=liberdade_geografica`).

---

## 3. Modelo de Dados (KV)

Cada chave inserida no Cloudflare KV deve corresponder ao valor de um parâmetro `utm_campaign` e conter o seguinte esquema JSON:

```json
{
  "pageTitle": "Como faturar R$ 5.000/mês trabalhando de casa",
  "headline": "Descubra o Método Exclusivo para Faturar no Mercado Digital sem Aparecer",
  "subheadline": "Assista ao vídeo curto abaixo para entender como iniciar ainda hoje.",
  "vturbVideoId": "66144e54de569f000b59b589",
  "vturbAccountId": "a800cbde-97e3-4de7-9154-7cf6b1be2f06"
}
```

---

## 4. Guia de Implementação (Passo a Passo)

Siga os passos abaixo para preparar o ambiente de desenvolvimento local, simular o comportamento do Cloudflare KV e rodar a aplicação.

### Passo 1: Instalação das Dependências
Clone o projeto e instale as dependências executando:
```bash
npm install
```

### Passo 2: Configuração do wrangler.toml
O arquivo `wrangler.toml` já vem configurado por padrão. Certifique-se de que o binding para o KV está declarado:
```toml
name = "edge-dynamic-vsl"
pages_build_output_dir = "dist"

[[kv_namespaces]]
binding = "VSL_KV"
id = "d1b09b552b75432da84a51e60ad3df67"
```

### Passo 3: Popular o KV Localmente
Antes de subir o servidor local, precisamos popular nosso banco de dados KV local com os dados que queremos testar. Rode o seguinte comando para criar a chave de teste `renda_extra`:

#### No Windows (PowerShell):
```powershell
npx wrangler kv:key put --binding VSL_KV --local "renda_extra" '{\"pageTitle\":\"Renda Extra com Inteligência Artificial\",\"headline\":\"Como Usar IA para Criar Renda Extra sem Aparecer em 2026\",\"subheadline\":\"Assista à aula secreta abaixo e copie o processo exato para faturar seus primeiros R$ 5.000.\",\"vturbVideoId\":\"66144e54de569f000b59b589\",\"vturbAccountId\":\"a800cbde-97e3-4de7-9154-7cf6b1be2f06\"}'
```

#### No Linux/macOS (Bash):
```bash
npx wrangler kv:key put --binding VSL_KV --local "renda_extra" '{"pageTitle":"Renda Extra com Inteligência Artificial","headline":"Como Usar IA para Criar Renda Extra sem Aparecer em 2026","subheadline":"Assista à aula secreta abaixo e copie o processo exato para faturar seus primeiros R$ 5.000.","vturbVideoId":"66144e54de569f000b59b589","vturbAccountId":"a800cbde-97e3-4de7-9154-7cf6b1be2f06"}'
```

*(Opcional)* Crie outra chave para testar um ângulo alternativo (ex: `liberdade_geografica`):
```bash
npx wrangler kv:key put --binding VSL_KV --local "liberdade_geografica" '{"pageTitle":"Liberdade Geográfica Trabalhando Online","headline":"Conquiste a Liberdade de Trabalhar de Qualquer Lugar do Mundo","subheadline":"Assista ao vídeo e veja como criar sua estrutura nômade digital hoje mesmo.","vturbVideoId":"66144e54de569f000b59b589","vturbAccountId":"a800cbde-97e3-4de7-9154-7cf6b1be2f06"}'
```

### Passo 4: Compilação do Frontend React
Para o Cloudflare Pages simular a aplicação localmente, é necessário buildar os arquivos estáticos do frontend do React primeiro:
```bash
npm run build
```

### Passo 5: Inicializar o Servidor de Desenvolvimento da Cloudflare (Wrangler)
Para executar o roteador de Edge Functions localmente consumindo os arquivos estáticos do build e se comunicando com o KV local, rode:
```bash
npx wrangler pages dev dist --kv VSL_KV
```

O terminal exibirá o endereço IP e a porta local (normalmente `http://localhost:8788`).

---

## 5. Validação dos Testes

Abra o seu navegador e acesse as seguintes URLs para validar o comportamento dinâmico do Edge:

1.  **Acesso com a UTM cadastrada:**
    Acesse `http://localhost:8788/?utm_campaign=renda_extra`.
    *   **Resultado esperado:** O título da aba do navegador, a headline e a subheadline devem atualizar instantaneamente para a copy de Renda Extra.
2.  **Acesso com ângulo alternativo:**
    Acesse `http://localhost:8788/?utm_campaign=liberdade_geografica`.
    *   **Resultado esperado:** A página deve exibir o conteúdo direcionado para liberdade geográfica.
3.  **Acesso sem UTM ou UTM inexistente (Fallback):**
    Acesse `http://localhost:8788/` ou `http://localhost:8788/?utm_campaign=teste_invalido`.
    *   **Resultado esperado:** A página deve carregar sem erros, exibindo o conteúdo e player padrão (fallback) configurado na Function.
