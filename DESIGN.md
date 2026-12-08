# Design System — The Resistance ("Dupla Lealdade × Mesa de Operações")

## 1. Identidade & Atmosfera
O sistema visual funde duas atmosferas complementares sem recorrer a clichês genéricos: na **entrada (`index.html`) e revelação (`reveal.html`)**, adota o tom cinematográfico e secreto de **Dupla Lealdade** (inspirado em *landonorris.com*), onde camadas ocultas se revelam por contraste e tipografia dramática; na **preparação de mesa (`setup.html`), tabuleiro tático, Modo Mestre (`master.html`) e Multiplayer (`multiplayer.html`)**, assume a precisão utilitária da **Mesa de Operações** (inspirada em *scoutmotors.com*), guiada por filetes de `1px`, contadores monoespaçados e foco total na tomada de decisão.

O aplicativo suporta troca ao vivo entre dois universos visuais via `body[data-theme]`:
- **`fantasy` (Fantasia RPG):** ardósia abissal, pergaminho marfim, ouro nobre e carmim de dragão.
- **`classic` (Clássico Militar):** obsidiana quente de arquivo clandestino, papel pálido técnico, âmbar tático, verde-sinalizador e vermelho de sabotagem.

---

## 2. Tokens de Cor

### Tema `fantasy` (Padrão)
| Token CSS | Valor | Papel Semântico |
| :--- | :--- | :--- |
| `--bg-void` | `#0B0D12` | Fundo principal profundo (canvas / página) |
| `--bg-surface` | `#131720` | Superfície secundária (seções de manifesto, cards base) |
| `--bg-panel` | `#181E2A` | Painéis elevados, modais e barras HUD |
| `--bg-elevated` | `#202838` | Campos em foco e controles ativos |
| `--border-hairline` | `rgba(244, 240, 232, 0.14)` | Divisórias estruturais de `1px` |
| `--border-strong` | `rgba(201, 162, 91, 0.42)` | Realce ativo e contornos selecionados |
| `--text-primary` | `#F4F0E8` | Texto principal marfim (contraste ≥ 12:1) |
| `--text-muted` | `#9BA3B5` | Metadados, subtítulos e legendas (contraste ≥ 5.2:1) |
| `--accent-brand` | `#C9A25B` | Ouro pálido — CTAs principais, destaques e numeração editorial |
| `--accent-ally` | `#4E7A94` | Azul-safira contido — Resistência / Aliança |
| `--accent-spy` | `#9E2A2B` | Carmim escuro — Espiões / Sabotagem |
| `--accent-spy-bright` | `#D95F59` | Texto de alerta de espiões sobre fundos escuros |
| `--accent-ok` | `#3D8B6E` | Sucesso de missão / aprovação |
| `--accent-warn` | `#D98A3C` | Aviso de excesso de especiais ou rejeições críticas |

### Tema `classic` (Clássico Militar)
| Token CSS | Valor | Papel Semântico |
| :--- | :--- | :--- |
| `--bg-void` | `#11100E` | Obsidiana quente de sala de operações |
| `--bg-surface` | `#1C1A17` | Superfície de prancha tática |
| `--bg-panel` | `#24211D` | Painéis de comando e HUD |
| `--bg-elevated` | `#2E2A24` | Inputs e estados interativos elevados |
| `--border-hairline` | `rgba(237, 231, 220, 0.16)` | Filetes de `1px` |
| `--border-strong` | `rgba(201, 122, 62, 0.50)` | Realce âmbar operacional |
| `--text-primary` | `#EDE7DC` | Pergaminho técnico |
| `--text-muted` | `#9E9689` | Texto auxiliar de alta legibilidade |
| `--accent-brand` | `#C97A3E` | Âmbar operacional — filete bipartido, botões e índice ativo |
| `--accent-ally` | `#3D8B6E` | Verde-tático — Resistência |
| `--accent-spy` | `#B84A39` | Vermelho lacre — Espiões |
| `--accent-spy-bright` | `#E07A6B` | Rótulos de espiões em leitura rápida |
| `--accent-ok` | `#4A9E7D` | Confirmação de equipe/missão |
| `--accent-warn` | `#D68D3E` | Alertas táticos e atenção |

---

## 3. Tipografia
- **Display Hero & Títulos Dramáticos (`--font-display`):** `Syne` (700, 800) com `letter-spacing: -0.04em`, `line-height: 0.9` e `text-wrap: balance`.
- **Contraponto Editorial (`--font-serif`):** `Cormorant Garamond` (600, 700 itálico) para segundos termos dramáticos (`Lealdade.`) e numeração de lista (`01`–`03`).
- **Títulos Táticos & Configurador (`--font-tactical`):** `Space Grotesk` (500, 700) com `letter-spacing: -0.03em`.
- **HUD, Contadores & Códigos (`--font-mono`):** `IBM Plex Mono` (400, 500, 600) sempre com `font-variant-numeric: tabular-nums` para placares, efetivo (`5`–`10`), número de rodada e códigos de sala.
- **Corpo & Formulários (`--font-body`):** `Inter` (400, 500, 600), mínimo `14px`–`16px` no corpo principal para leitura confortável no celular.

---

## 4. Espaçamento, Cortes & Regras Anti-"Cara de IA"
- **Grid base:** múltiplos de `4px` e `8px`; largura máxima editorial `1280px`–`1360px` no hub/configurador e `920px` nos fluxos operacionais focados (`reveal`, `master`, `multiplayer`).
- **Geometria:** bordas retas/arquiteturais (`0px`–`2px`) separadas por divisórias de `1px`; cantos chanfrados via `clip-path: polygon(...)` nos selos confidenciais e badges de status.
- **Proibições estritas:** zero gradientes roxo/azul, zero glows neon decorativos, zero `card spam` com caixas iguais (substituído por lista editorial de 3 linhas na Home e pelo **Cylinder Carousel 3D** em `setup.html`).

---

## 5. Regras de Componentes, Motion & Acessibilidade
- **1 Efeito Pesado por Página (`web-visual-effects`):**
  - `index.html`: **Liquid Cursor Reveal** em WebGL1 (`js/liquid-hero.js`) específico por tema (Fantasia: Salão → Brasão Mesclado; Clássico: Emblema Mesclado → Mapa Tático) + barras `high-line-reveal` no scroll (`Lenis` + `GSAP ScrollTrigger`, com fallback nativo offline).
  - `setup.html`: **Zoom adaptativo** (`1.14 → 1.0`) no mapa + **Cylinder Carousel 3D** das 7 cartas especiais com arrasto, inércia e scroll scrub (fallback automático `scroll-snap` horizontal abaixo de `768px`).
  - Páginas operacionais (`reveal.html`, `multiplayer.html`, `master.html`): transições táticas pontuais (`TransitionFX`) sem animações contínuas infinitas.
- **Performance & Acessibilidade:**
  - Animar apenas `transform`, `opacity` e `clip-path`.
  - `@media (prefers-reduced-motion: reduce)` desativa Lenis, scrub 3D, animações contínuas e bloqueios de transição.
  - Nenhum `maximum-scale=1.0` ou `user-scalable=no`; `:focus-visible` obrigatório em todos os controles; checkboxes ocultos usam `.sr-only` em vez de `display: none`; alvos mínimos `44×44px` no toque.
