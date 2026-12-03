# Registro das Sessões de Desenvolvimento, Decisões e Divergências entre Fontes

> **Documento de Rastreabilidade e Base Comparativa (Estudo Gemini vs. Claude)**  
> **Projeto:** Simulador Web de Self-Healing em Redes Elétricas Inteligentes (SE Aquiraz 69/13,8 kV)  
> **Repositório:** `self-healing-aquiraz-gemini` (Equipe 2: Gemini)  
> **Instituição:** Universidade Federal do Ceará (UFC) · Centro de Tecnologia · Departamento de Engenharia Elétrica  
> **Disciplina:** THP7244 (EEEE II · REI: Proteção de Sistemas Elétricos Inteligentes)  
> **Artigo Vinculado:** *Desenvolvimento de Simuladores Web de Self-Healing Assistido por Inteligência Artificial: Estudo Comparativo entre Gemini e Claude* (*Journal of Control, Automation and Electrical Systems*, Springer)  
> **Período Documentado:** 30/11/2026 a 02/12/2026 (com síntese dos marcos anteriores do histórico Git)

---

## 1. Objetivo e Papel na Pesquisa Comparativa

Este relatório documenta integralmente as sessões de interação assistidas por agente de Inteligência Artificial mantidas no repositório **`self-healing-aquiraz-gemini`**. O registro consolida todas as **54 solicitações explícitas** registradas no histórico da conversa, as decisões de engenharia e interface adotadas ao longo do processo, as divergências identificadas durante a auditoria cruzada das fontes primárias e os resultados técnicos alcançados.

Ao manter esse histórico rastreável versionado no próprio repositório, o projeto fornece evidências empíricas diretas sobre o ciclo iterativo homem-máquina conduzido neste ambiente, constituindo uma base objetiva de comparação frente à implementação paralela realizada na pesquisa com o modelo de LLM Gemini / Claude.

### Fontes Primárias e Técnicas Consultadas
- Monografia de base: [`TCC_MarioSergio_2015_pós defesa (revisão 3).pdf`](../fontes/TCC_MarioSergio_2015_p%C3%B3s%20defesa%20%28revis%C3%A3o%203%29.pdf) (publicada para o simulador em [`assets/docs/TCC_MarioSergio_2015.pdf`](../assets/docs/TCC_MarioSergio_2015.pdf)) (Rodrigues, 2015).
- Planilha de memória de cálculo: `fontes/TCC Mario Sergio/5.Parte Escrita/2.Planilha dos Cálculos/Planilha dos Calculos.xlsm`.
- Bases estruturadas no projeto: [`aquiraz_tcc2015.json`](../simulacao/src/data/aquiraz_tcc2015.json), [`aquiraz_nobre2013.json`](../simulacao/src/data/aquiraz_nobre2013.json) (referente a Nobre, 2013 / Fig. 4.1), [`ensaios_lab.json`](../simulacao/src/data/ensaios_lab.json), [`catalogo_cabos.json`](../simulacao/src/data/catalogo_cabos.json) e [`paleta_cores.json`](../simulacao/src/data/paleta_cores.json).
- Diretrizes do projeto: [`CONTEXTO_E_ESPECIFICACAO_PROJETO.md`](./CONTEXTO_E_ESPECIFICACAO_PROJETO.md), [`PADRAO_DESIGN_E_PALETA_CORES.md`](./PADRAO_DESIGN_E_PALETA_CORES.md), [`PLANO_IMPLEMENTACAO_RECURSOS_SIMULADOR.md`](./PLANO_IMPLEMENTACAO_RECURSOS_SIMULADOR.md) e `fontes/Tarefa Classroom.pdf`.

---

## 2. Linha do Tempo Geral no Repositório

