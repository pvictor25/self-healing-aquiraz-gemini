/* ==========================================================================
   CONTEUDO E GERENCIAMENTO DA ABA DE TUTORIAIS
   ========================================================================== */
const tutorialTopics = [
  {
    id: 1,
    tag: "Fundamentos do Projeto",
    title: "1. Visão Geral da SE Aquiraz e Self-Healing",
    subtitle: "Topologia da subestação, barramentos de 69 kV e 13,8 kV, alimentadores radiais e socorros interligados.",
    content: `
      <h3>1.1 Contexto e Localização do Estudo</h3>
      <p>A Subestação Aquiraz (SE AQZ 69/13,8 kV) constitui um ponto nodal estratégico para o fornecimento de energia elétrica à região metropolitana e litorânea de Aquiraz no estado do Ceará. O sistema é suprido pela concessionária de transmissão (CHESF) através da Regional Aquiraz II em nível de tensão de 69 kV, sendo rebaixado para 13,8 kV para atendimento à distribuição primária urbana, comercial e rural.</p>

      <h3>1.2 Transformação e Barramentos</h3>
      <p>O setor de transformação de potência é composto por dois transformadores principais (<b>T1</b> e <b>T2</b>, fabricante CEMEC) com potência nominal de <b>10/12,5/15 MVA</b> cada (69/13,8 kV, 418/523/627 A, ligação DY1 - aterrado e impedância de 6,84%). A proteção de vão de transformação atua nos disjuntores de alta tensão (12T1 e 12T2) e nos disjuntores gerais de média tensão (<b>01Z1</b> e <b>01Z2</b>).</p>

      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Equipamento</th>
            <th>Tensão Primária / Secundária</th>
            <th>Potência Nominal</th>
            <th>Disjuntor MT / Alimentadores</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Transformador T1</td>
            <td>69 kV / 13,8 kV</td>
            <td>10/12,5/15 MVA</td>
            <td>01Z1 · Alimentadores 21I7 (AQ7) e 21I6 (AQ6)</td>
          </tr>
          <tr>
            <td>Transformador T2</td>
            <td>69 kV / 13,8 kV</td>
            <td>10/12,5/15 MVA</td>
            <td>01Z2 · Alimentadores 21I5 (AQ5) e 21I4 (AQ4)</td>
          </tr>
        </tbody>
      </table>

      <h3>1.3 Topologia dos 4 Alimentadores e 16 Trechos</h3>
      <p>A rede de distribuição inteligente é estruturada em 4 alimentadores radiais de 13,8 kV conectados a alimentadores vizinhos através de religadores de interligação normalmente abertos (NA), totalizando 16 trechos (T1 a T16):</p>
      <ul>
        <li><b>Alimentador 21I7 (AQ7):</b> Trechos T1 a T4 (CAA 266,8 MCM e Spacer 240 no T4). Possui os religadores de linha RS1 e RS3, interligando-se via <b>RL1</b> à SE Eusébio (<b>21S7</b>).</li>
        <li><b>Alimentador 21I6 (AQ6):</b> Trechos T5 a T7 (CAA 266,8 MCM). Possui o religador de linha RS2 e interliga-se via <b>RL2</b> à derivação T7 em encontro ao alimentador 21I5/SE ESB.</li>
        <li><b>Alimentador 21I5 (AQ5):</b> Trechos T8 a T11 (CAA 266,8 MCM, CAA 1/0 AWG e Spacer 240). Possui o religador de linha RS4 e o religador de interligação <b>RL3</b>, recebendo socorro via SE Eusébio (<b>21S1</b>).</li>
        <li><b>Alimentador 21I4 (AQ4):</b> Trechos T12 a T16 (CAA 266,8 MCM, Cobre nu 95 mm² e Spacer 240). Possui os religadores de linha RS5, RS6 e RS7, interligando-se via <b>RL4</b> à SE Água Fria (<b>21I2</b>).</li>
      </ul>

      <div class="tutorial-callout">
        <div class="tutorial-callout-title">Objetivo do Sistema de Recomposição Automática (SRA / Self-Healing):</div>
        Isolar o trecho sob falta permanente após o bloqueio da proteção e restabelecer o fornecimento aos blocos sãos a montante e a jusante por meio da comunicação IEC 61850 (GOOSE) entre os IEDs SEL 751 e as subestações vizinhas (SE ESB e SE AGF).
      </div>

      <h3>1.4 Referência Bibliográfica e Download do TCC Original</h3>
      <div class="tutorial-download-card">
        <div class="tutorial-callout-title">RODRIGUES, Mário Sérgio de Lima (UFC, Novembro de 2015)</div>
        <p class="tutorial-download-meta">
          <b>Título:</b> <i>Teste e validação das funções de proteção baseadas na norma IEC 61850 propostas para implantação no projeto piloto da rede de distribuição inteligente de Aquiraz.</i> Monografia (Graduação em Engenharia Elétrica), Departamento de Engenharia Elétrica, Universidade Federal do Ceará, Fortaleza, 2015.
        </p>
        <p class="tutorial-download-meta">
          Todos os dados do simulador (extensões reais dos 16 trechos, condutores, impedâncias em pu, correntes de curto-circuito, curvas IEC e ciclos 79 dos IEDs SEL 751, além dos ensaios de Seletividade Lógica, SRA e 50BF via GOOSE) foram extraídos diretamente deste trabalho.
        </p>
        <div class="tutorial-download-actions">
          <a href="assets/docs/TCC_MarioSergio_2015.pdf" download="TCC_MarioSergio_2015_Rodrigues.pdf" class="vsc-btn vsc-btn-primary tutorial-download-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Baixar TCC Original (PDF · 5,3 MB)
          </a>
          <a href="assets/docs/TCC_MarioSergio_2015.pdf" target="_blank" rel="noopener noreferrer" class="vsc-btn vsc-btn-secondary tutorial-download-btn">
            Abrir no Navegador
          </a>
        </div>
      </div>
    `
  },
  {
    id: 2,
    tag: "Automação da Distribuição",
    title: "2. Recomposição Automática (SRA / Self-Healing)",
    subtitle: "Ciclo sequencial de detecção, isolamento do trecho defeituoso e transferência automática de carga (SRA).",
    content: `
      <h3>2.1 O que é o SRA (Self-Healing)?</h3>
      <p>Na engenharia da distribuidora (COELCE) e no TCC de Rodrigues (2015), a recomposição automática da rede é denominada <b>SRA (Sistema de Recomposição Automática)</b>, também conhecida internacionalmente como <i>Self-Healing</i>. O esquema combina funções de proteção (50/51, 50N/51N, 79), Seletividade Lógica e mensagens GOOSE (IEC 61850) nos IEDs SEL 751.</p>

      <h3>2.2 Passo a Passo da Recomposição:</h3>
      <ol>
        <li><b>1. Detecção e Religamento (50/51 e 79):</b> O religador imediatamente a montante da falta atua e cumpre seu ciclo parametrizado (ex.: 1I+2T, 3I, 2I ou 1I). Persistindo o defeito, entra em bloqueio definitivo (<i>Lockout</i>).</li>
        <li><b>2. Isolamento da Falta:</b> Confirmada a falta permanente, o algoritmo comanda a abertura dos religadores de seccionamento que delimitam o trecho afetado.</li>
        <li><b>3. Restauração do Bloco a Montante:</b> Os trechos sãos entre a barra da subestação e a chave de isolamento de montante permanecem energizados ou são restabelecidos.</li>
        <li><b>4. Restauração do Bloco a Jusante (Interligação NA):</b> O religador de interligação normalmente aberto correspondente (RL1, RL2, RL3 ou RL4) é fechado, transferindo os trechos sãos a jusante para a subestação vizinha (SE ESB ou SE AGF).</li>
      </ol>

      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Alimentador</th>
            <th>Equipamentos da Cadeia</th>
            <th>Subestação de Socorro</th>
            <th>Religador NA (Interligação)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>21I7 (AQ7)</td>
            <td>21I7, RS1, RL1, RS3, 21S7</td>
            <td>SE ESB (Eusébio)</td>
            <td>RL1</td>
          </tr>
          <tr>
            <td>21I6 (AQ6)</td>
            <td>21I6, RS2, RL2</td>
            <td>SE ESB / Interlig. 21I5</td>
            <td>RL2</td>
          </tr>
          <tr>
            <td>21I5 (AQ5)</td>
            <td>21I5, RS4, RL3, 21S1</td>
            <td>SE ESB (Eusébio)</td>
            <td>RL3</td>
          </tr>
          <tr>
            <td>21I4 (AQ4)</td>
            <td>21I4, RS5, RS6, RL4, RS7, 21I2</td>
            <td>SE AGF (Água Fria)</td>
            <td>RL4</td>
          </tr>
        </tbody>
      </table>
    `
  },
  {
    id: 3,
    tag: "Estudos de Proteção (TCC)",
    title: "3. Proteções do TCC, ANSI 79, SL e 50BF",
    subtitle: "Parametrização dos IEDs SEL 751 (curvas IEC MI/NI), ciclos de religamento 79, seletividade lógica e falha de disjuntor (50BF).",
    content: `
      <h3>3.1 Parametrização Real nos IEDs SEL 751</h3>
      <p>No Trabalho de Conclusão de Curso (Rodrigues, 2015, Capítulo 4, Tabela 4.13), a proteção dos alimentadores e da barra MT foi ajustada conforme os critérios da COELCE em IEDs <b>SEL 751</b>:</p>
      <ul>
        <li><b>Funções 50 / 50N (Instantâneo de Fase e Neutro):</b> Atuação em tempo definido para faltas de elevada intensidade dentro da zona protegida (temporização de 100 ms nos religadores de SE e 10 a 50 ms nos religadores de linha).</li>
        <li><b>Funções 51 / 51N (Temporizado de Fase e Neutro):</b> Curva <b>IEC Muito Inversa (MI)</b> nos religadores de alimentador e linha, e curva <b>IEC Normalmente Inversa (NI)</b> na proteção geral de barramento (<b>01Z1/01Z2</b>).</li>
        <li><b>Seletividade Lógica (SL) via GOOSE:</b> O IED a jusante sensibilizado envia sinal GOOSE de bloqueio para o IED a montante retardar sua atuação instantânea/temporizada, garantindo seletividade sem elevar os tempos de coordenação.</li>
        <li><b>Falha de Disjuntor (50BF):</b> Caso o disjuntor comandado não abra após a temporização <code>BFD = 200 ms</code> (com monitoramento de corrente remanescente <code>50BFP</code> e contato auxiliar <code>52ABF = Y</code>), o IED envia mensagem GOOSE <code>Trip_50BF</code> (<code>BFT</code>) para Trip remoto (<code>REMTRIP</code>) da retaguarda a montante.</li>
      </ul>

      <h3>3.2 Ciclos de Religamento Automático (Função 79 e Tempos Mortos 79OI)</h3>
      <p>Conforme as Tabelas 4.11, 4.12 e 4.13 do TCC, os religadores de subestação adotam o ciclo <code>1I+2T</code> (4 aberturas), enquanto os religadores de linha reduzem progressivamente o número de disparos até o bloqueio definitivo (<i>Lockout</i>):</p>
      <ul>
        <li><b>Religadores da SE (21I7, 21I6, 21I5, 21I4, 21S7, 21S1, 21I2):</b> Ciclo <code>1I+2T</code> (1 instantânea + 3 temporizadas, sendo 3 religamentos) com tempo morto <code>79OI = 10,0 s</code>.</li>
        <li><b>RS1, RS2, RS4, RS5 (e RS7 na planilha):</b> Ciclo <code>3I</code> com tempo morto <code>79OI = 11,0 s</code>.</li>
        <li><b>RS6, RL1, RL2 e RL3 (Grupo 2):</b> Ciclo <code>2I</code> com tempo morto <code>79OI = 12,0 s</code>.</li>
        <li><b>RS3, RL3 (Grupo 1), RL4 (e RS7 na Tab. 4.12):</b> Ciclo <code>1I</code> (disparo único sem religamento, tempo morto de referência <code>13,0 s</code>).</li>
      </ul>

      <div class="tutorial-callout">
        <div class="tutorial-callout-title">Modos Didático e Tempo Real:</div>
        Como os tempos mortos reais somam de 10 s a 30+ s por ensaio completo, o <b>Modo Didático</b> equilibra a duração visual preservando os valores físicos reais na tela, enquanto o <b>Modo Tempo Real</b> reproduz as temporizações exatas de cada etapa.
      </div>
    `
  },
  {
    id: 4,
    tag: "Simulação Interativa",
    title: "4. Modo Inserção Manual de Faltas",
    subtitle: "Como aplicar curtos-circuitos em qualquer ponto de um trecho e comparar os tipos de defeito (3F, 2F, FT e FTm).",
    content: `
      <h3>4.1 Operando a Inserção Manual</h3>
      <ol>
        <li>No menu superior com abas, clique na aba <b>"Inserção Manual"</b>.</li>
        <li>Clique no botão <b>"Inserir Falta"</b> (o cursor sobre o diagrama mudará para mira cruzada) e clique sobre qualquer ponto do trecho desejado (T1 a T16).</li>
        <li>Arraste o símbolo da falta diretamente ao longo da linha ou utilize o controle lateral em <b>%</b> ou <b>km</b> para ajustar a posição proporcional e recalcular as impedâncias e correntes de curto.</li>
        <li>Na aba <b>Inserção Manual</b>, a simulação avalia estritamente as <b>curvas de atuação</b> dos equipamentos realmente energizados, sem Seletividade Lógica nem Self-Healing (SRA).</li>
        <li>Para desativar o modo de inserção a qualquer momento, pressione <b>Esc</b> ou clique novamente no botão "Inserir Falta".</li>
      </ol>

      <h3>4.2 Tipos de Curto-Circuito Disponíveis</h3>
      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Tipo de Falta</th>
            <th>Denominação</th>
            <th>Característica e Comportamento</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>3F</td>
            <td>Trifásico Simétrico</td>
            <td>Falta mais severa em termos de magnitude de corrente. Envolve as três fases simultaneamente.</td>
          </tr>
          <tr>
            <td>2F</td>
            <td>Bifásico sem Terra</td>
            <td>Curto entre duas fases (A-B, B-C ou C-A). A corrente atinge aproximadamente 86,6% (√3/2) do valor trifásico correspondente.</td>
          </tr>
          <tr>
            <td>FT</td>
            <td>Fase-Terra Franco</td>
            <td>Curto fase-terra direto (RC = 0 &Omega;). Depende das impedâncias de sequência positiva e zero do sistema e dos trechos.</td>
          </tr>
          <tr>
            <td>FTm</td>
            <td>Fase-Terra Mínimo (RC = 100 &Omega;)</td>
            <td>Considera resistência de contato <b>RC = 100 &Omega;</b> entre o condutor e o solo (Tabela 4.7 do TCC), reduzindo drasticamente a corrente e exigindo sensibilidade das funções 51N.</td>
          </tr>
        </tbody>
      </table>

      <h3>4.3 Remoção de Faltas</h3>
      <p>Para retirar um curto-circuito previamente aplicado, você pode clicar no botão <b>"Remover Falta"</b> na aba Inserção Manual para limpar imediatamente a falta posicionada, utilizar o botão <b>Desfazer (Ctrl+Z)</b> na barra superior, ou clicar no botão <b>Restaurar Rede (seta circular)</b> ao lado do botão Stop.</p>
    `
  },
  {
    id: 5,
    tag: "Operação do Sistema",
    title: "5. Modo Manobra Manual de Disjuntores",
    subtitle: "Controle direto dos disjuntores e religadores para simulação de contingências e manobras programadas.",
    content: `
      <h3>5.1 Como Manobrar Equipamentos Manualmente</h3>
      <ol>
        <li>Na barra de abas, selecione <b>"Inserção Manual"</b>.</li>
        <li>Clique no botão <b>"Manobrar Disjuntores"</b>. O botão ficará destacado e o cursor se transformará em ponteiro de clique (<i>pointer</i>).</li>
        <li>Clique diretamente sobre o quadrado representativo de qualquer equipamento na rede:
          <ul>
            <li>Disjuntores gerais MT da SE Aquiraz (<b>01Z1</b>, <b>01Z2</b>) e chaves de alta tensão (<b>12T1</b>, <b>12T2</b>).</li>
            <li>Religadores das subestações (<b>21I7, 21I6, 21I5, 21I4</b> na SE AQZ; <b>21S7, 21S1</b> na SE ESB; <b>21I2</b> na SE AGF).</li>
            <li>Religadores de linha e interligação (<b>RS1 a RS7</b> e <b>RL1 a RL4</b>).</li>
          </ul>
        </li>
        <li>O equipamento alternará de estado imediatamente entre <b>Fechado (NF)</b> e <b>Aberto (NA)</b>.</li>
      </ol>

      <h3>5.2 Código de Cores dos Equipamentos e Linhas</h3>
      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Elemento / Cor</th>
            <th>Significado Operacional</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Quadrado Vermelho</td>
            <td>Chave / Disjuntor Fechado (NF - Conduzindo corrente).</td>
          </tr>
          <tr>
            <td>Quadrado Verde</td>
            <td>Chave / Disjuntor Aberto (NA - Circuito seccionado).</td>
          </tr>
          <tr>
            <td>Linha Escura Contínua</td>
            <td>Trecho energizado em condição normal de operação suprido pela SE AQZ.</td>
          </tr>
          <tr>
            <td>Linha Cinza Tracejada</td>
            <td>Trecho desenergizado (sem tensão / clientes interrompidos).</td>
          </tr>
          <tr>
            <td>Linha Vermelha Espessa</td>
            <td>Trecho com presença de corrente de curto-circuito ativa.</td>
          </tr>
          <tr>
            <td>Linha Azul Contínua</td>
            <td>Trecho recomposto com sucesso através de uma das subestações de socorro (SE ESB ou SE AGF).</td>
          </tr>
        </tbody>
      </table>
    `
  },
  {
    id: 6,
    tag: "Interface e Parâmetros",
    title: "6. Configurações e Parâmetros Técnicos",
    subtitle: "Ajuste de visibilidade de comprimentos e grade, exportação em alta resolução e preferências de contraste.",
    content: `
      <h3>6.1 Opções de Visualização da Rede</h3>
      <p>Na aba <b>"Configurações"</b>, você tem acesso rápido a opções visuais que auxiliam na análise dos dados da rede:</p>
      <ul>
        <li><b>Comprimentos (m):</b> Ativa ou desativa a exibição dos comprimentos exatos em metros sobre cada segmento de linha. Essas distâncias foram extraídas do cadastro georreferenciado da distribuidora e determinam diretamente as impedâncias de curto-circuito de cada trecho.</li>
        <li><b>Grade:</b> Alterna a visualização da malha pontilhada técnica no fundo do diagrama unifilar.</li>
      </ul>

      <h3>6.2 Ferramentas Gerais e Controles da Simulação</h3>
      <ul>
        <li><b>Desfazer e Refazer (Setas Curvas):</b> Permitem navegar historicamente por cada passo de manobra ou inserção de falta executado, compatíveis também com os atalhos de teclado <b>Ctrl+Z</b> e <b>Ctrl+Y</b>.</li>
        <li><b>Controles de Simulação (Play, Stop e Restaurar):</b> O botão verde de <b>Play/Pause</b> inicia e pausa a reprodução dos disparos e religamentos; o botão vermelho de <b>Stop</b> interrompe o ensaio e retorna ao instante pré-disparo mantendo a falta posicionada; e o botão azul de <b>Restaurar Rede (Seta Circular)</b> reseta completamente o simulador, cancelando qualquer ensaio e retornando todas as chaves e disjuntores ao estado normal de operação.</li>
        <li><b>Exportar PNG:</b> Gera instantaneamente uma imagem nítida em alta definição com fundo branco do diagrama unifilar, ideal para ilustrar trabalhos acadêmicos, laudos e apresentações técnicas.</li>
        <li><b>Alternância de Tema (Sol / Lua):</b> O interruptor deslizante no topo direito permite alternar suavemente entre o Tema Claro e o Tema Escuro, adaptando o contraste para qualquer condição de iluminação ambiente.</li>
      </ul>
    `
  }
];

