# CHECKPOINTS — SANGUINARIUM v0.12.1

Regra do GDD (§21): nada é marcado "Concluído" sem implementação real, testes de regressão **e validação nas
plataformas-alvo**. Esta build foi validada em Chromium headless (SwiftShader, sem GPU), no site publicado
(GitHub Pages, também em headless) e com testes da simulação em Node; por isso o status máximo usado aqui é
**Implementado (validado em headless)**. Nenhum item está "Concluído".

Legenda: ✅ Implementado (validado em headless) · 🟡 Parcial · ⬜ Pendente

| CP | Item | Status | Evidência / testes | Pendências e próxima ação |
|---|---|---|---|---|
| CP01 | Engine e movimentação | ✅ | **v0.11:** aceleração/desaceleração por peso, dash com lunge, troca de lado em 3 quadros, amortecimento nas bordas; serialização/replay determinísticos (`src/combat/net.js`). Simulação a 60 Hz separada da renderização; limites da arena e separação máxima; câmera dinâmica | Validar em GPU real |
| CP02 | Doze personagens 3D com rig | 🟡 **parcial (Lilith, Pestilus, Nymera e Varkhan em GLB)** | **v0.10:** a Nymera usa o GLB skinned do autor (`assets/models/nymera.glb`, texturas 1024, ~3,0 MB; original 2048 PNG em `sanguinarium-assets`). Sem clips: retarget no SmartRig (pelve Bone_000, ombros Bone_014/018, não as clavículas), escala 1,78 m. Adagas de gelo procedurais nas duas mãos (o mesh veio desarmado). Fúria "Coroa Glacial" com emissive ciano baixo; cristais orbitam o peito; saia/cabelo sem ossos próprios — balanço atrasado só em spine/chest. Fallback ao placeholder. **O Varkhan** usa o GLB do autor (`assets/models/varkhan.glb`, texturas 1024, ~3,0 MB). Tem cabeça (Bone_015; capuz e máscara — não é o Dullahan). Bone_001 é pai da coluna e das pernas e não é girado para pano. O mesh não traz o machado: o machado procedural do Carrasco (e a ponta de efeito / chamas da fúria) fica preso à mão B. Escala 1,95 m. Fúria "Carrasco do Inferno" com emissive laranja baixo. Fallback ao placeholder. Os outros 8 lutadores seguem placeholders procedurais. **v0.8:** o Pestilus usa o GLB skinned do autor (`assets/models/pestilus.glb`, texturas 1024, 2,4 MB; original 2048 PNG em `sanguinarium-assets`). Sem clips: o animador do jogo faz retarget no SmartRig (Bone_000–044; ombro = Bone_022/027, não as clavículas). Escala 1,9 m (altura do lutador). Fúria "Peste Encarnada" com emissive baixo para a textura continuar visível; moscas e névoa tóxica presas aos ossos; fallback ao placeholder. **v0.7:** a Lilith usa o GLB skinned do autor (`assets/models/lilith.glb`, texturas 1024 para o jogo; original 2048 PNG arquivado em `sanguinarium-assets`). O arquivo não tem clips: o animador do jogo faz retarget das poses (idle, andar, golpes, supers, fúria, reações e fatalidades) no esqueleto SmartRig (Bone_000–056). Orbes, ponta de efeito, aura e decalques de ferida vão nos ossos novos; se o GLB falhar, o jogo volta ao placeholder. Os outros 10 lutadores seguem placeholders procedurais. **v0.6:** Azrael (peitoral rachado com faixa dourada, saia rasgada com molas, ombreiras em forma de pena, asas grandes com pontas queimadas, cabelo prateado curto, halo rachado, lâmina de luz; 2 paletas) e Seraphis (escamas no peito, saia longa, pulseiras e greaves de ouro, serpentes nos ombros, cabelo longo, coroa uraeus, cajado de bronze com orbe; 2 paletas); Dullahan (armadura enferrujada, capa, pescoço com chama no lugar da cabeça — `head.visible=false`, crânio na mão, espada espectral, orbes de fogo negro; 2 paletas) e Magnus (tronco musculoso sem camisa, cicatrizes, calça e cinto, faixas nos pulsos e antebraços, punhos enfaixados; 2 paletas). **v0.5:** RX-99 (tronco blindado com núcleo e viseira que brilham, lançadores de mísseis nos ombros, pistões hidráulicos nos braços e pernas, punhos reforçados, canhão no antebraço, antena, escapamentos, cabo de energia, aura ciano na transformação) e Fenrakk (pelo, crina, focinho com dentes, orelhas pontudas, garras, cauda articulada com mola, loincloth rasgado, marca da lua no peito, orbes lunares e aura na transformação); 2 paletas cada. **v0.4:** Nymera (traje justo com placas de cristal no peito, ombreiras de estilhaços, braçadeiras e perneiras de gelo translúcido, duas adagas de gelo, saia em painéis, capa de geada com molas e pingentes, cabelo branco longo com molas, coroa de espinhos de gelo, cristais orbitando e aura de geada na transformação) e Pestilus (sobretudo longo em painéis + cauda, avental de couro com correias, cinto de frascos que brilham, capelete e gola alta, mochila alquímica com tanques, máscara de bico com anéis de latão e lentes que brilham, chapéu de aba larga, bisturi e seringa, moscas orbitando e névoa tóxica na transformação); 2 paletas cada. **v0.3:** Kazuro (couraça laqueada em placas amarradas, hakama em painéis que seguem as coxas, haori rasgado e ombreiras com molas, coque, máscara oni rachada com chifres e olhos espectrais, katana com tsuba e bainha, chamas azuis na lâmina e espíritos orbitando na transformação) e Brakkor (gigante de 2,35 m, corcunda com espinhos dorsais, fissuras de lava, chifres em espiral, mandíbula articulada com garganta incandescente, grilhões partidos com correntes, garras, cauda segmentada com molas, cascos; chamas nos ombros na transformação); 2 paletas cada. v0.2: Varkhan (placa peitoral com caveira, correntes, ombreiras com espetos, capa rasgada com molas, machado em crescente com chamas na Fúria) e Lilith (corpete dourado, saia em painéis presos à pelve que seguem as coxas, mangas de sino, garras, cabelo com molas, orbes de sangue). IK de perna com pés plantados e tornozelos planos; molas secundárias. Conferido com `tools/poseshot.mjs` (agachar, ajoelhar, estocada) | GLB dos outros 8 lutadores; Lilith, Pestilus, Nymera e Varkhan ainda usam retarget procedural (sem clips baked); desmembramento no mesh único estica a pele |
| CP03 | Colisões e dano | ✅ | **v0.11:** hurtboxes segmentadas (cabeça, tronco, braços, pernas) em dados de luta, sem ler ossos de GLB; overlay `?boxes=1`; hitboxes por fase do golpe e alcance por tipo (soco/chute/arma/poder). Testes de janela ativa, alcance e pushbox | — |
| CP04 | Básicos, defesa e combos | ✅ | **v0.11:** comandos únicos por lutador, ataque ao levantar, rotas aéreas, confirmação de acerto em especiais lentos, escala refinada, ricochete de parede 1× por combo, recuo defensivo; elenco ainda abaixo da meta 24/12 (cerca de 17–19 básicos e 7–8 combos). v0.3: Kazuro e Brakkor com o mesmo conjunto de básicos (em pé, agachado, aéreo) e combos próprios; Leves/fortes (em pé, agachado, aéreo), bloqueio alto/baixo, bloqueio perfeito, agarrão com escape, esquiva, cancelamentos, escala de dano, limite de malabarismo | Meta do GDD de 24 básicos / 12 combos por personagem não atingida |
| CP05 | Especiais e projéteis | ✅ | **v0.6:** 8 especiais + EX por personagem (96 no elenco de 12). Azrael: cortes alados, raios celestes com paralisia, mergulho e teletransporte; Seraphis: serpentes/veneno, areia persistente, maldição que prende, ninho-armadilha, constrição (agarrão de comando); Dullahan: chama negra, investida com superarmadura, gume, arremesso da cabeça (teleguiado), cavalgada, passo umbral; Magnus: socos/investida com armadura, Quebra-Ossos (agarrão), contra-punho, rajada, martelo, gancho e pisão — sem projéteis. Testes em `tests/v06.test.mjs`. **v0.4, mecânicas novas genéricas:** veneno (dano a cada 15 quadros, nunca abaixo de 1 PV), nuvens persistentes que acertam em intervalos, bomba em arco que vira nuvem no chão, armadilha no chão (1 por vez, imbloqueável) e congelamento em bloco de gelo; Nymera e Pestilus com 8 especiais cada + versões EX (lança EX congela, espinhos/armadilha/nuvens EX mais largas, seringa/nuvem EX com mais veneno, corvos EX em três pontos). Testes: 7 novos. 8 especiais por personagem (48) + potencializados, especial simplificado (ESP). **v0.3, mecânicas novas genéricas:** agarrão de comando (imbloqueável, sem escape, só no chão), superarmadura (absorve 1 golpe com 80% do dano), terremoto (onda baixa no chão: pular escapa), corte projétil, salto esmagador por cima, contra-ataque e versão EX definidos por golpe (`counterMove`/`exMove`). Testes: 8 novos | — |
| CP06 | Sangue e ferimentos | ✅ | Partículas com pool, poças persistentes, 3 níveis de dano visual, opções de sangue; v0.2: coto com brilho e rastro na decapitação | Medir memória em sessões longas em aparelhos reais |
| CP07 | Fatalidades | ✅ (4 por personagem, 48 no total) | **v0.6:** Azrael — Julgamento Divino (GDD §9.1), Asas da Morte (GDD), Queda do Céu*, Crucifixão de Luz*; Seraphis — Ninho Mortal (GDD), Maldição da Areia (GDD), Coroa de Víboras*, Enterro de Areia*; Dullahan — Colecionador de Cabeças (GDD), Cavalgada Final (GDD), Fogueira Negra*, Corte do Limiar*; Magnus — Fragmentação (GDD), Punho do Carrasco (GDD), Jaula de Costelas*, Esmagamento de Crânio*; testes: as 16 por comando completo e por ESP + direção; QA: as 16 por teclado real. **v0.4:** Nymera — Estilhaços Humanos (GDD §9.1: congela e despedaça), Frio Absoluto (GDD), Coração de Gelo*, Prisão Cristalina*; Pestilus — Decomposição (GDD), Último Experimento (GDD), Enxame Faminto*, Dissecação*; testes: as 8 por comando completo e por ESP + direção; QA: as 8 por teclado real. **v0.3:** Kazuro — Mil Cortes (GDD §9.1: cortes espectrais, guarda a espada, fragmentação), Último Suspiro (GDD), Corte Fantasma*, Possessão Oni*; Brakkor — Devorador de Almas (GDD), Fornalha Infernal (GDD), Esmagamento Sísmico*, Rasgo Duplo*; todas com câmera cinematográfica; testes: as 8 por comando completo e por ESP + direção; QA: as 8 por teclado real. v0.1: Execução Real, Machado da Condenação, Explosão Carmesim, Ritual Proibido. **v0.2:** Correntes do Suplício*, Ruptura Infernal*, Beijo da Morte*, Chuva de Lanças Final*; ESP + direção escolhe a Sentença no toque. Testes: as 8 por comando e distância, ESP + direção; QA: as 8 por teclado real | Finalizações instantâneas e fatalidades de arena (ambientais) adiadas; no GLB da Lilith o desmembramento solta o osso e estica a pele do mesh único |
| CP08 | Supergolpes e transformações | ✅ | **v0.6:** Azrael — Queda do Éden*, Evangelho Negro*, transformação Asas do Abismo*; Seraphis — Império das Serpentes*, Sarcófago de Areia*, transformação Deusa da Areia*; Dullahan — Hoste Sem Cabeça*, Ceifador da Estrada*, transformação Cavalaria Infernal*; Magnus — Tempestade de Punhos*, Quebra-Coluna*, transformação Fúria do Carrasco*; testes de cinemática/dano/controle; QA: os 8 por teclado. **v0.4:** Nymera — Inverno Eterno*, Túmulo de Gelo*, transformação Coroa Glacial*; Pestilus — Pandemia*, Praga Negra*, transformação Peste Encarnada*; testes de cinemática/dano/controle; QA: os 4 por teclado. **v0.3:** Kazuro — Tempestade de Lâminas*, Despertar do Oni*, transformação Oni Desperto*; Brakkor — Apocalipse Ígneo*, Banquete do Devorador* (agarrão imbloqueável que cura), transformação Devorador Ancestral*; testes de dano/cinemática/controle; QA: os 4 por teclado. Supergolpe 1 (Execução Carmesim; Eclipse Sangrento*) e **supergolpe 2** (Tribunal dos Condenados — nome do GDD; Sabá Sangrento* — golpe baixo) com cinemáticas; ↓+U+I ou ESP+↗; Fúria 10 s (+20% dano, chamas no machado de Varkhan = "Carrasco do Inferno"); quebra de combo. Testes: 2º super custa 2 barras e devolve o controle; Sabá é baixo (bloqueio agachado segura); QA: os 2 novos supers por teclado | — |
| CP09 | IA e dificuldades | ✅ | **v0.11:** a CPU observa padrões visíveis, confirma combos, evita especiais fora de alcance, varia comandos e administra energia/fúria; não lê a fila de entradas do jogador. Indicadores CPU×CPU em `reports/BALANCE-v011.md` (amostra pequena). **v0.6:** perfis de Azrael (cortes alados, raios, mergulho e antiaéreo), Seraphis (zona com serpentes/areia/maldição, constrição, picada antiaérea), Dullahan (chamas, cabeça teleguiada, investida com superarmadura, passo umbral) e Magnus (soco/investida com armadura, contra-punho, agarrão Quebra-Ossos, sem projéteis); **rebalanceamento com 12 lutadores** (tabela abaixo; alvo 45–55% nas dif. 2–4). **v0.4:** perfis de Nymera (zona com lança/espinhos/armadilha, clone como contra-ataque, garra antiaérea) e Pestilus (bombas/nuvens/ratos de longe, explosão antiaérea); CPU usa o Espírito Ancestral e a Corrente da Forja; **rebalanceamento com 6 lutadores: todos entre 45% e 55% nas dificuldades 2–4** (tabela abaixo); teste exige 25–75% nos 36 confrontos. **v0.3:** perfis por personagem (especiais de perto/longe, contra-ataque e antiaéreo de Kazuro, agarrões de comando de Brakkor contra quem defende). Balanceamento CPU×CPU (`node tools/balance.mjs 30 2`, 360 partidas por dificuldade): ver tabela abaixo; teste exige 25–75% para todos nos 16 confrontos. 5 níveis; v0.2: CPU usa o 2º supergolpe e os elementos da arena quando encurralada; teste: 20 partidas CPU×CPU completas | Ajuste fino de balanceamento |
| CP10 | Arenas interativas | ✅ | **v0.4:** **Templo dos Samurais Mortos** (GDD) — Espírito Ancestral (`↑+O` de costas para o altar: um samurai fantasma atravessa a arena, 1 por lado/round), Estátua do Guardião (derrubar o oponente na borda quebra a estátua: dano extra, 1 por lado), transição Escadaria Ancestral → Cemitério dos Ronins; **Forja Infernal** (GDD) — Corrente da Forja (`↑+O`: balança e chuta o oponente, bloqueável, cai à frente dele), Boca da Fornalha (lava na borda), transição Queda no Cadinho → Coração da Forja. Selecionáveis na escolha de arena e no Arcade; testes: 5 novos; QA: capturas dos elementos e transições + CPU×CPU completas nas duas. **Correção:** a Estátua do Carrasco agora tomba num plano atrás dos lutadores (não atravessa mais quem a derrubou). **v0.3 (correção):** a Estátua do Carrasco agora colide: a simulação usa a mesma curva de queda do render, acerta no instante em que a estátua chega à cabeça do oponente e o empurra para fora da área onde ela repousa (derrubado ou defendendo); teste + QA. **v0.2:** Corrente do Muro (salto por cima do oponente, Coliseu/Fosso), Estátua do Carrasco (tomba: 90 de dano, golpe alto, 1 por lado/round, Catedral/Cripta), Poço de Lava / Braseiro Profano (+50 em derrubada na borda, com recarga), **transições** Portão do Fosso (→ Fosso do Coliseu) e Queda na Cripta (→ Cripta Profana) com +70 de dano, escurecimento e câmera; opção para desligar (competitivo). Regras na simulação (`src/combat/arena.js`), não na renderização. Testes: 6 novos (transição única, lava, desligado, salto, estátua alto/bloqueável, determinismo); QA: estátua, salto, as 2 transições e a opção desligada por teclado real | Fatalidades de arena (ambientais) adiadas; mais transições por arena |
| CP11 | Menu, HUD e opções | ✅ | **v0.11:** indicador de dano recente, avisos de contra-ataque/punição/defesa perfeita/quebra, treino avançado no HUD, estatísticas finais ampliadas. **v0.6:** seleção com 12 cartões em grade 4 colunas (máx. altura e rolagem no desktop; 3 colunas + rolagem em telas estreitas); lista de golpes com 12 abas. **v0.4:** **remapeamento do Jogador 2 (teclado) e do gamepad (J1 e J2)** em Opções (abas Teclado J1/J2, Gamepad J1/J2; troca automática entre ações; tecla do outro jogador recusada; salvo em localStorage; controles na lista de golpes mostram os mapas atuais); **correção: a dica do HUD do J2 usa a tecla remapeada** (antes Num6 fixo); seleção com 6 cartões em 3 colunas; lista de golpes com 6 abas. **v0.3:** seleção com 4 cartões (grade 4/2 colunas), abas da lista de golpes geradas para os 4 lutadores, **lista de golpes, combos, Sentenças, controles e dica do HUD mostram as teclas remapeadas** (correção v0.2; QA confere). Menus, seleção, opções, lista de golpes (agora com supergolpe 2, as 4 Sentenças com atalho de toque e as arenas), pausa, resultados, HUD; v0.2: dica "↑ + O · elemento" no HUD, nome do cenário após transição, **remapeamento de teclas do Jogador 1** (troca automática de teclas repetidas, salvo em localStorage), qualidade Automática e "Mostrar qps" | Direções do gamepad não são remapeáveis (analógico/direcional fixos); layout de toque ajustável |
| CP12 | 16 lutadores | 🟡 12/16 | **v0.6:** Azrael, Seraphis, Dullahan, Magnus; v0.5: RX-99, Fenrakk; v0.4: Nymera, Pestilus; v0.3: Kazuro, Brakkor; Varkhan, Lilith | 4 lutadores restantes (Umbra, Ghorum, Mordrek, Draven) |
| CP13 | Quatro chefes | ⬜ | — | Fora do escopo |
| CP14 | Campanha | ⬜ | — | Fora do escopo |
| CP15 | Arcade, torres, sobrevivência | 🟡 | **v0.6:** escada de 12 lutas (os 11 outros lutadores nas arenas + Reflexo Sombrio), finais de Azrael*, Seraphis*, Dullahan* e Magnus*. **v0.4:** escada de 6 lutas (os 5 outros lutadores nas 4 arenas + Reflexo Sombrio), finais de Nymera e Pestilus*. **v0.3:** escada de 4 lutas (os 3 outros lutadores + Reflexo Sombrio espelhado), finais de Kazuro e Brakkor*. v0.2: Modo Arcade com dificuldade crescente, continuar após derrota e final em texto por personagem*; QA percorre o fluxo pelo menu até o final | Torres, sobrevivência; finais com cinemática/ilustração |
| CP16 | Krypta e progressão | ⬜ | Só opções e teclas são salvas | Save/progressão adiados |
| CP17 | Multiplayer P2P | 🟡 **preparação** | **v0.11:** serialização de estado, snapshots, histórico de entradas por quadro, `checkDivergence`, replay determinístico, eventos visuais fora do estado lógico (`src/combat/net.js`). Multiplayer completo e rollback ainda não implementados | Online adiado |
| CP18 | Otimização mobile | 🟡 | **v0.11:** governador com restauração gradual de sombras, medição de FPS médio / 1% low / frame time / memória, passos de simulação com residual (não descarta todo o atraso). Pré-compilação de shaders no warmup. Medição **apenas** em Chromium headless + SwiftShader. v0.2: qualidade Automática, corte de sombras, toque | **GTX 1050, gráficos integrados e celulares não foram medidos** |
| CP19 | Balanceamento e testes | 🟡 | **v0.11: 140 testes** (`npm test`) + `tools/balance.mjs` com W/L/D/abortado (ver `reports/BALANCE-v011.md`) + QA (`tools/qa.mjs`) + `tools/live.mjs`. v0.10: 113; v0.8: 99; v0.7: 96; v0.6: 90; v0.5: 81; v0.4: 73; v0.3: 58; v0.2: 45 | Balanceamento com jogadores reais; amostra CPU×CPU é só indicador |
| CP20 | Publicação | 🟡 | Repositório público + **GitHub Pages ativo** (https://luispauloalves500.github.io/sanguinarium/) + zip estático | Validação em aparelhos reais antes da 1.0 |

\* **Propostas desta build (não constam no GDD):** supergolpe de Lilith "Eclipse Sangrento" e "Sabá Sangrento";
transformação "Rainha do Sangue"; Sentenças 3 e 4 (Correntes do Suplício, Ruptura Infernal, Beijo da Morte, Chuva de
Lanças Final); nomes e textos de final do Arcade; nomes dos elementos de arena e dos cenários de transição.
Todas podem ser renomeadas/substituídas pelo autor do GDD.

**Propostas da v0.3 (não constam no GDD; o GDD só dá os nomes/títulos, o estilo e as Sentenças "Mil Cortes",
"Último Suspiro", "Devorador de Almas" e "Fornalha Infernal"):**
- Kazuro — especiais: Corte Espectral, Investida Relâmpago, Iaijutsu do Vazio, Lâmina Reflexa, Dança das Mil Lâminas,
  Duplicata Sombria, Lâmina Ascendente, Passo das Sombras; supergolpes Tempestade de Lâminas e Despertar do Oni;
  transformação Oni Desperto; Sentenças Corte Fantasma e Possessão Oni; agarrão Lâmina na Garganta; básicos (Golpe de
  Tsuka, Corte Diagonal, Chute Giratório, Estocada Baixa, Corte Lunar, Corte de Tornozelo, Corte do Falcão etc.);
  combos Lâminas Gêmeas, Vento Cortante, Corte e Giro, Lâminas e Espectro, Lua e Ascensão; final "A Lâmina Liberta".
- Brakkor — especiais: Bola de Fogo Infernal, Investida do Touro, Esmagamento, Sopro Infernal, Punho de Magma,
  Salto Esmagador, Terremoto, Devorar; supergolpes Apocalipse Ígneo e Banquete do Devorador; transformação Devorador
  Ancestral; Sentenças Esmagamento Sísmico e Rasgo Duplo; agarrão Arremesso do Abismo; básicos (Tapa de Garra, Punho de
  Pedra, Pisada, Chute do Colosso, Chifrada, Rasteira de Cauda, Martelo Duplo, Queda Esmagadora etc.); combos
  Esmaga-Crânios, Pisada e Punho, Punho e Fogo, Chifrada e Esmagamento; final "A Fome sem Fim".
- Arcade: títulos "o pacto quebrado" e a escada de 4 lutas.
- Visual: máscara oni, katana, haori/hakama de Kazuro; chifres, lava, cauda e mandíbula de Brakkor (o GDD não descreve a aparência).

**Propostas da v0.4 (não constam no GDD; o GDD só dá nomes/títulos, o estilo de combate, as Sentenças "Estilhaços
Humanos", "Frio Absoluto", "Decomposição" e "Último Experimento" e as arenas "Templo dos Samurais Mortos" e "Forja
Infernal" com seus elementos):**
- Nymera — especiais: Lança de Gelo, Deslize Glacial, Espinhos Glaciais, Armadilha de Gelo, Clone Congelado, Garra do
  Inverno, Nevasca, Passo Glacial; supergolpes Inverno Eterno e Túmulo de Gelo; transformação Coroa Glacial; Sentenças
  Coração de Gelo e Prisão Cristalina; agarrão Abraço Glacial; básicos (Corte de Adaga, Estocada Gélida, Chute
  Cristalino, Chute da Nevasca, Adaga Baixa, Pico de Gelo, Rasteira Gélida, Adaga Aérea, Queda Glacial etc.); combos
  Adagas Gêmeas, Cristal Duplo, Estocada e Nevasca, Adagas e Lança, Pico e Garra; final "O Inverno sem Fim".
- Pestilus — especiais: Bomba Tóxica, Bisturi Corrompido, Nuvem Corrosiva, Enxame de Ratos, Seringa Venenosa, Corvos
  da Peste, Explosão Miasmática, Frasco Ácido; supergolpes Pandemia e Praga Negra; transformação Peste Encarnada;
  Sentenças Enxame Faminto e Dissecação; agarrão Injeção Letal; básicos (Golpe de Bengala, Bisturi Largo, Chute Torto,
  Pontapé da Praga, Agulhada, Bico da Peste, Rasteira de Bengala, Bisturi Descendente etc.); combos Receita Dupla,
  Chute e Bisturi, Agulha e Bico, Receita e Seringa, Bengala e Frasco; final "A Cura Definitiva".
- Arenas: Espírito Ancestral, Estátua do Guardião, Escadaria Ancestral, Cemitério dos Ronins (Templo); Corrente da
  Forja, Boca da Fornalha, Queda no Cadinho, Coração da Forja (Forja).
- Arcade: títulos "o pacto de gelo" e "o pacto profano"; escada de 6 lutas.
- Visual: aparência de Nymera e Pestilus (o GDD não descreve).

**Propostas da v0.5 (não constam no GDD; o GDD só dá nomes/títulos, o estilo de combate — mísseis, laser, punhos
hidráulicos, sobrecarga elétrica / garras, mordidas, saltos, transformação lunar — e as Sentenças "Desmontagem Total",
"Incineração", "Banquete Lunar" e "Fúria Selvagem"):**
- RX-99 — especiais: Míssil Teleguiado, Investida do Pistão, Laser de Corte, Sobrecarga Elétrica, Punho Hidráulico,
  Barragem de Mísseis, Canhão de Plasma, Propulsão de Combate; supergolpes Protocolo Ômega e Núcleo Crítico;
  transformação Modo Extermínio; Sentenças Sucata Humana e Eletrocussão Total; agarrão Esmagamento Hidráulico;
  básicos (Soco de Pistão, Punho Blindado, Chute Articulado, Pisada Hidráulica, Gancho de Pistão, Rasteira Mecânica,
  Martelo de Queda etc.); combos Sequência de Pistão, Pisada e Punho, Gancho e Canhão, Pistão e Míssil, Investida e
  Punho; final "O Protocolo Final".
- Fenrakk — especiais: Corte Lunar, Salto do Predador, Mordida da Besta, Uivo da Lua, Dança das Garras, Investida
  Bestial, Garra do Céu, Salto das Sombras; supergolpes Caçada Noturna e Lua de Sangue; transformação Forma Lunar
  (proposta para a "transformação lunar" do GDD); Sentenças Lua Vermelha e Despedaçamento; agarrão Arrasto da Presa;
  básicos (Corte de Garra, Garra Profunda, Chute Bestial, Chute da Lua, Presa Ascendente, Rasteira da Besta, Garra
  Aérea, Queda Predadora etc.); combos Garras Gêmeas, Chute e Garra, Presa e Céu, Garras e Corte, Investida e Mordida;
  final "A Lua sobre o Abismo".
- Arcade: títulos "o pacto de aço" e "o pacto da lua"; escada de 8 lutas.
- Visual: aparência de RX-99 e Fenrakk (o GDD não descreve).




**Propostas da v0.6 (não constam no GDD; o GDD só dá nomes/títulos, o estilo de combate — cortes alados, raios celestes, ataques aéreos / serpentes, areia, veneno e maldições / chamas negras, espada espectral, cavalaria fantasma / socos, contra-ataques, agarrões que quebram o corpo — e as Sentenças "Julgamento Divino", "Asas da Morte", "Ninho Mortal", "Maldição da Areia", "Colecionador de Cabeças", "Cavalgada Final", "Fragmentação" e "Punho do Carrasco"):**
- Azrael — especiais: Corte Alado, Mergulho Celeste, Raio Celeste, Asas Cortantes, Investida Serafim, Asa Ascendente, Juízo do Raio, Ascensão; supergolpes Queda do Éden e Evangelho Negro; transformação Asas do Abismo; Sentenças Queda do Céu e Crucifixão de Luz; agarrão Arrasto Celeste; final "O Julgamento Invertido".
- Seraphis — especiais: Serpente Venenosa, Dança da Serpente, Tempestade de Areia, Maldição Ancestral, Ninho de Víboras, Constrição, Picada do Céu, Deslize de Areia; supergolpes Império das Serpentes e Sarcófago de Areia; transformação Deusa da Areia; Sentenças Coroa de Víboras e Enterro de Areia; agarrão Abraço da Víbora; final "O Ninho sobre o Trono".
- Dullahan — especiais: Chama Negra, Investida Fantasma, Gume Espectral, Arremesso da Cabeça, Cavalgada Espectral, Pisoteio Fantasma, Chamado da Cavalaria, Passo Umbral; supergolpes Hoste Sem Cabeça e Ceifador da Estrada; transformação Cavalaria Infernal; Sentenças Fogueira Negra e Corte do Limiar; agarrão Decapitação; final "A Estrada sem Fim".
- Magnus — especiais: Soco em Cruz, Investida de Ombro, Quebra-Ossos, Contra-Punho, Rajada de Punhos, Martelo Brutal, Gancho Devastador, Pisão do Carrasco; supergolpes Tempestade de Punhos e Quebra-Coluna; transformação Fúria do Carrasco; Sentenças Jaula de Costelas e Esmagamento de Crânio; agarrão Suplex do Carrasco; final "O Trono é de Carne".
- Arcade: títulos "o pacto alado", "o pacto da areia", "o pacto da estrada", "o pacto de osso"; escada de 12 lutas.
- Visual: aparência dos 4 (o GDD não descreve).


## Estilos de luta (v0.9) — propostas de identidade visual e de jogabilidade, segundo o GDD §4

Os offsets de pose e o ritmo estão em `src/animation/styles.js`. Andar, pulo (`jumpVY`, `jumpSquat`), alcance preferido e perfil de IA estão nos dados de cada lutador. Magnus segue o GDD: especialista humano de combate corporal (Quebra-Ossos), não um mago à distância.

| Lutador | Estilo (animação) | Arquétipo (jogabilidade) |
|---|---|---|
| Varkhan | Carrasco de média distância, machado recuado, passo firme | Bruiser / controle de mid (pref. ~2,1) |
| Lilith | Feiticeira, um braço em guarda de conjuração, leve flutuação | Zoner (pref. ~3,4) |
| Kazuro | Samurai veloz, postura baixa, cortes rápidos, passadas curtas | Rushdown (andar 0,068, squat 3) |
| Brakkor | Demônio gigante, braços abertos, passo pesado e lento | Grappler (andar 0,044, squat 6) |
| Nymera | Assassina ágil, quadril virado, acrobática | Mixup / armadilhas (pref. ~2,7) |
| Pestilus | Alquimista curvado, passo curto, sobretudo com balanço atrasado (GLB) | Keepaway / área (andar 0,042) |
| RX-99 | Máquina rígida, quase sem respiração, passos travados | Mid-range mecânico (squat 6, poucas fintas) |
| Fenrakk | Licantropo feral, guarda baixa, garras à frente | Rushdown feral (andar 0,067, squat 3) |
| Azrael | Guerreiro celestial, peito aberto, pulo alto | Aerial (jumpVY 0,232) |
| Seraphis | Rainha graciosa, um braço erguido, flutua no idle | Zoner graciosa (lift no idle) |
| Dullahan | Cavaleiro rígido, guarda alta de espada espectral | Mid-range cavaleiresco |
| Magnus | Guarda de boxe, peso na frente, luta colado | Striker / grappler (pref. ~1,25, zoning baixo) |

Folha comparativa das 12 posturas: `/workspace/sanguinarium-shots/v09-stances-idle.png`.

### Balanceamento CPU × CPU (v0.9, `tools/balance.mjs`, 12 partidas por confronto, dificuldade 2)

Alvo 45–55%. Amostra menor que a da v0.6 (ruído ~±4 pontos). Pares que na v0.8 saíam da faixa (Brakkor/Pestilus ~59%, Dullahan/Magnus ~41%) foram reajustados por andar, pulo e perfil de IA.

| Lutador | Taxa |
|---|---|
| Varkhan | 53,8% |
| Lilith | 45,5% |
| Kazuro | 51,5% |
| Brakkor | 48,1% |
| Nymera | 51,5% |
| Pestilus | 45,5% |
| RX-99 | 51,1% |
| Fenrakk | 53,4% |
| Azrael | 46,2% |
| Seraphis | 50,8% |
| Dullahan | 48,5% |
| Magnus | 54,2% |

Todos dentro de 45–55% nesta amostra. Ainda é balanceamento entre CPUs; falta teste com jogadores reais.

### Balanceamento CPU × CPU (v0.6, `tools/balance.mjs`, todos os confrontos não espelhados)
**Antes** (12 lutadores recém-entrados, 80 partidas por confronto, só com ajustes leves de domínio no teste):

| Dificuldade | Varkhan | Lilith | Kazuro | Brakkor | Nymera | Pestilus | RX-99 | Fenrakk | Azrael | Seraphis | Dullahan | Magnus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 44,8% | 50,9% | 44,1% | 51,5% | 44,8% | 51,5% | 49,9% | 50,9% | 52,4% | 66,7% | 44,9% | 47,4% |
| 3 | 47,7% | 48,9% | 43,0% | 50,3% | 48,4% | 52,4% | 48,6% | 47,7% | 56,2% | 69,6% | 46,9% | 40,5% |
| 4 | 44,5% | 47,8% | 47,6% | 45,9% | 53,6% | 51,5% | 44,7% | 53,4% | 58,0% | 73,1% | 47,8% | 32,0% |

**Depois** (12 lutadores, 150 partidas por confronto = 1650 partidas por lutador e dificuldade):

| Dificuldade | Varkhan | Lilith | Kazuro | Brakkor | Nymera | Pestilus | RX-99 | Fenrakk | Azrael | Seraphis | Dullahan | Magnus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 48,0% | 52,5% | 46,7% | 51,8% | 44,8% | 48,5% | 51,3% | 50,0% | 50,1% | 53,5% | 46,8% | 56,1% |
| 3 | 48,7% | 51,6% | 43,8% | 51,4% | 52,1% | 49,6% | 49,6% | 47,7% | 52,5% | 53,2% | 51,0% | 48,8% |
| 4 | 49,4% | 54,8% | 48,8% | 47,8% | 56,6% | 46,9% | 45,9% | 51,4% | 55,4% | 51,7% | 48,9% | 42,4% |

Ajustes: Seraphis (disparada a 66–73%) — dano/duração de serpente, areia, maldição e ninho reduzidos e depois parcialmente restaurados após um corte excessivo; Azrael — Juízo do Raio e Raio Celeste um pouco mais fracos; Magnus (caía a 32% na dif. 4, sem projéteis) — andar/salto e investida mais rápidos, dano de soco/ombro moderado; Pestilus — andar e zona um pouco menores, ratos e veneno da bomba/nuvem reduzidos; Kazuro — andar e corte espectral um pouco mais fortes; Brakkor — andar um pouco mais rápido. A maioria ficou na faixa 45–55%. Fora dela, com ruído ~±2 pontos: Magnus 56,1% (dif. 2) e 42,4% (dif. 4); Nymera 44,8% (dif. 2) e 56,6% (dif. 4); Kazuro 43,8% (dif. 3); Azrael 55,4% (dif. 4, no limite). Ainda é balanceamento entre CPUs; falta teste com jogadores reais.

### Balanceamento CPU × CPU (v0.5, `tools/balance.mjs`, todos os confrontos não espelhados)
**Antes** (8 lutadores recém-entrados, 150 partidas por confronto, antes do rebalanceamento):

| Dificuldade | Varkhan | Lilith | Kazuro | Brakkor | Nymera | Pestilus | RX-99 | Fenrakk |
|---|---|---|---|---|---|---|---|---|
| 2 | 48,8% | 55,0% | 46,4% | 47,3% | 44,0% | 53,5% | 59,4% | 45,5% |
| 3 | 50,6% | 52,4% | 46,4% | 47,7% | 49,0% | 50,5% | 56,7% | 46,7% |
| 4 | 49,3% | 53,1% | 48,5% | 44,0% | 52,8% | 47,5% | 53,3% | 51,5% |

**Depois** (8 lutadores, 150 partidas por confronto = 1050 partidas por lutador e dificuldade):

| Dificuldade | Varkhan | Lilith | Kazuro | Brakkor | Nymera | Pestilus | RX-99 | Fenrakk |
|---|---|---|---|---|---|---|---|---|
| 2 | 50,2% | 53,6% | 46,7% | 48,2% | 45,0% | 54,4% | 52,0% | 50,0% |
| 3 | 49,8% | 49,9% | 45,9% | 49,4% | 50,8% | 52,6% | 51,7% | 50,1% |
| 4 | 49,8% | 52,1% | 51,5% | 46,9% | 50,7% | 48,6% | 46,2% | 54,2% |

Ajustes: RX-99 — dano de míssil 62→56, laser 80→74, barragem 28→25, sobrecarga 58/40→54/36, punho 95→90, investida
72→68, agarrão 110→105; Fenrakk — andar 0,060→0,062, corte/mordida/uivo/investida mais fortes, cura da mordida 35→40;
Brakkor — andar 0,045→0,047; Kazuro — andar 0,057→0,059; Nymera — andar 0,055→0,057; Lilith — andar 0,055→0,053 e lança
65→60. Todos entre 45% e 55% nas dificuldades 2–4. Ruído estatístico ~±2,5 pontos. Ainda é balanceamento entre CPUs;
falta teste com jogadores reais.

### Balanceamento CPU × CPU (v0.4, `tools/balance.mjs`, todos os confrontos não espelhados)
**Antes** (início da v0.4, 4 lutadores, 60 partidas por confronto):

| Dificuldade | Varkhan | Lilith | Kazuro | Brakkor |
|---|---|---|---|---|
| 2 | 46,7% | 51,9% | 52,8% | 48,6% |
| 3 | 43,6% | 54,4% | 56,4% | 45,6% |
| 4 | 43,3% | 49,7% | 58,9% | 48,1% |

Com Nymera e Pestilus recém-entrados (100 partidas por confronto, antes do rebalanceamento): dif. 2 — N 56%, P 63%,
K 42%, B 41%; dif. 3 — N 62%, P 63%, B 38%; dif. 4 — N 68%, P 59%, B 37%.

**Depois** (6 lutadores, 150 partidas por confronto = 750 partidas por lutador e dificuldade):

| Dificuldade | Varkhan | Lilith | Kazuro | Brakkor | Nymera | Pestilus |
|---|---|---|---|---|---|---|
| 2 | 50,1% | 54,0% | 48,0% | 48,2% | 46,3% | 53,5% |
| 3 | 53,5% | 53,1% | 45,3% | 46,4% | 50,3% | 51,5% |
| 4 | 49,7% | 54,1% | 49,0% | 45,9% | 55,1% | 46,1% |

Ajustes: Kazuro — soco forte 54→50 e mais lento, invencibilidade da investida menor, andar mais lento, Iaijutsu
85→80→84; Varkhan — soco rápido mais rápido (início 6) e soco forte 80 com alcance maior, andar mais rápido; Brakkor —
alcance do Esmagamento, andar 0,041→0,045, tapa e punho mais rápidos; Lilith — recuo mais lento; Nymera — dano de
lança/espinhos/deslize/pico/agarrão reduzido, soco rápido e forte 1 quadro mais lentos, clone com janela menor e mais
recuperação, congelamentos mais curtos; Pestilus — veneno 4→3 por pulso e durações ~30% menores, nuvem com intervalo
maior, bomba 45→42. Ruído estatístico ~±2,5 pontos; Nymera na dif. 4 fica no limite (55,1%). Ainda é balanceamento
entre CPUs; falta teste com jogadores reais.

### Balanceamento CPU × CPU (v0.3, `tools/balance.mjs`, 12 confrontos não espelhados × 30/20 partidas)
| Dificuldade | Varkhan | Lilith | Kazuro | Brakkor |
|---|---|---|---|---|
| 2 | 41% | 60% | 54% | 44% |
| 3 | 45% | 55% | 49% | 51% |
| 4 | 35% | 47% | 63% | 56% |

Ajustes feitos para chegar aqui: dano/alcance de Kazuro reduzidos, agarrão de comando de Brakkor 150→125, hurtbox de
Brakkor 20% mais larga (alvo maior), superarmadura absorve com 80% do dano, perfil de IA de Varkhan com especiais de perto.
Varkhan segue o mais fraco na dificuldade 4 (35%) e Kazuro o mais forte (63%) — dentro da faixa aceita, mas é o
primeiro ajuste a fazer. Ainda é balanceamento entre CPUs; falta teste com jogadores reais.

### QA de navegador v0.6
`tools/qa.mjs` completo (Chromium headless), rodado depois da última alteração de código de jogo e de `npm test` (90/90): **158/160** verificações, 0 erros de console. As 16 Sentenças e os 8 supergolpes de Azrael, Seraphis, Dullahan e Magnus saíram por teclado; seleção e lista de golpes com 12 lutadores; Arcade com escada de 12 lutas até o Reflexo Sombrio. As 2 falhas foram de tempo no segundo especial da mesma luta (Arremesso da Cabeça e Quebra-Ossos), porque o QA não repetia o comando após a recuperação do golpe anterior — o jogo estava lento no SwiftShader. O harness ganhou novas tentativas; reteste só desses 2 comandos: **2/2 OK**, 0 erros. Não houve nova alteração no código do jogo depois do `npm test` e do QA completo.

### QA de navegador v0.5
`tools/qa.mjs` completo (Chromium headless), rodado depois da última alteração de código (ajuste da
escada do Arcade para 8 lutas): **116/116** verificações, 0 erros de console. Inclui as 8 Sentenças e os 4
supergolpes de RX-99 e Fenrakk, mísseis/laser/corte/mordida por teclado, seleção e lista de golpes com 8
lutadores, CPU×CPU RX-99×Fenrakk na Forja, e a regressão visual da bomba→nuvem do Pestilus.

### QA de navegador v0.4
`tools/qa.mjs` completo (Chromium headless): **91/93** verificações. As 2 falhas e os erros de console vieram de (1) a
expectativa antiga de 4 lutas na escada do Arcade (corrigida para 6) e (2) um bug real: a bomba do Pestilus virava nuvem
reaproveitando o mesmo id de projétil e o render quebrava (`opacity` de undefined). Corrigido (novo id + recriação do
visual quando o tipo muda) e revalidado num subconjunto na v0.4; a regressão do id da nuvem passou a fazer parte de
`npm test` na v0.5, e o QA completo roda de novo nesta versão.

## Placeholders desta versão
- **Personagens (8 de 12)**: modelos procedurais de primitivas Three.js, mais detalhados na v0.2. **Exceção v0.7–v0.10:** Lilith, Pestilus, Nymera e Varkhan usam o GLB do autor; a animação continua sendo retarget das poses do jogo (sem clips baked).
- **Arenas**: geometria procedural; estátuas, correntes, braseiros, Fosso e Cripta também são placeholders.
- **Áudio**: todo procedural (Web Audio); locutor usa a voz pt-BR do navegador (speechSynthesis), se existir.
- **Texturas**: geradas em canvas.
- **Finais do Arcade**: só texto.
- **v0.6 — Azrael, Seraphis, Dullahan e Magnus**: modelos procedurais (primitivas) com as mesmas limitações; asas, halo, serpentes, cajado, chama no coto, crânio na mão e faixas também são placeholders.
- **v0.5 — RX-99 e Fenrakk**: modelos procedurais (primitivas) com as mesmas limitações; mísseis, laser, faíscas,
  lua e afterimages das cinemáticas também são primitivas.
- **v0.4 — Nymera e Pestilus**: modelos procedurais (primitivas) com as mesmas limitações; ratos, corvos, nuvens e
  gelo das cinemáticas também são primitivas; Templo, Cemitério, Forja e Coração da Forja são geometria procedural.
- **v0.3 — Kazuro e Brakkor**: modelos procedurais (primitivas) com as mesmas limitações de Varkhan/Lilith; poses novas
  (katana, iaijutsu, guarda, sopro, investida, salto, comer, guardar a espada, vitória) também são placeholders.

## Escopo adiado (registrado, não cortado em silêncio)
Finalizações instantâneas e fatalidades de arena; online P2P; história, torres e sobrevivência; Krypta/progressão;
layout de toque ajustável; remapeamento das direções do gamepad; capítulos da campanha (03, 06, 08); meta completa de 24 básicos e 12 combos por
personagem; malhas separadas para desmembramento; medição de desempenho em GPU/celulares reais; GLB dos demais 8 lutadores e clips baked da Lilith, do Pestilus, da Nymera e do Varkhan; Umbra, Ghorum, Mordrek e Draven; modo online e campanha.

## Problemas conhecidos
- Desempenho só medido em Chromium headless com SwiftShader (sem GPU real). A meta de 60 qps em GTX 1050 / integrada / celular **não foi medida** nesta versão. O governador da v0.11 registra FPS médio, 1% low, frame time e memória nesse ambiente.
- As poses continuam procedurais. **v0.10:** mais keyframes (mid/recover nos golpes, extensão na passada, getup em três tempos, knockdown com pose intermediária) sobre os estilos da v0.9; ainda não há clips autorais. **v0.9:** cada lutador tem offsets de estilo (guarda, andar, pulo, intro, reações) e o animador faz blends por estado, plant fade, hang/squat e intro; ainda não há clips autorais. **v0.7:** curvas no animador (antecipação, impacto, recuperação); a Lilith e o Pestilus recebem essas poses por retarget no GLB.
- **Lilith (GLB):** v0.8 reduziu o estouro da fúria (emissive baixo e fixo, textura visível) e aumentou o balanço de vestido/cabelo; clavículas acompanham o soco. **v0.9:** twist extra da palma/ombro no soco estendido (ainda aproximado). Fatalidades que destacam membros esticam a pele do mesh único.
- **Pestilus (GLB):** retarget procedural no SmartRig (sem clips). **v0.9:** o sobretudo ganhou um balanço atrasado na coluna/peito (não há ossos de tecido; Bone_001 não é girado, para não mover as pernas). Fatalidades que destacam membros podem esticar a pele do mesh único.
- **Nymera (GLB):** retarget procedural no SmartRig (sem clips). A saia e o cabelo longo não têm ossos próprios; o balanço é atrasado na coluna/peito. As adagas são procedurais presas às mãos. Fatalidades que destacam membros podem esticar a pele do mesh único.
- **Varkhan (GLB):** retarget procedural no SmartRig (sem clips). O machado é procedural (o mesh veio de mãos vazias); as correntes do peito já estão no modelo. Bone_001 não é girado. Fatalidades que destacam membros podem esticar a pele do mesh único.
- **v0.3 — corrigido:** estátua atravessando o oponente; lista de golpes/dicas com teclas padrão após remapear.
- **v0.4 — corrigido:** a estátua deitada passava por cima de quem a derrubou (agora tomba atrás dos lutadores);
  dica do HUD do J2 com tecla fixa (Num6); cabeça do Brakkor saindo do quadro em planos fechados de cinemáticas
  (a câmera cinemática recua e mira mais alto quando há lutador alto; o QA confere a posição da cabeça na tela).
- **v0.5 — corrigido:** cinemáticas da Forja Infernal demasiado escuras (exposição mais alta e luz de preenchimento
  durante o escurecimento cinematográfico nessa arena); regressão da bomba→nuvem do Pestilus coberta em `npm test`.
- Fantasmas, clones e fragmentação usam cópias do modelo placeholder.
- O veneno não mata (para em 1 PV): por design, quem fecha o round é sempre um golpe.
- O gamepad só foi testado com um gamepad simulado no navegador (sem controle físico neste ambiente).
- O locutor depende de vozes pt-BR instaladas no sistema.
- **v0.11:** o elenco avançou (17–19 básicos e 7–8 combos por lutador) mas ainda não fecha a meta do GDD de 24 básicos e 12 combos. O QA headless desta publicação fechou **160/160** (0 erros de console). A falha intermitente do harness de gamepad (Num7/Start), vista em versões anteriores, não apareceu nesta bateria, mas segue como risco conhecido.


## v0.12
- **A — Flutuação:** causa visual (retarget do GLB, sola procedural curta, sem sombra de contato quando o shadow map cai). Correção visual em `src/render/footplant.js` + blob sempre ligado. Teste de idle/agachado/aterrissagem nos 12 lutadores.
- **B — Cenários 2.5D:** fundos pintados procedurais com parallax; props 3D e interativos preservados.
- **C — Mais cenários:** 8 arenas do GDD (Manicômio, Navio, Laboratório RX, Cemitério Congelado, Tumba das Serpentes, Floresta da Lua Sangrenta, Castelo dos Imortais, Trono do Abismo), select e Arcade. Total 12.
- **D — Correções:** chão claro do Cemitério e da Floresta; latch de gamepad; balanceamento Difícil n=10, todos entre 41,8% e 60,0% (`reports/BALANCE-v012.md`).
- **E — Vozes:** locutor Piper pt-BR processado; fallback do navegador; vozes procedurais dos 12; volume Vozes.
- **F — Golpes/combos:** cada um dos 12 lutadores passou a ter 25 golpes básicos (sem `grab_whiff`) e 12 combos, com nomes próprios. Direcionais novos: →+J, ←+J, ←+U e os que faltavam de →/←; no ar, →+K e ↓+I. Correntes LK→LK2 ligadas em Varkhan, Pestilus e RX-99 (além das já existentes). Buffer de entrada 6→8; janela de cancelamento após o último quadro ativo +16→+20. A Lista de Golpes mostra esses comandos. Ainda sem validação em GPU/celular.

## v0.12.1
- CPU passa a executar direcionais e combos do F conforme o estilo, com checagem de alcance e confirmação de acerto antes de especial de continuação.
- Lua da Floresta reposicionada para caber no quadro.
- Balanço Difícil n=10 refeito: 44,1%–55,9% (`reports/BALANCE-v0121.md`). Indicador CPU×CPU.

## Como reproduzir os testes
```bash
npm install                      # playwright-core (testes de navegador)
npx playwright-core install chromium
npm test                         # 140 testes da simulação (inclui v0.11)
node tools/balance.mjs 2 all     # W/L/D/abortado; 2 lutas por par em cada dificuldade (indicadores)
python3 -m http.server 8090 --bind 127.0.0.1 &
node tools/qa.mjs                # QA headless, prints em /workspace/sanguinarium-shots
node tools/live.mjs              # site publicado (GitHub Pages)
```