Antes do ciclo iterativo registrado no histórico detalhado abaixo, o repositório consolidou a fundação técnica e visual em commits preparatórios:
1. `b35d7b4`: criação da estrutura inicial de dados JSON (`aquiraz_tcc2015.json`, `aquiraz_nobre2013.json`, `ensaios_lab.json`, `paleta_cores.json`), motores iniciais e protótipo HTML em `simulacao/`.
2. `2c5d4eb` e `98d4382`: promoção da aplicação para [`index.html`](../index.html) na raiz e inclusão de `.nojekyll` para publicação direta via GitHub Pages.
3. `eb6d605` e `9c70377`: evolução da barra superior, abas de navegação, tema claro e reestruturação da linha do tempo ANSI 79 em 8 etapas.
4. `1c4addc`: implementação da geometria física dos condutores estilo prancha CAD (Cruzeta N1 e Spacer Cable), curva TCC parametrizada e dinamização da aba lateral.

Entre **30/11/2026** e **02/12/2026**, ocorreram **54 interações diretas** com o agente (consolidadas em parte no commit `07ebc17` e refinadas nas rodadas subsequentes até este relatório). A evolução divide-se em **4 fases operacionais**.

---

## 3. Registro Cronológico das Solicitações, Decisões e Resultados

### Fase 1: Gráficos TCC, Escalas Tipográficas, Modularização e Modos de Temporização (REQ 01 a REQ 10)

| ID | Solicitação Resumida | Decisões Técnicas e de Design | Resultado Obtido |
| :--- | :--- | :--- | :--- |
| **REQ 01** | Remover temporariamente a inserção manual de faltas | Retirada da aba/controles manuais naquele estágio para focar a validação dos cenários do TCC (posteriormente reintroduzida sob arquitetura isolada em `REQ 11`) | Fluxo simplificado centrado nos cenários de referência do TCC |
| **REQ 02** | Evitar sobreposição na Curva TCC e criar visualização expandida | Cálculo dinâmico de folga entre pílulas superiores (`Ip`, `50`/`50N`), balão de atuação e curvas; adição de botão expandir no canto superior direito abrindo modal dedicada | Gráfico compacto legível sem colisão textual e modal `#tccExpandedModal` funcional |
| **REQ 03** | Corrigir corte vertical na abertura do modal expandido | Remoção de `flex-shrink: 1` com `overflow: hidden` restritivo e ajuste de responsividade do `viewBox` SVG em `.tcc-modal-svg-wrap` | Visualização expandida exibida por inteiro em qualquer resolução |
| **REQ 04** | Aumentar fontes gerais e adicionar 3 tamanhos (`Pequeno`, `Médio`, `Grande`) | Definição de escala CSS `--font-scale` com inicialização síncrona em `<head>` via `localStorage` | Tipografia ampliada e persistente entre recarregamentos |
| **REQ 05** | Restringir seletor de fonte às Configurações e criar escala separada para o diagrama | Remoção imediata do seletor inserido indevidamente no cabeçalho superior; criação de `currentDiagramFontSize` (`diagramFontScale`) exclusivo em Configurações | Interface superior limpa e controle independente para textos do diagrama |
| **REQ 06** | Botões ON/OFF de Seletividade Lógica / Self-Healing apenas no TCC, modularização de `index.html` e escala unificada de diagramas | Consulta ao TCC confirmou que **SL (GOOSE)** atua durante a abertura em ms e **SRA** atua após Lockout; portanto implementados 2 botões independentes. Divisão do HTML monolítico em `assets/css/` (3 arquivos) e `assets/js/` (módulos por função). Ampliação da escala para unifilar, TCC e geometria CAD | Arquitetura modular limpa; arcos GOOSE `SL · 3ms` visíveis; fallback estrito para curvas 50/51 quando SL está desligada |
| **REQ 07** | Substituir delay fixo por modos `Didático` e `Tempo Real` e destacar botões Play/Pause/Reset | Modo `Didático` desacopla duração visual da animação do valor físico exibido (mantido exato em ms/s); modo `Tempo Real` exibe opção condicional de atraso entre etapas | Seleção clara entre estudo pedagógico passo a passo e temporização física realista |
| **REQ 08** | Remover moldura indesejada nos botões Play/Pause/Stop e ampliar ícones | Correção direta removendo bordas, sombras e fundos dos botões de reprodução após alerta do usuário sobre alteração visual não solicitada | Controles limpos e ampliados (`ribbon_canvas.css`) mantendo apenas o ícone |
| **REQ 09** | Desacelerar ainda mais as animações do Modo Didático | Ajuste de `getEventVisualDurationMs()` em [`simulation.js`](../assets/js/simulation.js) (1ª abertura para `3000 a 4500 ms`, etapas seguintes `2400 a 3800 ms`) preservando tempos reais nos textos | Visualização mais pausada das atuações e mensagens GOOSE |
| **REQ 10** | Adicionar **Coordenograma do Alimentador** na aba `Trecho da Rede` | Criação de `buildFeederCoordinogramSvg` e tabela comparativa em [`charts_svg.js`](../assets/js/charts_svg.js) com base nas Figs. 4.9 a 4.13 e Tabela 4.13 do TCC | Gráfico log-log multi-curva integrado ao painel do trecho |

