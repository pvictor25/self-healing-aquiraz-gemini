/* ==========================================================================
   SISTEMA DE INTERNACIONALIZACAO (PT-BR / EN)
   ========================================================================== */

const LANGUAGE_STORAGE_KEY = 'simulador_language';
const VALID_LANGUAGES = ['pt', 'en'];
const initialAttrLang = document.documentElement.getAttribute('data-lang');
let currentLanguage = VALID_LANGUAGES.includes(initialAttrLang) ? initialAttrLang : 'pt';

function isEn() {
  return currentLanguage === 'en';
}

function getLocaleCode() {
  return currentLanguage === 'en' ? 'en-US' : 'pt-BR';
}

function fmtNum(val, decimals = 1) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '';
  const fixed = n.toFixed(decimals);
  return currentLanguage === 'en' ? fixed : fixed.replace('.', ',');
}

function fmtInt(val) {
  const n = Math.round(Number(val) || 0);
  return n.toLocaleString(getLocaleCode());
}

const I18N_TEXT = {
  pt: {
    // Documento e Cabecalho
    doc_title: 'Simulador Didático de Self-Healing: SE Aquiraz 69/13,8 kV',
    header_title: 'Simulador de Self-Healing: SE Aquiraz 69/13,8 kV',
    undo_title: 'Desfazer última ação (Ctrl+Z)',
    undo_aria: 'Desfazer',
    redo_title: 'Refazer ação (Ctrl+Y)',
    redo_aria: 'Refazer',
    export_png: 'Exportar PNG',
    export_png_title: 'Baixar imagem PNG do diagrama unifilar',
    flow_switch: 'Fluxo de Corrente',
    flow_switch_title: 'Exibir valores de corrente (A) e animação do fluxo de corrente nos trechos do unifilar',
    lang_toggle_title: 'Alternar idioma da interface (Português / English)',
    theme_dark_title: 'Tema Escuro ativo (clique para alternar para Claro)',
    theme_light_title: 'Tema Claro ativo (clique para alternar para Escuro)',

    // Abas da Ribbon
    tab_tcc: 'Faltas do TCC',
    tab_tcc_title: 'Simular cenários pré-configurados de faltas do TCC com Seletividade Lógica, Self-Healing e 50BF',
    tab_manual: 'Inserção Manual',
    tab_manual_title: 'Inserir faltas livremente nos trechos da rede, ajustar posição (%/km) e manobrar disjuntores manualmente',
    tab_config: 'Configurações',
    tab_config_title: 'Ajustar aparência, tema, idioma, tamanhos de fonte, unidade de comprimento e tempos da simulação',
    tab_tutorial: 'Tutoriais',
    tab_tutorial_title: 'Consultar guia técnico de proteção, seletividade, parâmetros SEL 751 e resumo do TCC',

    // Botoes TCC
    fault_t1: 'Falta em T1',
    fault_t1_title: 'Selecionar tipo de falta no Trecho T1',
    fault_t2: 'Falta em T2',
    fault_t2_title: 'Selecionar tipo de falta no Trecho T2',
    fault_t5: 'Falta em T5',
    fault_t5_title: 'Selecionar tipo de falta no Trecho T5',
    fault_t8: 'Falta em T8',
    fault_t8_title: 'Selecionar tipo de falta no Trecho T8',
    fault_t12: 'Falta em T12',
    fault_t12_title: 'Selecionar tipo de falta no Trecho T12',
    fault_t16: 'Falta em T16',
    fault_t16_title: 'Selecionar tipo de falta no Trecho T16',
    btn_protection: 'Proteção',
    btn_protection_title: 'Ativar/Desativar funções de proteção e automação (Seletividade Lógica, Self-Healing e 50BF)',
    perm_default: 'Permanente',
    perm_disabled_title: 'Selecione ou insira uma falta para configurar Permanente ou Temporária',
    perm_enabled_title: 'Definir se a falta é Permanente ou Temporária (extinção no ciclo de religamento 79 do TCC)',
    perm_blocked_50bf_title: '{label}. Atenção: 50BF ativo bloqueia o ciclo de religamento (79)',

    // Speed Menu
    speed_menu_title: 'Velocidade da Simulação',
    speed_btn_title: 'Velocidade da simulação (clique para alterar)',

    // Manual Ribbon
    btn_insert_fault: 'Inserir Falta',
    btn_insert_fault_title: 'Selecionar tipo de falta (Trifásica, Bifásica, Fase-Terra ou Fase-Terra Mínima) para inserir no diagrama',
    btn_insert_fault_active_title: 'Modo inserção ativo: clique em um trecho da rede para posicionar a falta ou clique aqui para cancelar',
    btn_remove_fault: 'Remover Falta',
    btn_remove_fault_title: 'Remover imediatamente a falta posicionada no diagrama',
    btn_switch_mode: 'Manobrar Disjuntores',
    btn_switch_mode_title: 'Abrir ou fechar manualmente disjuntores e religadores',

    // Ribbon Config & Tutorial
    ribbon_cfg_title: 'Painel Exclusivo de Configurações',
    ribbon_cfg_sub: '(Circuito e aba lateral ocultos)',
    back_to_diagram: 'Voltar ao Diagrama',
    back_to_diagram_title: 'Retornar à simulação com o diagrama elétrico e aba lateral',
    tut_dropdown_title: 'Abrir lista de tutoriais',
    btn_prev: 'Anterior',
    btn_prev_title: 'Tópico anterior',
    btn_next: 'Próximo',
    btn_next_title: 'Próximo tópico',

    // SVG Legenda
    svg_legend_title: 'LEGENDA:',
    leg_open: 'Aberta (NA)',
    leg_closed: 'Fechada (NF)',
    leg_norm: 'Energizado',
    leg_de: 'Sem Tensão',
    leg_fault: 'Em Curto',
    leg_rec: 'Recomposto',

    // Painel Lateral
    panel_title: 'Informações Técnicas',
    panel_collapse_title: 'Clique para recolher o painel',
    panel_expand_title: 'Clique para expandir o painel',
    panel_resizer_title: 'Clique e arraste para ajustar a largura da aba lateral (duplo clique para restaurar o padrão)',
    panel_empty_text: 'Insira uma falta para visualizar as informações técnicas.',
    panel_tab_steps: 'Passo a Passo',
    panel_tab_steps_title: 'Passo a passo didático do Self-Healing',
    panel_tab_fault: 'Informações da Falta',
    panel_tab_fault_title: 'Informações e cálculos elétricos da falta',
    panel_tab_section: 'Trecho da Rede',
    panel_tab_section_title: 'Informações sobre o trecho da rede sob falta',
    manual_pos_tip: 'Arraste o raio',
    kpi_relay_cycle: 'Relé / Ciclo',
    kpi_time_reclose: '1ª Abertura / Morto',
    kpi_time_single: 'Abertura / Disparo',
    step1_title: '1. Detecção (50/51)',
    step2_title_reclose: '2. Religamento (79)',
    step2_title_lockout: '2. Bloqueio (Lockout)',
    step2_title_50bf: '2. Falha Disjuntor (50BF)',
    step3_title: '3. Isolamento',
    step3_title_50bf: '3. Isolamento Expandido (SRA)',
    step4_title: '4. Recomposição (SRA)',

    // Aba 2: Informacoes da Falta
    sec_fault_loc: 'Resumo e Impedâncias Thévenin',
    prop_fault_type: 'Falta / Regime:',
    prop_fault_perm: 'Regime / Duração:',
    prop_fault_seg: 'Ponto da Falta:',
    prop_fault_icc: 'Corrente de Curto (Icc):',
    sec_thevenin: 'Impedância Thévenin no Ponto da Falta',
    prop_z1: 'Thévenin Z1:',
    prop_z0: 'Thévenin Z0:',
    tbl_type: 'Tipo',
    tbl_calc: 'Calculado',
    tbl_tcc_tab: 'TCC Tab 4.7',
    sec_prot_settings: 'Proteção e Curva TCC',
    prop_ied: 'IED / Curva:',
    prop_curve_dial: 'Curva / Dial:',
    prop_pickup: 'Pickup (Ip):',
    prop_time51: 'Temporização (51):',
    prop_cycle79: 'Ciclo (79):',
    sec_tcc_curve: 'Curva Parametrizada do Relé (TCC)',
    btn_expand_tcc_title: 'Expandir gráfico da Curva TCC',
    sec_export_data: 'Exportar Dados da Falta',
    btn_export_csv: 'Baixar CSV',
    btn_export_csv_title: 'Baixar resumo, curtos-circuitos, proteções e estado dos trechos em CSV',
    btn_export_zip: 'Resultados (.zip)',
    btn_export_zip_title: 'Baixar tabelas CSV, gráficos TCC, coordenogramas, geometria e diagrama em um pacote .zip',

    // Aba 3: Trecho da Rede
    sec_id_topo: 'Identificação e Topologia',
    prop_identifier: 'Trecho / Alim.:',
    prop_feeder: 'Alimentador:',
    prop_normal_src: 'Suprimento:',
    prop_backup_src: 'Socorro Interligado:',
    sec_cond_load: 'Dados Elétricos e Topologia',
    prop_length: 'Extensão / Cabo:',
    prop_cable: 'Tipo de Condutor:',
    prop_amp: 'Capacidade Térmica:',
    prop_load: 'Carregamento:',
    prop_margin: 'Margem Operacional:',
    sec_geo: 'Geometria dos Condutores',
    sec_coord: 'Coordenograma do Alimentador',
    btn_coord_phase: 'Fase (50/51)',
    btn_coord_ground: 'Neutro (50N/51N)',
    btn_expand_coord_title: 'Expandir Coordenograma do Alimentador',
    sec_z_own: 'Impedâncias Próprias do Trecho',
    prop_z1_own: 'Impedância z1:',
    prop_z0_own: 'Impedância z0:',
    sec_sra_equip: 'Automação (SRA)',
    prop_se_recloser: 'Religador SE:',
    prop_isol_equip: 'Isolamento:',
    prop_tie_recloser: 'Interligação (NA):',

    // Tutoriais Shell
    tut_prev_full: '← Tópico Anterior',
    tut_next_full: 'Próximo Tópico →',
    tut_close_modal_title: 'Fechar visualização expandida (Esc)',
    tut_modal_title: 'Curva Parametrizada do Relé (TCC)',

    // Configuracoes VS Code
    cfg_title: 'Configurações',
    cfg_scope: 'Simulador SE Aquiraz',
    cfg_reset: 'Restaurar Padrões',
    cfg_reset_title: 'Restaurar todas as opções para os padrões originais',
    cfg_search_placeholder: 'Pesquisar configurações...',
    cfg_search_clear_title: 'Limpar pesquisa',
    cfg_sidebar_caption: 'Categorias',
    cfg_nav_all: 'Todas',
    cfg_nav_sim: 'Simulação',
    cfg_nav_app: 'Aparência',
    cfg_nav_diag: 'Diagrama Unifilar',
    cfg_nav_sub: 'SE Aquiraz',
    cfg_grp_sim: 'Simulação',
    cfg_grp_app: 'Aparência',
    cfg_grp_diag: 'Diagrama Unifilar',
    cfg_grp_sub: 'SE Aquiraz (Rodrigues, 2015)',
    cfg_cat_sim: 'Simulação:',
    cfg_cat_app: 'Aparência:',
    cfg_cat_diag: 'Diagrama Unifilar:',
    cfg_cat_sub: 'Subestação:',
    cfg_timing_name: 'Modo de Temporização',
    cfg_timing_desc: 'Define o ritmo visual das atuações e religamentos.',
    cfg_didactic_title: 'Modo Didático',
    cfg_badge_default: 'Padrão',
    cfg_didactic_desc: 'Equilibra a velocidade das animações preservando os tempos físicos reais.',
    cfg_realtime_title: 'Modo Tempo Real',
    cfg_badge_exact: 'Tempo Exato',
    cfg_realtime_desc: 'Usa a duração real exata (ms e s), com pausa opcional entre etapas.',
    cfg_didactic_note_html: '<b>Ativo:</b> os painéis mantêm os tempos físicos reais do estudo (ex.: 73 ms, 10,0 s).',
    cfg_delay_name: 'Pausa Entre Etapas',
    cfg_delay_desc: 'Intervalo entre Lockout, isolamento e recomposição no Modo Tempo Real.',
    cfg_delay_chk_label: 'Ativar pausa entre etapas',
    cfg_delay_interval: 'Intervalo:',
    cfg_delay_0: '0 s (Sem pausa)',
    cfg_delay_1_def: '1,0 s (Padrão)',
    cfg_lang_name: 'Idioma',
    cfg_lang_desc: 'Idioma da interface, diagramas e tutoriais.',
    cfg_lang_pt: 'Português (BR)',
    cfg_lang_en: 'English',
    cfg_uifont_name: 'Fonte da Interface',
    cfg_uifont_desc: 'Tamanho dos textos em menus, painéis e tabelas.',
    cfg_diagfont_name: 'Fonte dos Diagramas',
    cfg_diagfont_desc: 'Tamanho dos textos no unifilar, curva TCC e geometria.',
    cfg_size_small: 'Pequeno',
    cfg_size_medium: 'Médio (Padrão)',
    cfg_size_large: 'Grande',
    cfg_lengths_name: 'Comprimentos dos Trechos',
    cfg_lengths_chk: 'Mostrar extensão dos trechos no unifilar.',
    cfg_grid_name: 'Grade de Fundo',
    cfg_grid_chk: 'Mostrar grade no fundo do diagrama.',
    cfg_unit_name: 'Unidade de Distância',
    cfg_unit_desc: 'Exibição em metros (m) ou quilômetros (km).',
    cfg_unit_m: 'Metros (m)',
    cfg_unit_km: 'Quilômetros (km)',
    cfg_base_name: 'Bases do Sistema',
    cfg_base_desc: 'Grandezas nominais e base pu do estudo (somente leitura).',
    cfg_tbl_param: 'Parâmetro',
    cfg_tbl_val: 'Valor',
    cfg_tbl_desc: 'Descrição',
    cfg_row_vbase: 'Tensão Base (V_base)',
    cfg_row_vbase_val: '13,8 kV',
    cfg_row_vbase_desc: 'Tensão nominal dos barramentos MT',
    cfg_row_sbase: 'Potência Base (S_base)',
    cfg_row_sbase_desc: 'Potência base para cálculo em pu',
    cfg_row_zbase: 'Impedância Base (Z_base)',
    cfg_row_zbase_val: '1,9044 Ω',
    cfg_row_ibase: 'Corrente Base (I_base)',
    cfg_row_ibase_val: '4.183,7 A',
    cfg_row_freq: 'Frequência (f)',
    cfg_row_freq_desc: 'Frequência nominal da rede',
    cfg_row_ied: 'Relés (IEDs)',
    cfg_row_ied_desc: '50/51, 50N/51N e 79 (IEC MI e NI)',
    cfg_ref_name: 'Documento de Referência (TCC Original)',
    cfg_ref_desc: 'Monografia de Mário Sérgio de Lima Rodrigues (UFC, 2015) com os parâmetros reais da rede, curtos-circuitos, ajustes dos IEDs SEL 751 e ensaios GOOSE/SRA.',
    cfg_ref_btn: 'Baixar TCC (PDF · 5,3 MB)',
    cfg_ref_open: 'Abrir PDF no navegador',
    cfg_empty_search: 'Nenhuma configuração encontrada.',

    // Menus de Falta & Protecao
    ft_3f: 'Trifásica',
    ft_3f_title: 'Falta trifásica simétrica franca - Atuação da proteção de fase 50/51',
    ft_2f: 'Bifásica',
    ft_2f_title: 'Falta bifásica entre fases sem terra - Atuação da proteção de fase 50/51',
    ft_ft: 'Fase-Terra',
    ft_ft_title: 'Falta fase-terra franca - Atuação da proteção de neutro 50/51N',
    ft_ftm: 'Fase-Terra Mínima',
    ft_ftm_title: 'Falta fase-terra de alta impedância com R = 100 Ω - Sensibilidade 50/51N',
    prot_menu_section: 'Proteção e Automação (TCC)',
    prot_sl_title: 'Seletividade Lógica (GOOSE)',
    prot_sl_sub: 'Bloqueio instantâneo entre relés em série (50/51)',
    prot_sh_title: 'Self-Healing (SRA)',
    prot_sh_sub: 'Isolamento e recomposição automática pelas chaves NA',
    prot_bf_title: 'Falha de Disjuntor (50BF)',
    prot_bf_sub: 'Trava mecânica (52A=1) → GOOSE BFT / REMTRIP em BFD = 200 ms',

    // Permanencia
    perm_short_perm: 'Permanente',
    perm_short_t1: 'Temp. (1º Relig.)',
    perm_short_t2: 'Temp. (2º Relig.)',
    perm_short_t3: 'Temp. (3º Relig.)',
    perm_opt_perm_rec: 'Permanente (até Lockout / SRA)',
    perm_opt_perm_single: 'Permanente (disparo único 1I)',
    perm_opt_perm_rec_sub: 'Persiste por todas as {n} tentativa(s) de religamento',
    perm_opt_perm_single_sub: 'Abertura direta sem religamento automático',
    perm_opt_temp1: 'Temporária (1º Religamento)',
    perm_opt_temp1_sub: 'Extingue após a 1ª abertura (tempo morto {dead} s)',
    perm_opt_temp2_hdr: 'Religamentos posteriores ({cycle})',
    perm_opt_temp2: 'Temporária (2º Religamento)',
    perm_opt_temp2_sub: 'Extingue após a 2ª abertura (2º tempo morto {dead} s)',
    perm_opt_temp3: 'Temporária (3º Religamento)',
    perm_opt_temp3_sub: 'Extingue após a 3ª abertura (3º tempo morto {dead} s)',
    perm_no_reclose_note: 'Relé {relay} ({cycle}) não possui religamento automático.',
    perm_50bf_note: '50BF ativo: bloqueia o ciclo 79 em caso de falha mecânica.',

    // Status e Botoes Simulacao
    play_disabled_title: 'Selecione ou insira uma falta para habilitar o Play',
    play_pause_title: 'Pausar simulação',
    play_resume_title: 'Continuar simulação',
    play_start_title: 'Iniciar simulação',
    stop_title: 'Parar simulação e voltar ao estado inicial (Stop)',
    reset_title: 'Restaurar rede ao estado normal de operação (Reset)',
    status_normal_idle: 'Rede Normal: Operando em regime permanente',
    status_flisr_done: 'Rede Recomposta: Self-Healing concluído com sucesso',
    status_temp_cleared_idle: 'Falta Temporária Extinta: Circuito restabelecido após religamento automático',

    // Tutorial Guiado Interativo
    header_tcc_pdf_title: 'Abrir visualização do PDF do TCC (Rodrigues, 2015)',
    tour_help_btn_title: 'Abrir tutorial guiado passo a passo',
    tour_help_btn_aria: 'Abrir tutorial guiado da ferramenta',
    tour_welcome_badge: 'Guia Interativo',
    tour_welcome_title: 'Bem-vindo ao Simulador Self-Healing SE Aquiraz',
    tour_welcome_desc: 'Aprenda na prática onde clicar para simular faltas do TCC, configurar religamento 79, 50BF, manobrar disjuntores manualmente e analisar curvas e impedâncias.',
    tour_welcome_sections_lbl: 'Ou escolha iniciar apenas uma parte específica:',
    tour_welcome_start: 'Fazer Tutorial Completo',
    tour_welcome_skip: 'Pular Tutorial',
    tour_scope_tcc_btn: 'Parte: Faltas do TCC',
    tour_scope_manual_btn: 'Parte: Inserção Manual',
    tour_close_title: 'Sair do tutorial (Esc)',
    tour_skip_btn: 'Pular tutorial',
    tour_prev_btn: 'Anterior',
    tour_next_btn: 'Avançar',
    tour_finish_btn: 'Concluir',
    tour_step_counter: 'Passo {cur} de {total}',
    tour_click_hint: 'Clique no elemento destacado na tela ou pressione Avançar.',
    tut_launch_kicker: 'Prática guiada na tela',
    tut_launch_full: 'Fazer Tutorial Completo',
    tut_launch_intro: 'Fazer Tour: Visão Geral do Diagrama',
    tut_launch_tcc: 'Fazer Tour: Faltas do TCC',
    tut_launch_manual: 'Fazer Tour: Inserção Manual',
    tut_launch_switching: 'Fazer Tour: Manobra de Disjuntores',
    tut_launch_config: 'Fazer Tour: Configurações'
  },
  en: {
    doc_title: 'Didactic Self-Healing Simulator: SE Aquiraz 69/13.8 kV',
    header_title: 'Self-Healing Simulator: SE Aquiraz 69/13.8 kV',
    undo_title: 'Undo last action (Ctrl+Z)',
    undo_aria: 'Undo',
    redo_title: 'Redo action (Ctrl+Y)',
    redo_aria: 'Redo',
    export_png: 'Export PNG',
    export_png_title: 'Download PNG image of the single-line diagram',
    flow_switch: 'Current Flow',
    flow_switch_title: 'Show current values (A) and current flow animation along single-line sections',
    lang_toggle_title: 'Switch interface language (Português / English)',
    theme_dark_title: 'Dark Theme active (click to switch to Light)',
    theme_light_title: 'Light Theme active (click to switch to Dark)',

    tab_tcc: 'Thesis Faults',
    tab_tcc_title: 'Simulate pre-configured thesis fault scenarios with Logical Selectivity, Self-Healing, and 50BF',
    tab_manual: 'Manual Faults',
    tab_manual_title: 'Place faults freely on any network section, adjust location (%/km), and operate breakers manually',
    tab_config: 'Settings',
    tab_config_title: 'Adjust appearance, theme, language, font sizes, length unit, and simulation timing settings',
    tab_tutorial: 'Tutorials',
    tab_tutorial_title: 'Browse technical guides on protection, selectivity, SEL 751 settings, and thesis overview',

    fault_t1: 'Fault at T1',
    fault_t1_title: 'Select fault type at Section T1',
    fault_t2: 'Fault at T2',
    fault_t2_title: 'Select fault type at Section T2',
    fault_t5: 'Fault at T5',
    fault_t5_title: 'Select fault type at Section T5',
    fault_t8: 'Fault at T8',
    fault_t8_title: 'Select fault type at Section T8',
    fault_t12: 'Fault at T12',
    fault_t12_title: 'Select fault type at Section T12',
    fault_t16: 'Fault at T16',
    fault_t16_title: 'Select fault type at Section T16',
    btn_protection: 'Protection',
    btn_protection_title: 'Enable/Disable protection and automation functions (Logical Selectivity, Self-Healing, and 50BF)',
    perm_default: 'Permanent',
    perm_disabled_title: 'Select or place a fault to configure Permanent or Temporary mode',
    perm_enabled_title: 'Set whether the fault is Permanent or Temporary (cleared during ANSI 79 reclosing cycle)',
    perm_blocked_50bf_title: '{label}. Warning: active 50BF blocks the reclosing cycle (79)',

    speed_menu_title: 'Simulation Speed',
    speed_btn_title: 'Simulation speed (click to change)',

    btn_insert_fault: 'Insert Fault',
    btn_insert_fault_title: 'Select fault type (Three-Phase, Phase-to-Phase, Single-Line-to-Ground, or High-Impedance) to place on the diagram',
    btn_insert_fault_active_title: 'Insert mode active: click a line section to place the fault or click here to cancel',
    btn_remove_fault: 'Clear Fault',
    btn_remove_fault_title: 'Immediately remove the fault placed on the diagram',
    btn_switch_mode: 'Operate Breakers',
    btn_switch_mode_title: 'Manually open or close circuit breakers and reclosers',

    ribbon_cfg_title: 'Dedicated Settings Panel',
    ribbon_cfg_sub: '(Diagram and side panel hidden)',
    back_to_diagram: 'Back to Diagram',
    back_to_diagram_title: 'Return to simulation with the single-line diagram and side panel',
    tut_dropdown_title: 'Open tutorial list',
    btn_prev: 'Previous',
    btn_prev_title: 'Previous topic',
    btn_next: 'Next',
    btn_next_title: 'Next topic',

    svg_legend_title: 'LEGEND:',
    leg_open: 'Open (NO)',
    leg_closed: 'Closed (NC)',
    leg_norm: 'Energized',
    leg_de: 'De-energized',
    leg_fault: 'Faulted',
    leg_rec: 'Restored',

    panel_title: 'Technical Info',
    panel_collapse_title: 'Click to collapse panel',
    panel_expand_title: 'Click to expand panel',
    panel_resizer_title: 'Click and drag to resize the side panel (double-click to reset default)',
    panel_empty_text: 'Place a fault to inspect technical information.',
    panel_tab_steps: 'Step by Step',
    panel_tab_steps_title: 'Didactic Self-Healing sequence',
    panel_tab_fault: 'Fault Info',
    panel_tab_fault_title: 'Fault details and short-circuit calculations',
    panel_tab_section: 'Line Section',
    panel_tab_section_title: 'Details of the faulted line section',
    manual_pos_tip: 'Drag the bolt',
    kpi_relay_cycle: 'Relay / Cycle',
    kpi_time_reclose: '1st Trip / Dead',
    kpi_time_single: 'Trip / Lockout',
    step1_title: '1. Detection (50/51)',
    step2_title_reclose: '2. Reclosing (79)',
    step2_title_lockout: '2. Lockout',
    step2_title_50bf: '2. Breaker Failure (50BF)',
    step3_title: '3. Isolation',
    step3_title_50bf: '3. Expanded Isolation (FLISR)',
    step4_title: '4. Restoration (FLISR)',

    sec_fault_loc: 'Summary & Thévenin Impedance',
    prop_fault_type: 'Fault / Mode:',
    prop_fault_perm: 'Duration / Mode:',
    prop_fault_seg: 'Fault Location:',
    prop_fault_icc: 'Fault Current (Icc):',
    sec_thevenin: 'Thévenin Impedance at Fault Point',
    prop_z1: 'Thévenin Z1:',
    prop_z0: 'Thévenin Z0:',
    tbl_type: 'Type',
    tbl_calc: 'Calculated',
    tbl_tcc_tab: 'Ref. Table 4.7',
    sec_prot_settings: 'Protection & TCC Curve',
    prop_ied: 'IED / Curve:',
    prop_curve_dial: 'Curve / Time Dial:',
    prop_pickup: 'Pickup (Ip):',
    prop_time51: 'Timed Trip (51):',
    prop_cycle79: 'Cycle (79):',
    sec_tcc_curve: 'Relay Parameterized Curve (TCC)',
    btn_expand_tcc_title: 'Expand TCC Curve view',
    sec_export_data: 'Export Fault Data',
    btn_export_csv: 'Download CSV',
    btn_export_csv_title: 'Download fault summary, short-circuits, protection relays and section states as CSV',
    btn_export_zip: 'Results (.zip)',
    btn_export_zip_title: 'Download CSV tables, TCC curves, coordinograms, geometry and diagram in a .zip package',

    sec_id_topo: 'Identification and Topology',
    prop_identifier: 'Section / Feeder:',
    prop_feeder: 'Feeder:',
    prop_normal_src: 'Supply:',
    prop_backup_src: 'Backup Tie Substation:',
    sec_cond_load: 'Electrical Data & Topology',
    prop_length: 'Length / Cable:',
    prop_cable: 'Conductor Type:',
    prop_amp: 'Thermal Ampacity:',
    prop_load: 'Loading:',
    prop_margin: 'Operating Margin:',
    sec_geo: 'Conductor Geometry',
    sec_coord: 'Feeder Coordinogram',
    btn_coord_phase: 'Phase (50/51)',
    btn_coord_ground: 'Ground (50N/51N)',
    btn_expand_coord_title: 'Expand Feeder Coordinogram',
    sec_z_own: 'Section Line Impedances',
    prop_z1_own: 'Impedance z1:',
    prop_z0_own: 'Impedance z0:',
    sec_sra_equip: 'Automation (FLISR)',
    prop_se_recloser: 'Sub. Recloser:',
    prop_isol_equip: 'Isolation:',
    prop_tie_recloser: 'Tie Recloser (NO):',

    tut_prev_full: '← Previous Topic',
    tut_next_full: 'Next Topic →',
    tut_close_modal_title: 'Close expanded view (Esc)',
    tut_modal_title: 'Relay Parameterized Curve (TCC)',

    cfg_title: 'Settings',
    cfg_scope: 'SE Aquiraz Simulator',
    cfg_reset: 'Reset Defaults',
    cfg_reset_title: 'Reset all settings to their original defaults',
    cfg_search_placeholder: 'Search settings...',
    cfg_search_clear_title: 'Clear search',
    cfg_sidebar_caption: 'Categories',
    cfg_nav_all: 'All',
    cfg_nav_sim: 'Simulation',
    cfg_nav_app: 'Appearance',
    cfg_nav_diag: 'Single-Line Diagram',
    cfg_nav_sub: 'SE Aquiraz',
    cfg_grp_sim: 'Simulation',
    cfg_grp_app: 'Appearance',
    cfg_grp_diag: 'Single-Line Diagram',
    cfg_grp_sub: 'SE Aquiraz (Rodrigues, 2015)',
    cfg_cat_sim: 'Simulation:',
    cfg_cat_app: 'Appearance:',
    cfg_cat_diag: 'Single-Line Diagram:',
    cfg_cat_sub: 'Substation:',
    cfg_timing_name: 'Timing Mode',
    cfg_timing_desc: 'Sets the visual pacing of trips and reclosing.',
    cfg_didactic_title: 'Didactic Mode',
    cfg_badge_default: 'Default',
    cfg_didactic_desc: 'Balances animation speed while keeping real physical times.',
    cfg_realtime_title: 'Real-Time Mode',
    cfg_badge_exact: 'Exact Timing',
    cfg_realtime_desc: 'Uses exact physical times (ms and s), with optional step delay.',
    cfg_didactic_note_html: '<b>Active:</b> panels keep real physical study times (e.g., 73 ms, 10.0 s).',
    cfg_delay_name: 'Inter-Step Delay',
    cfg_delay_desc: 'Pause between Lockout, isolation, and restoration in Real-Time mode.',
    cfg_delay_chk_label: 'Enable inter-step pause',
    cfg_delay_interval: 'Interval:',
    cfg_delay_0: '0 s (Off)',
    cfg_delay_1_def: '1.0 s (Default)',
    cfg_lang_name: 'Language',
    cfg_lang_desc: 'Language for menus, diagrams, and tutorials.',
    cfg_lang_pt: 'Português (BR)',
    cfg_lang_en: 'English',
    cfg_uifont_name: 'Interface Font Size',
    cfg_uifont_desc: 'Text size for menus, panels, and tables.',
    cfg_diagfont_name: 'Diagram Font Size',
    cfg_diagfont_desc: 'Text size in single-line, TCC, and geometry plots.',
    cfg_size_small: 'Small',
    cfg_size_medium: 'Medium (Default)',
    cfg_size_large: 'Large',
    cfg_lengths_name: 'Section Lengths',
    cfg_lengths_chk: 'Show section lengths on the diagram.',
    cfg_grid_name: 'Background Grid',
    cfg_grid_chk: 'Show grid behind the diagram.',
    cfg_unit_name: 'Distance Unit',
    cfg_unit_desc: 'Display distances in meters (m) or kilometers (km).',
    cfg_unit_m: 'Meters (m)',
    cfg_unit_km: 'Kilometers (km)',
    cfg_base_name: 'System Base Values',
    cfg_base_desc: 'Nominal ratings and per-unit study bases (read-only).',
    cfg_tbl_param: 'Parameter',
    cfg_tbl_val: 'Value',
    cfg_tbl_desc: 'Description',
    cfg_row_vbase: 'Base Voltage (V_base)',
    cfg_row_vbase_val: '13.8 kV',
    cfg_row_vbase_desc: 'Nominal MV busbar voltage',
    cfg_row_sbase: 'Base Power (S_base)',
    cfg_row_sbase_desc: 'Three-phase per-unit (pu) base',
    cfg_row_zbase: 'Base Impedance (Z_base)',
    cfg_row_zbase_val: '1.9044 Ω',
    cfg_row_ibase: 'Base Current (I_base)',
    cfg_row_ibase_val: '4,183.7 A',
    cfg_row_freq: 'Frequency (f)',
    cfg_row_freq_desc: 'Nominal grid frequency',
    cfg_row_ied: 'Relays (IEDs)',
    cfg_row_ied_desc: '50/51, 50N/51N, and 79 (IEC VI and NI)',
    cfg_ref_name: 'Reference Document (Original Thesis)',
    cfg_ref_desc: 'Undergraduate thesis by Mário Sérgio de Lima Rodrigues (UFC, 2015) with real grid parameters, short-circuit data, SEL 751 settings, and GOOSE/FLISR tests.',
    cfg_ref_btn: 'Download Thesis (PDF · 5.3 MB)',
    cfg_ref_open: 'Open PDF in browser',
    cfg_empty_search: 'No settings found.',

    ft_3f: 'Three-Phase',
    ft_3f_title: 'Solid symmetrical three-phase fault (Phase protection 50/51)',
    ft_2f: 'Phase-to-Phase',
    ft_2f_title: 'Unfaulted ground phase-to-phase fault (Phase protection 50/51)',
    ft_ft: 'Line-to-Ground',
    ft_ft_title: 'Solid single-line-to-ground fault (Ground protection 50/51N)',
    ft_ftm: 'Min. Line-to-Ground',
    ft_ftm_title: 'High-impedance single-line-to-ground fault R = 100 Ω (50/51N sensitivity)',
    prot_menu_section: 'Protection and Automation (Study)',
    prot_sl_title: 'Logical Selectivity (GOOSE)',
    prot_sl_sub: 'Instantaneous blocking between series relays (50/51)',
    prot_sh_title: 'Self-Healing (FLISR)',
    prot_sh_sub: 'Automatic fault isolation and restoration via NO tie switches',
    prot_bf_title: 'Breaker Failure (50BF)',
    prot_bf_sub: 'Mechanical jam (52A=1) → GOOSE BFT / REMTRIP after BFD = 200 ms',

    perm_short_perm: 'Permanent',
    perm_short_t1: 'Temp. (1st Reclose)',
    perm_short_t2: 'Temp. (2nd Reclose)',
    perm_short_t3: 'Temp. (3rd Reclose)',
    perm_opt_perm_rec: 'Permanent (until Lockout / FLISR)',
    perm_opt_perm_single: 'Permanent (single trip 1I)',
    perm_opt_perm_rec_sub: 'Persists through all {n} reclosing attempt(s)',
    perm_opt_perm_single_sub: 'Direct lockout without automatic reclosing',
    perm_opt_temp1: 'Temporary (1st Reclose)',
    perm_opt_temp1_sub: 'Clears after 1st trip (dead time {dead} s)',
    perm_opt_temp2_hdr: 'Later reclosing shots ({cycle})',
    perm_opt_temp2: 'Temporary (2nd Reclose)',
    perm_opt_temp2_sub: 'Clears after 2nd trip (2nd dead time {dead} s)',
    perm_opt_temp3: 'Temporary (3rd Reclose)',
    perm_opt_temp3_sub: 'Clears after 3rd trip (3rd dead time {dead} s)',
    perm_no_reclose_note: 'Relay {relay} ({cycle}) has no automatic reclosing.',
    perm_50bf_note: '50BF active: blocks ANSI 79 reclosing cycle upon mechanical failure.',

    play_disabled_title: 'Select or place a fault to enable Play',
    play_pause_title: 'Pause simulation',
    play_resume_title: 'Resume simulation',
    play_start_title: 'Start simulation',
    stop_title: 'Stop simulation and reset to initial state (Stop)',
    reset_title: 'Restore network to normal operating state (Reset)',
    status_normal_idle: 'Normal Grid: Operating in steady state',
    status_flisr_done: 'Grid Restored: Self-Healing completed successfully',
    status_temp_cleared_idle: 'Temporary Fault Cleared: Circuit restored after automatic reclosing',

    // Interactive Guided Tour
    header_tcc_pdf_title: 'Open thesis PDF viewer (Rodrigues, 2015)',
    tour_help_btn_title: 'Open interactive step-by-step tour',
    tour_help_btn_aria: 'Open interactive guided tour',
    tour_welcome_badge: 'Interactive Guide',
    tour_welcome_title: 'Welcome to the SE Aquiraz Self-Healing Simulator',
    tour_welcome_desc: 'Learn step by step where to click to simulate study faults, configure ANSI 79 reclosing and 50BF, manually operate breakers, and inspect TCC curves and impedances.',
    tour_welcome_sections_lbl: 'Or start directly with a specific module:',
    tour_welcome_start: 'Start Full Tutorial',
    tour_welcome_skip: 'Skip Tutorial',
    tour_scope_tcc_btn: 'Module: Study Faults',
    tour_scope_manual_btn: 'Module: Manual Insertion',
    tour_close_title: 'Exit tutorial (Esc)',
    tour_skip_btn: 'Skip tutorial',
    tour_prev_btn: 'Back',
    tour_next_btn: 'Next',
    tour_finish_btn: 'Finish',
    tour_step_counter: 'Step {cur} of {total}',
    tour_click_hint: 'Click the highlighted element on screen or press Next.',
    tut_launch_kicker: 'Hands-on screen guide',
    tut_launch_full: 'Start Full Tutorial',
    tut_launch_intro: 'Start Tour: Diagram Overview',
    tut_launch_tcc: 'Start Tour: Study Faults',
    tut_launch_manual: 'Start Tour: Manual Insertion',
    tut_launch_switching: 'Start Tour: Breaker Switching',
    tut_launch_config: 'Start Tour: Settings'
  }
};