const tutorialTopicsEn = [
  {
    id: 1,
    tag: "Project Fundamentals",
    title: "1. SE Aquiraz Overview & Self-Healing",
    subtitle: "Substation topology, 69 kV and 13.8 kV buses, radial feeders, and interconnected backup substations.",
    content: `
      <h3>1.1 Context and Study Location</h3>
      <p>The Aquiraz Substation (SE AQZ 69/13.8 kV) is a strategic nodal point supplying electricity to the metropolitan and coastal region of Aquiraz in Ceará, Brazil. Power is supplied by the transmission utility (CHESF) through Regional Aquiraz II at 69 kV and stepped down to 13.8 kV for primary urban, commercial, and rural distribution.</p>

      <h3>1.2 Power Transformers and Buses</h3>
      <p>Power transformation comprises two main transformers (<b>T1</b> and <b>T2</b>, CEMEC) rated <b>10/12.5/15 MVA</b> each (69/13.8 kV, 418/523/627 A, DY1 grounded, 6.84% impedance). Transformer bay protection acts on high-voltage breakers (12T1 and 12T2) and main medium-voltage breakers (<b>01Z1</b> and <b>01Z2</b>).</p>

      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Equipment</th>
            <th>Primary / Secondary Voltage</th>
            <th>Rated Power</th>
            <th>MV Breaker / Feeders</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Transformer T1</td>
            <td>69 kV / 13.8 kV</td>
            <td>10/12.5/15 MVA</td>
            <td>01Z1 · Feeders 21I7 (AQ7) and 21I6 (AQ6)</td>
          </tr>
          <tr>
            <td>Transformer T2</td>
            <td>69 kV / 13.8 kV</td>
            <td>10/12.5/15 MVA</td>
            <td>01Z2 · Feeders 21I5 (AQ5) and 21I4 (AQ4)</td>
          </tr>
        </tbody>
      </table>

      <h3>1.3 Topology of the 4 Feeders and 16 Sections</h3>
      <p>The smart distribution grid comprises 4 radial 13.8 kV feeders interconnected to adjacent feeders via normally open (NO) tie reclosers, totaling 16 line sections (T1 through T16):</p>
      <ul>
        <li><b>Feeder 21I7 (AQ7):</b> Sections T1 to T4 (CAA 266.8 MCM and Spacer 240 on T4). Includes line reclosers RS1 and RS3, tying via <b>RL1</b> to SE Eusébio (<b>21S7</b>).</li>
        <li><b>Feeder 21I6 (AQ6):</b> Sections T5 to T7 (CAA 266.8 MCM). Includes line recloser RS2 and ties via <b>RL2</b> to branch T7 meeting feeder 21I5/SE ESB.</li>
        <li><b>Feeder 21I5 (AQ5):</b> Sections T8 to T11 (CAA 266.8 MCM, CAA 1/0 AWG, and Spacer 240). Includes line recloser RS4 and tie recloser <b>RL3</b>, backed up by SE Eusébio (<b>21S1</b>).</li>
        <li><b>Feeder 21I4 (AQ4):</b> Sections T12 to T16 (CAA 266.8 MCM, 95 mm² bare copper, and Spacer 240). Includes line reclosers RS5, RS6, RS7, tying via <b>RL4</b> to SE Água Fria (<b>21I2</b>).</li>
      </ul>

      <div class="tutorial-callout">
        <div class="tutorial-callout-title">Automatic Restoration System (FLISR / Self-Healing) Goal:</div>
        Isolate the permanently faulted section after protection lockout and restore healthy upstream and downstream blocks via IEC 61850 (GOOSE) communication among SEL 751 IEDs and neighboring substations (SE ESB and SE AGF).
      </div>

      <h3>1.4 Bibliographic Reference &amp; Original Thesis Download</h3>
      <div class="tutorial-download-card">
        <div class="tutorial-callout-title">RODRIGUES, Mário Sérgio de Lima (UFC, November 2015)</div>
        <p class="tutorial-download-meta">
          <b>Title (in Portuguese):</b> <i>Teste e validação das funções de proteção baseadas na norma IEC 61850 propostas para implantação no projeto piloto da rede de distribuição inteligente de Aquiraz.</i> Undergraduate Thesis in Electrical Engineering, Federal University of Ceará (UFC), Fortaleza, Brazil, 2015.
        </p>
        <p class="tutorial-download-meta">
          All simulator parameters (exact section lengths for T1 to T16, conductors, per-unit impedances, short-circuit currents, IEC curves, SEL 751 cycle 79 settings, and Logical Selectivity, FLISR, and 50BF GOOSE tests) are sourced directly from this thesis.
        </p>
        <div class="tutorial-download-actions">
          <a href="assets/docs/TCC_MarioSergio_2015.pdf" download="TCC_MarioSergio_2015_Rodrigues.pdf" class="vsc-btn vsc-btn-primary tutorial-download-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Download Original Thesis (PDF · 5.3 MB)
          </a>
          <a href="assets/docs/TCC_MarioSergio_2015.pdf" target="_blank" rel="noopener noreferrer" class="vsc-btn vsc-btn-secondary tutorial-download-btn">
            Open in Browser
          </a>
        </div>
      </div>
    `
  },
  {
    id: 2,
    tag: "Distribution Automation",
    title: "2. Automatic Restoration (FLISR / Self-Healing)",
    subtitle: "Sequential detection cycle, faulted section isolation, and automatic load transfer (FLISR).",
    content: `
      <h3>2.1 What is FLISR (Self-Healing)?</h3>
      <p>In utility engineering (COELCE) and Rodrigues (2015), automatic network restoration is referred to as <b>SRA (Automatic Restoration System)</b>, known internationally as <b>FLISR / Self-Healing</b>. The scheme combines protection functions (50/51, 50N/51N, 79), Logical Selectivity, and GOOSE messaging (IEC 61850) on SEL 751 IEDs.</p>

      <h3>2.2 Step-by-Step Restoration:</h3>
      <ol>
        <li><b>1. Detection &amp; Reclosing (50/51 and 79):</b> The recloser immediately upstream of the fault trips and runs its parameterized cycle (e.g., 1I+2T, 3I, 2I, or 1I). If the fault persists, it enters permanent <i>Lockout</i>.</li>
        <li><b>2. Fault Isolation:</b> Once a permanent fault is confirmed, the algorithm opens the sectionalizing switches/reclosers bounding the faulted zone.</li>
        <li><b>3. Upstream Block Restoration:</b> Healthy sections between the substation bus and the upstream isolating switch remain energized or are restored.</li>
        <li><b>4. Downstream Block Restoration (NO Tie Switch):</b> The corresponding normally open tie recloser (RL1, RL2, RL3, or RL4) closes, transferring healthy downstream sections to the neighboring substation (SE ESB or SE AGF).</li>
      </ol>

      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Feeder</th>
            <th>Devices in Chain</th>
            <th>Backup Substation</th>
            <th>NO Tie Recloser</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>21I7 (AQ7)</td>
            <td>21I7, RS1, RL1, RS3, 21S7</td>
            <td>SE ESB (Eusébio)</td>
            <td>RL1</td>
          </tr>
          <tr>
            <td>21I6 (AQ6)</td>
            <td>21I6, RS2, RL2</td>
            <td>SE ESB / Tie 21I5</td>
            <td>RL2</td>
          </tr>
          <tr>
            <td>21I5 (AQ5)</td>
            <td>21I5, RS4, RL3, 21S1</td>
            <td>SE ESB (Eusébio)</td>
            <td>RL3</td>
          </tr>
          <tr>
            <td>21I4 (AQ4)</td>
            <td>21I4, RS5, RS6, RL4, RS7, 21I2</td>
            <td>SE AGF (Água Fria)</td>
            <td>RL4</td>
          </tr>
        </tbody>
      </table>
    `
  },
  {
    id: 3,
    tag: "Protection Studies (TCC)",
    title: "3. Protection, ANSI 79, SL & 50BF",
    subtitle: "SEL 751 IED settings (IEC VI/NI curves), ANSI 79 reclosing cycles, logical selectivity, and breaker failure (50BF).",
    content: `
      <h3>3.1 Real SEL 751 IED Parameterization</h3>
      <p>In the thesis (Rodrigues, 2015, Chapter 4, Table 4.13), feeder and MV bus protection was configured according to COELCE standards on <b>SEL 751</b> IEDs:</p>
      <ul>
        <li><b>50 / 50N Elements (Instantaneous Phase &amp; Ground):</b> Definite-time operation for high-current faults inside the protected zone (100 ms delay on substation reclosers and 10 to 50 ms on line reclosers).</li>
        <li><b>51 / 51N Elements (Inverse-Time Phase &amp; Ground):</b> <b>IEC Very Inverse (VI)</b> curve on feeder and line reclosers, and <b>IEC Standard/Normally Inverse (NI)</b> on main bus protection (<b>01Z1/01Z2</b>).</li>
        <li><b>Logical Selectivity (SL) via GOOSE:</b> The downstream sensitized IED sends a GOOSE blocking signal to delay the upstream IED's instantaneous/timed trip, preserving selectivity without raising coordination margins.</li>
        <li><b>Breaker Failure (50BF):</b> If the commanded breaker fails to open after <code>BFD = 200 ms</code> (monitoring residual current <code>50BFP</code> and auxiliary contact <code>52ABF = Y</code>), the IED sends GOOSE <code>Trip_50BF</code> (<code>BFT</code>) for remote upstream backup tripping (<code>REMTRIP</code>).</li>
      </ul>

      <h3>3.2 Automatic Reclosing Cycles (ANSI 79 &amp; 79OI Dead Times)</h3>
      <p>Per Tables 4.11, 4.12, and 4.13, substation reclosers follow a <code>1I+2T</code> cycle (4 trips), while line reclosers progressively reduce shots down to permanent <i>Lockout</i>:</p>
      <ul>
        <li><b>Substation Reclosers (21I7, 21I6, 21I5, 21I4, 21S7, 21S1, 21I2):</b> Cycle <code>1I+2T</code> (1 instantaneous + 3 timed = 3 recloses) with dead time <code>79OI = 10.0 s</code>.</li>
        <li><b>RS1, RS2, RS4, RS5 (and RS7 in sheet):</b> Cycle <code>3I</code> with dead time <code>79OI = 11.0 s</code>.</li>
        <li><b>RS6, RL1, RL2, and RL3 (Group 2):</b> Cycle <code>2I</code> with dead time <code>79OI = 12.0 s</code>.</li>
        <li><b>RS3, RL3 (Group 1), RL4 (and RS7 in Tab. 4.12):</b> Cycle <code>1I</code> (single trip without reclosing, reference dead time <code>13.0 s</code>).</li>
      </ul>

      <div class="tutorial-callout">
        <div class="tutorial-callout-title">Didactic &amp; Real-Time Modes:</div>
        Because physical dead times add up to 10 s to 30+ s per full test, <b>Didactic Mode</b> balances visual animation duration while keeping real physical values on screen, whereas <b>Real-Time Mode</b> reproduces exact step durations.
      </div>
    `
  },
  {
    id: 4,
    tag: "Interactive Simulation",
    title: "4. Manual Fault Insertion Mode",
    subtitle: "How to place faults at any point along a section and compare fault types (3F, 2F, FT, and FTm).",
    content: `
      <h3>4.1 Operating Manual Fault Insertion</h3>
      <ol>
        <li>In the top ribbon bar, select the <b>"Manual Faults"</b> tab.</li>
        <li>Click <b>"Insert Fault"</b>, pick the fault type (Three-Phase, Phase-to-Phase, Line-to-Ground, or Min. Line-to-Ground), then click any line section (T1 to T16) on the diagram.</li>
        <li>Drag the lightning bolt directly along the line or use the side slider in <b>%</b> or <b>km</b> to adjust proportional distance and recalculate impedances and fault currents.</li>
        <li>In <b>Manual Faults</b> mode, simulation strictly evaluates the energized devices' <b>TCC operating curves</b> without Logical Selectivity or Self-Healing (FLISR).</li>
        <li>To exit insertion mode at any time, press <b>Esc</b> or click <b>"Insert Fault"</b> again.</li>
      </ol>

      <h3>4.2 Available Short-Circuit Types</h3>
      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Name</th>
            <th>Characteristics &amp; Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>3F</td>
            <td>Symmetrical Three-Phase</td>
            <td>Highest fault current magnitude; involves all three phases simultaneously.</td>
          </tr>
          <tr>
            <td>2F</td>
            <td>Phase-to-Phase</td>
            <td>Fault between two phases (A-B, B-C, or C-A); current reaches roughly 86.6% (√3/2) of 3F value.</td>
          </tr>
          <tr>
            <td>FT</td>
            <td>Solid Line-to-Ground</td>
            <td>Direct bolted phase-to-ground fault (Rc = 0 &Omega;), governed by positive and zero sequence impedances.</td>
          </tr>
          <tr>
            <td>FTm</td>
            <td>Min. Line-to-Ground (Rc = 100 &Omega;)</td>
            <td>Includes contact resistance <b>Rc = 100 &Omega;</b> to ground (Thesis Table 4.7), sharply lowering fault current and testing 51N sensitivity.</td>
          </tr>
        </tbody>
      </table>

      <h3>4.3 Clearing Faults</h3>
      <p>To remove a placed fault, click <b>"Clear Fault"</b> on the Manual Faults toolbar, use <b>Undo (Ctrl+Z)</b> in the header bar, or click <b>Reset Network</b> next to Stop.</p>
    `
  },
  {
    id: 5,
    tag: "System Operation",
    title: "5. Manual Breaker Operation Mode",
    subtitle: "Direct control of circuit breakers and reclosers for contingency studies and switching maneuvers.",
    content: `
      <h3>5.1 Manually Operating Equipment</h3>
      <ol>
        <li>Select the <b>"Manual Faults"</b> tab in the ribbon bar.</li>
        <li>Click <b>"Operate Breakers"</b>; the button stays highlighted and the cursor turns into a pointer over devices.</li>
        <li>Click directly on any switch/recloser square on the single-line diagram:
          <ul>
            <li>SE Aquiraz main MV breakers (<b>01Z1</b>, <b>01Z2</b>) and HV switches (<b>12T1</b>, <b>12T2</b>).</li>
            <li>Substation feeder reclosers (<b>21I7, 21I6, 21I5, 21I4</b> at SE AQZ; <b>21S7, 21S1</b> at SE ESB; <b>21I2</b> at SE AGF).</li>
            <li>Line and tie reclosers (<b>RS1 to RS7</b> and <b>RL1 to RL4</b>).</li>
          </ul>
        </li>
        <li>The device immediately toggles between <b>Closed (NC)</b> and <b>Open (NO)</b>.</li>
      </ol>

      <h3>5.2 Equipment and Line Color Code</h3>
      <table class="tutorial-table">
        <thead>
          <tr>
            <th>Element / Color</th>
            <th>Operational Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Red Square</td>
            <td>Closed Switch / Breaker (NC: carrying current).</td>
          </tr>
          <tr>
            <td>Green Square</td>
            <td>Open Switch / Breaker (NO: open circuit).</td>
          </tr>
          <tr>
            <td>Solid Dark Line</td>
            <td>Energized section in normal operation supplied by SE AQZ.</td>
          </tr>
          <tr>
            <td>Dashed Gray Line</td>
            <td>De-energized section (no voltage / unserved customers).</td>
          </tr>
          <tr>
            <td>Thick Red Line</td>
            <td>Section carrying active short-circuit fault current.</td>
          </tr>
          <tr>
            <td>Solid Blue Line</td>
            <td>Section successfully restored via backup substation (SE ESB or SE AGF).</td>
          </tr>
        </tbody>
      </table>
    `
  },
  {
    id: 6,
    tag: "Interface & Settings",
    title: "6. Settings & Technical Parameters",
    subtitle: "Configuring lengths, units (m/km), grid visibility, fonts, language, high-resolution export, and theme.",
    content: `
      <h3>6.1 Network Display Preferences</h3>
      <p>In the <b>"Settings"</b> tab, you can customize display and simulation options:</p>
      <ul>
        <li><b>Section Lengths &amp; Unit (m / km):</b> Toggles display of exact section distances extracted from utility GIS records and lets you switch between meters and kilometers.</li>
        <li><b>Diagram Grid &amp; Font Scaling:</b> Toggles the background reference grid and adjusts interface and diagram font scales.</li>
      </ul>

      <h3>6.2 General Tools and Simulation Controls</h3>
      <ul>
        <li><b>Undo / Redo:</b> Navigate step-by-step through switching operations and fault placements (shortcuts <b>Ctrl+Z</b> and <b>Ctrl+Y</b>).</li>
        <li><b>Simulation Controls (Play, Stop, Reset):</b> Green <b>Play/Pause</b> starts or pauses protection trips and reclosing; red <b>Stop</b> returns to pre-trip state while keeping the fault; blue <b>Reset</b> restores the entire grid to normal state.</li>
        <li><b>Export PNG:</b> Generates a crisp high-resolution PNG of the single-line diagram.</li>
        <li><b>Language (PT / EN) &amp; Theme (Sun / Moon):</b> Switch interface language and Light/Dark theme directly from the top bar or Settings.</li>
      </ul>
    `
  }
];