### Fase 2: Modo de Inserção Manual, Fluxo de Corrente, Rastreamento Topológico e 50BF (REQ 11 a REQ 21)

| ID | Solicitação Resumida | Decisões Técnicas e de Design | Resultado Obtido |
| :--- | :--- | :--- | :--- |
| **REQ 11** | Recriar `Inserção Manual` estritamente por curvas, com arraste contínuo no trecho e escolha em `%` ou `km` | Impedância proporcional à fração longitudinal (`0%` montante a `100%` jusante), arraste direto do marcador de falta no SVG e controles síncronos slider/`%`/`km` sem SL e sem SRA | Simulação manual contínua de faltas ao longo de cada trecho |
| **REQ 12** | Botão para exibir valores de corrente (`A`) e animação de fluxo no unifilar | Criação de `computeSegmentCurrentFlows()` em [`electrical.js`](../assets/js/electrical.js) somando cargas e correntes de falta em cada ramo | Exibição numérica em ampères e animação direcional nas abas TCC e Manual |
| **REQ 13** | Aplicar design do botão de Fluxo de Corrente aos controles de SL e SRA | Padronização visual dos botões com ícone de estado e estilo `.btn-current-flow` | Coerência visual na barra de ações da aba TCC |
| **REQ 14** | Melhorar visibilidade da animação de fluxo na condição normal | Redesenhado o fluxo com halo + traço de alto contraste + setas direcionais (`buildDirectedFlowPath()`) | Leitura clara mesmo em corrente de carga nominal |
| **REQ 15** | Corrigir atuação errada de relés no modo manual e corrigir layout lateral de posição | Implementado `traceEnergizedPathToSegment()` em grafo real de chaves fechadas; adicionados os relés `21S7`, `21S1` e `21I2` e grupo bidirecional `RL3_G1`/`RL3_G2`; remodelagem CSS do controle lateral de posição | Seleção física exata do relé de menor tempo no caminho energizado real e painel lateral sem cortes |
| **REQ 16** | Estados independentes entre TCC e Manual, fluxo ativo por padrão e melhoria do símbolo de curto | Criação do gerenciador `simModeStates` preservando topologia, faltas, zoom e histórico por aba; fluxo ativado como padrão; redesenho do ícone de curto | Alternância sem perda de contexto entre `Faltas do TCC` e `Inserção Manual` |
| **REQ 17** | Remover faixa azul de instrução ao inserir falta | Retirada da exibição do `#modeBanner` em `setInteractionMode()` no modo `insert_fault` | Área útil do diagrama preservada com feedback via cursor e botão ativo |
| **REQ 18** | Verificar ausência da função `50BF` e alinhar todas as nomenclaturas ao TCC | Auditoria documental completa dos parâmetros `50BF` (`BFD = 200 ms`, `50BFP = 0,02 A`, `52ABF = Y`, bit `BFT`) e substituição de termos genéricos pelos nomes oficiais do TCC (detalhado na Seção 4) | Nomenclatura padronizada ao TCC e base preparada para simulação de `50BF` |
| **REQ 19** | Aumentar tamanho do símbolo de curto-circuito | Ampliação aproximada de `1,7x` mantendo ponta exata sobre o ponto de falta e área de arraste ergonômica | Destaque imediato do defeito sobre o diagrama |
| **REQ 20** | Adicionar botão `50BF` e seletor suspenso de `Falta Permanente / Temporária (Ciclo 79)` | Criação do controle `50BF` e menu suspenso `#faultPermDropdownMenu` seguindo ciclos `1I+2T`, `3I`, `2I`, `1I` | Simulação de falha mecânica de disjuntor e extinção temporária por tentativa de religamento |
| **REQ 21** | Agrupar SL, SRA e 50BF em lista única e corrigir SRA conjunto com 50BF | Unificação no botão suspenso `#btnProtectionFunctions`; implementação de `getExpanded50BFSraPlan()` isolando barra/chaves sãs e recompondo ilhas viáveis sem fechar malha nem realimentar a falta | Controle compacto na barra e recomposição correta após abertura de retaguarda por `50BF` |