function t(key, vars = null) {
  const dict = I18N_TEXT[currentLanguage] || I18N_TEXT.pt;
  let str = dict[key] !== undefined ? dict[key] : (I18N_TEXT.pt[key] !== undefined ? I18N_TEXT.pt[key] : key);
  if (vars) {
    Object.keys(vars).forEach((k) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
    });
  }
  return str;
}

function syncLanguageUI() {
  document.querySelectorAll('[data-lang-opt]').forEach((btn) => {
    const active = btn.getAttribute('data-lang-opt') === currentLanguage;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  const headerBtn = document.getElementById('btnLangToggle');
  if (headerBtn) {
    headerBtn.textContent = currentLanguage === 'en' ? 'EN' : 'PT';
    headerBtn.title = t('lang_toggle_title');
    headerBtn.setAttribute('aria-label', t('lang_toggle_title'));
  }
}

function applyDomTranslations() {
  document.documentElement.lang = currentLanguage === 'en' ? 'en' : 'pt-BR';
  document.documentElement.setAttribute('data-lang', currentLanguage);
  document.title = t('doc_title');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.getAttribute('data-i18n-html'));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(el.getAttribute('data-i18n-title'));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  });

  // Atualiza barra superior do titulo do diagrama SVG (mantendo ponto/virgula conforme idioma)
  const svgTitle = document.getElementById('svgTitleMain');
  if (svgTitle) {
    svgTitle.textContent = isEn() ? 'SE AQZ 69/13.8 kV' : 'SE AQZ 69/13,8 kV';
  }
}