let currentTutorialId = 1;

function getTutorialTopicsList() {
  return (typeof isEn === 'function' && isEn()) ? tutorialTopicsEn : tutorialTopics;
}

function renderTutorialDropdownItems() {
  const list = getTutorialTopicsList();
  const menu = document.getElementById('tutorialDropdownMenu');
  if (!menu) return;
  menu.innerHTML = list.map((topic) => {
    const activeCls = topic.id === currentTutorialId ? ' active' : '';
    return `<button class="tutorial-dropdown-item${activeCls}" onclick="selectTutorialTopic(${topic.id})">${topic.title}</button>`;
  }).join('');
}

function toggleTutorialDropdown(e) {
  if (e) e.stopPropagation();
  const menu = document.getElementById('tutorialDropdownMenu');
  if (menu) {
    renderTutorialDropdownItems();
    menu.style.display = (menu.style.display === 'none' || menu.style.display === '') ? 'flex' : 'none';
  }
}

function selectTutorialTopic(id) {
  currentTutorialId = id;
  renderTutorialTopic(id);
  const menu = document.getElementById('tutorialDropdownMenu');
  if (menu) menu.style.display = 'none';
}

function navigateTutorial(direction) {
  const list = getTutorialTopicsList();
  let newId = currentTutorialId + direction;
  if (newId < 1) newId = 1;
  if (newId > list.length) newId = list.length;
  if (newId !== currentTutorialId) {
    selectTutorialTopic(newId);
  }
}