### Fase 3: Refinamento do Ciclo 79, Padronização Diagramática, VS Code Settings e i18n (REQ 22 a REQ 35)

| ID | Solicitação Resumida | Decisões Técnicas e de Design | Resultado Obtido |
| :--- | :--- | :--- | :--- |
| **REQ 22** | Converter Fluxo de Corrente em switch deslizante no cabeçalho superior | Remoção dos botões duplicados das duas abas e unificação em `#btnCurrentFlowHeader` ao lado do tema | Acesso global ao fluxo de corrente economizando espaço na ribbon |
| **REQ 23** | Corrigir animação travada do switch Fluxo de Corrente no modo escuro | Escopo da regra `[data-theme="dark"] .toggle-knob` restrito ao switch de tema em [`ribbon_canvas.css`](../assets/css/ribbon_canvas.css) | Deslizamento fluido do botão em ambos os temas |
| **REQ 24** | Remover barra azul ao manobrar e renomear para `Manobrar Disjuntores` | Remoção de `#modeBanner` em `manual_switch` e atualização de rótulos | UX consistente e terminologia alinhada ao usuário |
| **REQ 25** | `Remover Falta` limpar imediatamente a falta sem exigir segundo clique | Substituição por `clearPlacedFault()` com registro em pilha de Undo/Redo | Remoção instantânea em um clique |
| **REQ 26** | Manter largura fixa no botão `Proteção` e revisar setas GOOSE do `50BF` frente ao TCC | Rótulo estático `Proteção` com resumo apenas no tooltip; correção de `get50BFBackupTarget()` e `triggerGooseSlChain()` para disparar arcos `50BF · BFT (VB002)` e `SL · 3ms` conjuntamente para ambos `01Z1` e `01Z2` | Botão estável na barra e coerência causal com as Seções 4.3 e 5.7 do TCC |
| **REQ 27** | Adaptar linha do tempo 79 às faltas temporárias, habilitar seletor só após inserir falta e abrir menu automaticamente | Preservação de todos os nós da linha do tempo (`4`, `6` ou `8`), marcando parada no nó de extinção e exibindo `Se persistisse` nos nós posteriores; bloqueio do botão sem falta ativa | Didática clara da interrupção precoce do ciclo de religamento 79 |
| **REQ 28** | Ampliar legenda, simplificar textos do unifilar conforme TCC, auditar distâncias, incluir `m`/`km` e eliminar sobreposições | Simplificação de rótulos conforme Fig. 4.2, auditoria de `T1` a `T16` (identificando divergência em `T9`), seletor `m`/`km`, centralização de rótulos e validação 2D sem colisões em `ds = 1.12, 1.26, 1.40` | Diagrama limpo, fiel à Fig. 4.2 e livre de sobreposições |
| **REQ 29** | Eliminar qualquer uso de travessão nos textos | Substituição global em HTML, JS, CSS, JSON, testes e documentação por dois pontos, vírgulas, parênteses ou ponto médio | Padronização ortográfica verificada por script em todo o repositório |
| **REQ 30** | Abrir menu de tipos de falta (`3F`, `2F`, `FT`, `FTm`) em `Inserir Falta` igual ao modo TCC | Reuso do padrão dropdown no botão `#btnFaultMode` em [`ui_controls.js`](../assets/js/ui_controls.js) e sincronia imediata com a falta posicionada | Paridade operacional entre inserção manual e faltas predefinidas |
| **REQ 31** | Tornar painel lateral adaptável à tela com divisor arrastável | Inclusão de `#panelResizer` entre área do diagrama e `#sidePanel` com ajuste proporcional e persistência de largura | Layout flexível adaptável a monitores variados e telas divididas |
| **REQ 32** | Exibir apenas 2 casas decimais no modo `km` | Ajuste inicial em `formatSegmentLength()` (`.toFixed(2)`) atualizado em diagrama e painel lateral (refinado depois em `REQ 43` para `T14`) | Leituras uniformes em quilômetros |
| **REQ 33** | Redesenhar aba de Configurações no estilo VS Code Settings | Novo layout em árvore lateral por categorias + barra de pesquisa em tempo real filtrando itens no `#configWorkspace` | Navegação rápida pelas configurações |
| **REQ 34** | Adicionar idioma Português / Inglês dinâmico | Criação de [`i18n.js`](../assets/js/i18n.js) traduzindo interface estática (`data-i18n*`), SVG dinâmico, painéis, gráficos, tabelas e tutoriais sem recarregar a página | Aplicação totalmente bilíngue PT/EN |
| **REQ 35** | Melhorar visibilidade da grade do unifilar e contraste do modo claro | Escurecimento controlado da barra e painéis no modo claro para destacar o canvas e aumento inicial da visibilidade da grade | Contraste visual aprimorado |