function toggleLanguageQuick() {
  setLanguagePreference(currentLanguage === 'en' ? 'pt' : 'en');
}

function setLanguagePreference(lang) {
  if (!VALID_LANGUAGES.includes(lang)) return;
  currentLanguage = lang;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch (e) {}

  if (typeof closeFaultTypeMenu === 'function') closeFaultTypeMenu();
  if (typeof closeFaultPermMenu === 'function') closeFaultPermMenu();
  if (typeof closeProtectionMenu === 'function') closeProtectionMenu();
  if (typeof closeSpeedMenu === 'function') closeSpeedMenu();

  applyDomTranslations();
  syncLanguageUI();

  if (typeof updateThemeButtonLabel === 'function') updateThemeButtonLabel();
  if (typeof syncConfigUI === 'function') syncConfigUI();
  if (typeof syncProtectionToggleButtonsUI === 'function') syncProtectionToggleButtonsUI();
  if (typeof syncFaultPermUI === 'function') syncFaultPermUI();
  if (typeof renderTutorialDropdownItems === 'function') renderTutorialDropdownItems();
  if (typeof renderTutorialTopic === 'function' && typeof currentTutorialId !== 'undefined') {
    renderTutorialTopic(currentTutorialId);
  }
  if (typeof renderAll === 'function') renderAll();
  if (typeof updateDidacticPanel === 'function') updateDidacticPanel();
  if (typeof currentFaultSegment !== 'undefined' && currentFaultSegment) {
    if (typeof simState !== 'undefined' && simState === 'completed' && typeof finalizeSelfHealingState === 'function') {
      finalizeSelfHealingState(currentFaultSegment, { silent: true });
    } else if (typeof setupReadyDidacticPanel === 'function') {
      setupReadyDidacticPanel(currentFaultSegment);
    }
  }
  if (typeof updateSimulationButtonsUI === 'function') updateSimulationButtonsUI();
  if (typeof refreshGuidedTourLocale === 'function') refreshGuidedTourLocale();
}