function renderTutorialTopic(id) {
  const list = getTutorialTopicsList();
  const topic = list.find(t => t.id === id);
  if (!topic) return;

  const tagEl = document.getElementById('tutorialTopicTag');
  const titleEl = document.getElementById('tutorialTitle');
  const subtitleEl = document.getElementById('tutorialSubtitle');
  const bodyEl = document.getElementById('tutorialBody');
  const currentTitleEl = document.getElementById('currentTutorialTitle');
  const navIndicatorEl = document.getElementById('tutorialNavIndicator');
  const btnPrev = document.getElementById('btnPrevTopic');
  const btnNext = document.getElementById('btnNextTopic');
  const btnNavPrev = document.getElementById('btnNavPrev');
  const btnNavNext = document.getElementById('btnNavNext');

  if (tagEl) tagEl.textContent = topic.tag;
  if (titleEl) titleEl.textContent = topic.title;
  if (subtitleEl) subtitleEl.textContent = topic.subtitle;
  if (bodyEl) bodyEl.innerHTML = topic.content;
  if (currentTitleEl) currentTitleEl.textContent = topic.title;
  if (navIndicatorEl) {
    navIndicatorEl.textContent = (typeof isEn === 'function' && isEn())
      ? `Topic ${topic.id} of ${list.length}`
      : `Tópico ${topic.id} de ${list.length}`;
  }

  if (btnPrev) btnPrev.disabled = (topic.id === 1);
  if (btnNext) btnNext.disabled = (topic.id === list.length);
  if (btnNavPrev) btnNavPrev.disabled = (topic.id === 1);
  if (btnNavNext) btnNavNext.disabled = (topic.id === list.length);

  renderTutorialDropdownItems();
  if (typeof renderTutorialTourLauncher === 'function') {
    renderTutorialTourLauncher(topic.id);
  }

  const ws = document.getElementById('tutorialWorkspace');
  if (ws) ws.scrollTop = 0;
}