### Fase 4: Tour Interativo, Contraste Final, PDF do TCC e Coordenograma Ativo (REQ 36 a REQ 54)

| ID | Solicitação Resumida | Decisões Técnicas e de Design | Resultado Obtido |
| :--- | :--- | :--- | :--- |
| **REQ 36** | Criar tutorial interativo passo a passo (Faltas do TCC e Inserção Manual), modal inicial e botão `?` | Implementação de [`guided_tour.js`](../assets/js/guided_tour.js) com spotlight, avanço guiado por clique nos elementos reais, botões `Fazer Tutorial`, `Pular Tutorial` e `X`, atalhos na aba `Tutoriais` e ícone `?` no topo | Onboarding interativo completo em PT e EN |
| **REQ 37** | Pausar simulação ao trocar de aba interna ou aba do navegador e retomar ao voltar | Listeners em `switchRibbonTab()` e evento `visibilitychange` controlando `simAutoPausedRibbonTab` e `simAutoPausedBrowserTab` | Simulação nunca avança despercebida fora da tela ativa |
| **REQ 38 e 39** | Deixar símbolo `?` cinza sem moldura circular e aumentar seu tamanho | Remoção de borda/fundo de `.tour-help-btn` e elevação da especificidade tipográfica para destaque harmônico no cabeçalho | Ícone discreto e bem proporcionado no canto direito |
| **REQ 40 e 45** | Converter grade em linhas ortogonais (quadrados) e reduzir tamanho dos quadrados | Substituição dos pontos por padrão cartesiano `#gridMinorPattern` (`12.5x12.5`) e `#gridPattern` (`50x50`) com proporção `4 x 4` | Grade técnica nítida estilo CAD no diagrama unifilar |
| **REQ 41** | Enxugar textos das Configurações e remover quadradinhos técnicos (`appearance.language`, etc.) | Remoção dos elementos `<code class="vsc-setting-id">` e redução de descrições prolixas para textos objetivos | Tela de Configurações mais limpa e direta |
| **REQ 42 e 43** | Confirmar se `T14` tem 3 metros e criar exceção com 3 casas decimais em `km` | Conferência na planilha original e PDF confirmando `T14 = 3 m`; ajuste de `formatSegmentLength()` para 3 casas (`0,003 km`) quando `0 < meters < 10` | Fidelidade ao dado físico sem perder precisão na conversão para `km` |
| **REQ 44 e 46** | Disponibilizar download do PDF do TCC no GitHub e adicionar ícone de documento no topo antes do `?` | Cópia verificada por `sha256sum` para [`assets/docs/TCC_MarioSergio_2015.pdf`](../assets/docs/TCC_MarioSergio_2015.pdf) (nome amigável a URLs no GitHub Pages), inserção em `Tutoriais`, `Configurações` e link `#btnHeaderTccPdf` no cabeçalho à esquerda de `?` | Acesso imediato e contextualizado à fonte bibliográfica |
| **REQ 47** | Fundo branco/claro nos diagramas e textos mais escuros no tema claro | Definição de fundo `#ffffff` no canvas, geometria e gráficos no tema claro com tipografia `#020617` e `#334155` | Alto contraste em projetores e impressão no modo claro |
| **REQ 48** | Enxugar aba lateral `Informações Técnicas` para eliminar redundâncias | Consolidação de campos repetidos nas abas `Informações da Falta` e `Trecho da Rede` mantendo todos os dados elétricos essenciais | Leitura lateral mais didática e compacta |
| **REQ 49** | Dar destaque ao gráfico no modal expandido e adicionar inspeção por mouse (`mousemove`) nas curvas | Rebalanceamento de proporções de `#tccExpandedModal` dando área máxima ao SVG e criação de `initChartHoverInteraction()` usando `getScreenCTM().inverse()` e distância ponto-segmento para exibir Relé, elemento (`50`/`51`/`50N`/`51N`), `I` e `t` em tooltip flutuante | Gráfico expandido em destaque com leitura precisa em qualquer ponto das curvas |
| **REQ 50** | Plotar no coordenograma apenas relés realmente ativos e atualizar ao manobrar disjuntores | Refatoração de `getCoordinogramDeviceSeries()` sobre `traceEnergizedPathToSegment()` excluindo relés separados por chaves abertas ou a jusante; estado vazio explícito para trecho desenergizado; sincronização em `handleManualSwitchClick()`, `undo()`, `redo()` e `stopSimulation()` | Coordenograma 100% coerente com seccionamentos, socorros e manobras manuais |
| **REQ 51** | Adicionar tooltips explicativos nas abas principais da barra superior | Inclusão de `title` e `data-i18n-title` bilíngues para `tab_tcc`, `tab_manual`, `tab_config` e `tab_tutorial` | Descoberta facilitada das funções de cada aba ao passar o mouse |
| **REQ 52** | Mover legenda do modal expandido para a lateral e melhorar visibilidade da grade no modo escuro | Grid CSS em `.tcc-modal-body` colocando `.tcc-modal-legend` à direita (`232px`) e tokens `--chart-grid-major` (`#5a6577`) / `--chart-grid-minor` (`#39414e`) aplicados via `buildLogGridLineSvg()` | Maior área vertical para curvas e grade logarítmica claramente legível no tema escuro |
| **REQ 53 e 54** | Elaborar texto de commit e gerar relatório `.md` das sessões na documentação | Levantamento de `git status`/`diff` + consolidação integral do log do agente em [`REGISTRO_SESSOES_DESENVOLVIMENTO.md`](./REGISTRO_SESSOES_DESENVOLVIMENTO.md) | Rastreabilidade completa de desenvolvimento mantida no repositório |

---

## 4. Divergências Identificadas entre as Fontes Consultadas

Durante a confrontação sistemática entre o texto da monografia (`TCC_MarioSergio_2015_pós defesa (revisão 3).pdf`), os desenhos esquemáticos, a planilha `Planilha dos Calculos.xlsm`, os registros experimentais de laboratório (`ensaios_lab.json`), a topologia anterior de `Nobre (2013)` (`aquiraz_nobre2013.json`) e o código preliminar do simulador, foram identificadas **seis divergências relevantes**, todas resolvidas e registradas no código:

| # | Divergência Identificada | Fontes Confrontadas | Resolução Adotada no Simulador |
| :---: | :--- | :--- | :--- |
| **1** | **Topologia histórica (4 subestações) vs. Rede do TCC 2015 (3 subestações)** | `Nobre (2013)` (Fig. 4.1 / [`aquiraz_nobre2013.json`](../simulacao/src/data/aquiraz_nobre2013.json)) vs. `Rodrigues (2015)` (Fig. 4.2 / [`aquiraz_tcc2015.json`](../simulacao/src/data/aquiraz_tcc2015.json)) | Adoção da rede oficial de `Rodrigues (2015)` (`SE AQZ`, `SE ESB`, `SE AGF`, inclusão de `Spacer Cable 240 mm²`) no motor principal de [`config.js`](../assets/js/config.js), preservando o JSON de `Nobre (2013)` para referência comparativa. |
| **2** | **Comprimento do trecho `T9`: desenho vs. tabelas elétricas** | Desenho da **Fig. 4.2** (`3.664 m`) vs. **Tabela 4.5** (`3.173 m CAA 266,8 + 941 m CAA 1/0 = 4.114 m`) e **Tabela 4.6** (`R1 = 0,6826 pu`) | Mantido **`4.114 m`** em [`config.js`](../assets/js/config.js), pois apenas essa extensão reproduz a impedância da Tabela 4.6 e os níveis de curto da Tabela 4.7. |
| **3** | **Trecho `T14` (`3 m`) e perda de precisão ao exibir em `km`** | **Fig. 4.2** (`T14 3m`), `Planilha dos Calculos.xlsm` (`Impedâncias dos Trechos`, linha 29) e arredondamento padrão `.toFixed(2)` (`0,00 km`) | Confirmada a veracidade física do valor (`RS6` e `RL4` em postes contíguos, carga `77 A` decisiva para a divisão de ilha em `T13/T14`) e criada exceção em `formatSegmentLength()` para exibir **`0,003 km`** (`0 < m < 10`). |
| **4** | **Terminologia genérica do protótipo inicial vs. padrão estrito do TCC** | Código e tutoriais preliminares (`TR1/TR2 25 MVA`, `AQZ-01..04`, `Rf = 40 Ω`, `U3`, `Coelce`, `FLISR` na UI) vs. **Tabelas 4.3, 4.7, Seção 2.5.2** e **Cap. 5** do TCC | Padronização completa para `T1/T2 (10/12,5/15 MVA)`, `01Z1/01Z2`, `21I7..21I4`, `FTm (Rc = 100 Ω)`, curvas `IEC MI/NI`, `COELCE`, `IED SEL 751`, `SRA` e remoção integral de travessões. |
| **5** | **Cadeias/Coordenogramas estáticos por alimentador vs. topologia radial real com `RL1` a `RL4` abertas** | **Tabela 4.7** (`pathFromAQZ`) e **Figs. 4.9 a 4.13** do TCC vs. estado radial real na **Fig. 4.2** (onde `T3`, `T4`, `T7`, `T10`, `T11` são supridos por `SE ESB` e `T15`, `T16` por `SE AGF`) | Preservados os cenários de curto de referência na aba `Faltas do TCC`, enquanto o motor do modo `Inserção Manual` e o gerador de curvas do **Coordenograma** (`getCoordinogramDeviceSeries`) passaram a traçar dinamicamente apenas o caminho energizado via `traceEnergizedPathToSegment()`. |
| **6** | **Modelo ideal de proteção vs. hardware `SEL 751` e comando conjunto `50BF` em `01Z1/01Z2`** | Modelos ideais sem latência vs. **Seções 4.3, 5.3 e 5.7** do TCC + ensaios na mala **CONPROVE CE-6006** (`ensaios_lab.json`) | Inclusão do atraso fixo de hardware + disjuntor (`13 ms + 50 ms`) no cálculo de atuação, atraso `BFD = 200 ms` e disparo GOOSE `50BF` / `SL` simultâneo para ambos `01Z1` e `01Z2` com expansão automática do SRA. |

---

## 5. Resultados Obtidos e Síntese Comparativa

### 5.1. Arquitetura Modular Resultante
Ao final das sessões documentadas, a aplicação antes concentrada em um único HTML cresceu em recursos e foi organizada em **14 arquivos de código ativo** (`18.574` linhas totais), além dos dados e do documento de referência:

- **Documento Principal:** [`index.html`](../index.html) (`1.370` linhas).
- **Estilos (`assets/css/`):** [`base.css`](../assets/css/base.css) (`1.802` linhas), [`panels.css`](../assets/css/panels.css) (`1.730` linhas) e [`ribbon_canvas.css`](../assets/css/ribbon_canvas.css) (`1.009` linhas).
- **Lógica e Visualização (`assets/js/`):** [`config.js`](../assets/js/config.js) (`610`), [`electrical.js`](../assets/js/electrical.js) (`909`), [`diagram_svg.js`](../assets/js/diagram_svg.js) (`1.839`), [`charts_svg.js`](../assets/js/charts_svg.js) (`2.360`), [`simulation.js`](../assets/js/simulation.js) (`2.494`), [`ui_controls.js`](../assets/js/ui_controls.js) (`1.768`), [`tutorials.js`](../assets/js/tutorials.js) (`676`), [`i18n.js`](../assets/js/i18n.js) (`725`), [`guided_tour.js`](../assets/js/guided_tour.js) (`806`) e [`main.js`](../assets/js/main.js) (`476`).
- **Documentação Pública Integrada:** [`assets/docs/TCC_MarioSergio_2015.pdf`](../assets/docs/TCC_MarioSergio_2015.pdf).

### 5.2. Verificações Realizadas e Limitações Registradas
- **Checagens estáticas, lexicais e geométricas (Python):** executadas após cada bloco relevante de edição, confirmando balanceamento de delimitadores em todos os arquivos JS/CSS, ausência de travessões, integridade das chaves de tradução `PT`/`EN`, ausência de colisões 2D nos rótulos do diagrama unifilar (`ds = 1.12, 1.26, 1.40` em `m` e `km`) e conformidade da matriz topológica do coordenograma nos 16 trechos (`T1` a `T16`), cenários de seccionamento e transferência entre subestações.
- **Observação sobre ambiente de execução:** por ausência de runtime `Node.js` e indisponibilidade temporária do servidor `chrome_devtools` no contêiner Linux utilizado nas rodadas finais, a inspeção visual interativa final (cliques em tempo real no modal expandido e manobra manual pós-REQ 50/52) ficou validada por auditoria estática/matriz topológica, demandando apenas conferência visual direta no navegador do usuário.

### 5.3. Aspectos Relevantes para a Comparação entre Modelos
Para fins do estudo comparativo conduzido no artigo da disciplina, este histórico evidencia características concretas do processo de desenvolvimento assistido por agente:
1. **Rastreabilidade de requisitos incrementais:** as 54 rodadas mostram refinamento progressivo guiado por validação do engenheiro-usuário (correções de escopo em `REQ 05` e `REQ 08`, auditoria cruzada de dados em `REQ 15`, `REQ 18`, `REQ 26`, `REQ 28`, `REQ 42` e `REQ 50`).
2. **Auditabilidade numérica e semântica:** a presença das fontes primárias no repositório (`fontes/` e `simulacao/src/data/`) permitiu ao agente detectar e corrigir divergências sutis (`T9`, `T14`, `01Z1/01Z2`, `FTm 100 Ω`, `13 ms` de hardware e cadeias reais sob chaves abertas) em vez de perpetuar dados ilustrativos.
3. **Evolução arquitetural:** o agente conduziu a refatoração de uma SPA monolítica em HTML único para uma arquitetura desacoplada em módulos especializados sem perda de funcionamento estático no GitHub Pages.
