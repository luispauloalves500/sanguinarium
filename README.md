# SANGUINARIUM — Pacto de Sangue (v0.12.1)

Jogo de luta 2.5D de fantasia sombria (18+) feito com **Three.js** (incluído em `vendor/`, funciona offline).
Conteúdo: **Varkhan, o Carrasco**, **Lilith, a Bruxa Carmesim**, **Kazuro, o Samurai Amaldiçoado**, **Brakkor, o Devorador**,
**Nymera, a Rainha Glacial**, **Pestilus, o Médico da Peste**, **RX-99, a Máquina de Extermínio**, **Fenrakk, a Besta Lunar**,
**Azrael, o Anjo Caído**, **Seraphis, a Imperatriz das Serpentes**, **Dullahan, o Cavaleiro Sem Cabeça** e **Magnus, o Quebra-Ossos**;
arenas **Coliseu Carmesim**, **Catedral Profana**, **Templo dos Samurais Mortos**, **Forja Infernal**, **Manicômio Abandonado**, **Navio dos Condenados**, **Laboratório RX**, **Cemitério Congelado**, **Tumba das Serpentes**, **Floresta da Lua Sangrenta**, **Castelo dos Imortais** e **Trono do Abismo**, cada uma com elementos interativos e uma transição para um segundo cenário;
Modo Arcade (escada de 12 lutas com final por personagem), 1 jogador vs CPU (5 dificuldades), 2 jogadores locais,
treinamento, controles de toque e gamepad, remapeamento de teclado (J1 e J2) e de gamepad, sangue com poças
persistentes, ferimentos progressivos, **48 Sentenças de Sangue** (4 por personagem) e **2 supergolpes por personagem**.

**Jogue no navegador:** https://luispauloalves500.github.io/sanguinarium/

> **Lilith**, **Pestilus**, **Nymera** e **Varkhan** usam o modelo GLB do autor, animado com o sistema de poses do jogo (retarget procedural, sem clips baked). Os outros 8 lutadores ainda são placeholders de primitivas 3D (ver `CHECKPOINTS.md`).

## Novidades da v0.12.1
- **CPU:** usa os golpes direcionais e os combos do F, com peso pelo estilo (agressivos preferem frente, zoners preferem recuo), só no alcance do golpe, e especiais de continuação só com confirmação de acerto. No salto de entrada pode usar o aéreo direcional.
- **Floresta:** a lua vermelha desceu para a faixa de céu visível, sem corte pelo HUD.
- **Balanço Difícil n=10** depois do F: os 12 entre 44,1% e 55,9% (`reports/BALANCE-v0121.md`).

## Novidades da v0.12.0
- **Pés no chão:** os lutadores pareciam flutuar porque o corpo dos GLB não acompanhava o comprimento das pernas no retarget, o `d.foot` procedural era menor que a sola real, e a sombra de contato sumia quando o preset cortava o shadow map. O ajuste visual (`src/render/footplant.js`) planta a sola no chão (só no visual; a simulação continua em y=0) e a mancha de contato fica sempre visível, inclusive no preset baixo.
- **Arenas 2.5D:** fundo 2D procedural em camadas com parallax e chão, pilares, tochas e adereços 3D na frente. As 4 arenas anteriores foram refeitas nesse padrão. Entraram 8 arenas do GDD, no select e no Arcade: Manicômio Abandonado, Navio dos Condenados, Laboratório RX, Cemitério Congelado, Tumba das Serpentes, Floresta da Lua Sangrenta, Castelo dos Imortais e Trono do Abismo. O chão do Cemitério Congelado é gelo claro; o da Floresta é terra iluminada.
- **Vozes de jogo de luta:** locutor grave com clips `.ogg`/`.mp3` (Piper, voz pt_BR-edresson-low, CC BY 4.0), preload, e `speechSynthesis` pt-BR como fallback. Os 12 lutadores têm vocalizações procedurais (ataque, dano, derrota, vitória). Volume separado **Vozes** nas opções, além de **Voz do locutor**. Licença em `assets/audio/announcer/LICENSE.txt`.
- **Golpes e combos (F):** 25 básicos e 12 combos por lutador, direcionais de comando no chão e no ar, buffer 8 e janela de cancelamento maior. A Lista de Golpes mostra esses comandos.
- **Correções:** latch de borda do gamepad para toques curtos; rebalanceamento CPU×CPU no Difícil (n=10 por par, 220 lutas por lutador) com os 12 entre 41,8% e 60,0% — ver `reports/BALANCE-v012.md`.

## Novidades da v0.11.0
- **Combate:** andada com aceleração/desaceleração por peso, avanço rápido e golpe com impulso no dash, troca de lado com atraso de 3 quadros. Hurtboxes segmentadas (cabeça, tronco, braços, pernas) independentes dos GLB, com overlay de depuração (`?boxes=1` ou `SANG.debug.setBoxes(true)`). Cada lutador ganhou golpes de comando únicos, ataque ao levantar e novas rotas de combo no chão e no ar (ainda abaixo da meta do GDD de 24 básicos e 12 combos). Especiais lentos só cancelam após confirmação de acerto; escala de dano e ricochete de parede (uma vez por combo).
- **Defesa e impacto:** recuo na esquiva para trás e no bloqueio, aviso de punição, hit-stop e tremor proporcionais à força, sons por categoria (soco, chute, arma, poder), reações direcionais. Opções de reduzir tremor e flash preservadas.
- **Treino avançado:** histórico de comandos, frame data, dano, desafios de combo, caixas (H), reinício (R), boneco parado/defensivo/agressivo/no pulo (F), auto-defesa (B), energia cheia/vazia/mantida (T), gravação/reprodução (G), prática de supers e fatalidades (V).
- **HUD:** dano recente na barra, avisos de contra-ataque, punição, defesa perfeita e quebra de combo; estatísticas detalhadas no fim da luta.
- **IA e netcode (preparação):** a CPU observa padrões visíveis, confirma combos, evita especiais fora de alcance e não lê a fila de comandos do jogador. Há serialização determinística, replay, checagem de divergência e placar W/L/D no `tools/balance.mjs`. O multiplayer online completo ainda não entra nesta versão.
- **Desempenho:** o governador mede FPS médio, 1% low, frame time e memória, e restaura sombras com folga. Medição apenas em Chromium headless com SwiftShader — GTX 1050, gráficos integrados e celulares **não foram medidos**.

## Novidades da v0.10.0
- **Nymera no modelo do autor:** o placeholder foi substituído pelo GLB rigged (`assets/models/nymera.glb`, texturas 1024, ~3,0 MB). Idle, andar, golpes, lança de gelo, transformação Coroa Glacial e fatalidades rodam pelo animador do jogo no esqueleto SmartRig, no estilo próprio da Rainha Glacial. As adagas de gelo (o mesh não as traz) ficam presas às mãos. A fúria usa um brilho ciano baixo para a textura de gelo não estourar. Se o arquivo não carregar, o jogo volta ao placeholder.
- **Varkhan no modelo do autor:** o placeholder foi substituído pelo GLB rigged (`assets/models/varkhan.glb`, texturas 1024, ~3,0 MB). O mesh tem capuz, máscara, correntes no peito e uma cabeça (não é o Dullahan). O machado do Carrasco é procedural e fica preso à mão, porque o modelo veio de mãos vazias; as chamas da fúria "Carrasco do Inferno" acendem na lâmina, com emissive laranja baixo para a armadura continuar visível. Bone_001 (pai da coluna e das pernas) não é girado para pano. Fallback ao placeholder se o GLB falhar.
- **Animações de todos os 12:** mais keyframes nos básicos, especiais, supers, reações, knockdown, getup, intro, vitória e fatalidades (poses intermediárias e de recuperação, passada com extensão, getup em três tempos), mantendo os estilos distintos da v0.9.

## Novidades da v0.9.0
- **Cada lutador tem um estilo próprio** (GDD §4): postura de guarda, andar, ritmo dos golpes, pulo, reações, intro e vitória não reaproveitam a mesma pose. Kazuro luta baixo e corta rápido; Brakkor é pesado e lento; Fenrakk fica agachado e feral; Seraphis flutua; RX-99 é rígido e mecânico; Magnus é o Quebra-Ossos (guarda de boxe, luta colado — não é mago). Tabela em `CHECKPOINTS.md`.
- **Animações mais naturais:** blends por estado (sem o "pop" da troca), IK dos pés que solta aos poucos no andar, pulo com agachamento e hang no ápice, intro visível, reações que viram ou tropeçam conforme o golpe.
- **Jogabilidade:** buffer de ataque de 6 quadros (vale no quadro da recuperação), especiais com janela de comando mais tolerante, IA com fintas e pausas (não só andar para frente), pulo/andar/agachamento de pulo distintos por arquétipo. Balanceamento CPU×CPU na dif. 2: todos entre 45% e 55%.
- **GLB:** palma/ombro da Lilith e do Pestilus viram um pouco para baixo no soco; o sobretudo do Pestilus balança atrasado na coluna/peito (sem girar o osso que move as pernas).

## Novidades da v0.8.0
- **Lilith:** a fúria "Rainha do Sangue" deixou de estourar numa silhueta vermelha (a textura continua visível); vestido e cabelo balançam mais; as clavículas acompanham o soco para ele não parecer guarda.
- **Pestilus no modelo do autor:** o placeholder foi substituído pelo GLB rigged enviado (`assets/models/pestilus.glb`, texturas 1024, ~2,4 MB). Idle, andar, golpes, bomba tóxica, nuvem, transformação Peste Encarnada e fatalidades rodam pelo animador do jogo no esqueleto SmartRig. A fúria usa um brilho verde baixo para a textura não sumir. Se o arquivo não carregar, o jogo volta ao placeholder.

## Novidades da v0.7.0
- **Animações com mais peso:** o animador passou a usar curvas por golpe (antecipação, impacto com overshoot, follow-through e recuperação), andar de 4 tempos com transferência de peso, idle com respiração, reações diferentes para golpe leve/pesado/lançamento, e a pose congela no hit-stop.
- **Poderes e impacto:** zoom curto da câmera (punch) em hits pesados, supers, fúria e nocaute; rastros na ponta da arma/mão (desligados na qualidade baixa); alongamento rápido (smear) no impacto; tetos de partículas menores no preset baixo.
- **Lilith no modelo do autor:** o placeholder procedural foi substituído pelo GLB rigged enviado (`assets/models/lilith.glb`). Idle, andar, golpes, supers, transformação, reações a hit e fatalidades rodam pelo animador do jogo no esqueleto SmartRig. Se o arquivo não carregar, o jogo volta ao placeholder. A animação continua sendo retarget de poses, não clips gravados no modelo.

## Novidades da v0.6.0
- **Azrael, o Anjo Caído** — cortes alados, **raios celestes** que paralisam, mergulho aéreo, asas cortantes, investida, antiaéreo e teletransporte (Ascensão).
- **Seraphis, a Imperatriz das Serpentes** — **serpentes venenosas**, tempestade de areia, maldição que prende, ninho-armadilha, constrição (agarrão de comando), deslize baixo e picada antiaérea.
- **Dullahan, o Cavaleiro Sem Cabeça** — chama negra, investida fantasma com **superarmadura**, gume espectral, **arremesso da própria cabeça** (teleguiado), cavalgada, pisoteio, chamado da cavalaria e passo umbral.
- **Magnus, o Quebra-Ossos** — lutador corpo a corpo, sem projéteis: soco em cruz e investida de ombro com **superarmadura**, **Quebra-Ossos** (agarrão de comando), contra-punho, rajada de punhos, martelo, gancho antiaéreo e pisão baixo.
- Cada um com 8 especiais + EX, 2 supergolpes, transformação, 4 Sentenças com câmera cinematográfica, IA, final de Arcade, lista de golpes e seleção. Arcade com 12 lutas.
- **Seleção** com 12 cartões: grade com rolagem no desktop e no celular.
- **Balanceamento** com 12 lutadores: a maioria entre 45% e 55% (CPU×CPU, dif. 2–4); Magnus e Nymera ainda saem um pouco da faixa nos extremos (ver `CHECKPOINTS.md`).

## Novidades da v0.5.0
- **RX-99, a Máquina de Extermínio** — experimento militar: **mísseis teleguiados** (EX dispara rajada), **laser de corte**,
  punhos e investida hidráulicos com **superarmadura**, **sobrecarga elétrica** que paralisa, barragem de mísseis,
  canhão de plasma (antiaéreo) e propulsão (teletransporte).
- **Fenrakk, a Besta Lunar** — licantropo rápido: corte lunar em dois golpes, **salto do predador** (por cima),
  **mordida que recupera vida**, uivo da lua, dança das garras (5 golpes), investida bestial, garra do céu (antiaéreo)
  e salto das sombras (teletransporte).
- Cada um com 8 especiais + EX, 2 supergolpes, transformação, 4 Sentenças com câmera cinematográfica, IA, final de
  Arcade, lista de golpes e seleção. Arcade com 8 lutas.
- **Forja Infernal:** cinemáticas mais claras (exposição e preenchimento de luz; o escurecimento padrão deixava as
  sentenças ilegíveis nessa arena).
- **Correção confirmada:** a bomba do Pestilus que vira nuvem troca o id do projétil (teste de regressão em `npm test`).
- **Balanceamento** com 8 lutadores: todos entre 45% e 55% (CPU×CPU, dif. 2–4). Ver tabela em `CHECKPOINTS.md`.

## Novidades da v0.4.0
- **Nymera, a Rainha Glacial** — assassina de controle: lança de gelo (EX congela), espinhos no alvo, **armadilha de
  gelo** no chão (imbloqueável, congela), clone congelado (contra-ataque), deslize baixo, garra antiaérea, nevasca e
  passo glacial (teletransporte). Congelamentos prendem o oponente num **bloco de gelo**.
- **Pestilus, o Médico da Peste** — alquimista de área: **bomba tóxica em arco que vira nuvem**, **nuvem corrosiva**
  persistente, **veneno** (dano por tempo, para em 1 PV) na seringa, bisturi e frascos, enxame de ratos (baixo), corvos
  por cima, explosão miasmática.
- Cada um com 8 especiais + EX, 2 supergolpes, transformação, 4 Sentenças com câmera cinematográfica, IA, final de
  Arcade, lista de golpes e seleção.
- **Arenas do GDD:** Templo dos Samurais Mortos (Espírito Ancestral, Estátua do Guardião destrutível, transição para o
  Cemitério dos Ronins) e Forja Infernal (Corrente da Forja, Boca da Fornalha, transição para o Coração da Forja).
- **Remapeamento do Jogador 2 e do gamepad** (Opções → Controles: Teclado J1/J2, Gamepad J1/J2).
- **Correções:** dica do HUD do J2 com a tecla real; cabeça do Brakkor no quadro em cinemáticas; estátua da Catedral
  não atravessa mais quem a derrubou.
- **Balanceamento** com 6 lutadores: todos entre 45% e 55% (CPU×CPU, dif. 2–4). Arcade com 6 lutas.

## Novidades da v0.3.0
- **Kazuro, o Samurai Amaldiçoado** — espadachim veloz: cortes espectrais (projétil), investida com invencibilidade,
  iaijutsu, contra-ataque (Lâmina Reflexa), dança de 5 cortes, duplicata sombria, antiaéreo e teletransporte.
- **Brakkor, o Devorador** — demônio gigante: agarrões de comando (Esmagamento; Devorar cura), investida e punho com
  **superarmadura**, bola de fogo, sopro infernal, salto esmagador (por cima) e **terremoto** (baixo; pule).
- Cada um com 8 especiais (+ potencializados), 2 supergolpes, transformação, 4 Sentenças de Sangue com câmera
  cinematográfica, IA própria, final de Arcade e entrada na lista de golpes/seleção.
- **Correções da v0.2:** a Estátua do Carrasco colide e tira o oponente de baixo dela; cambalhota e quedas mais suaves;
  lista de golpes, controles e dicas mostram as **teclas remapeadas**.
- Arcade com 4 lutas (3 rivais + Reflexo Sombrio). Balanceamento CPU×CPU entre os 4 (ver `CHECKPOINTS.md`).

## Novidades da v0.2.0
- **Correções:** pernas ao ajoelhar/agachar/estocada (IK de duas articulações com pés plantados e planos), lanças do
  Ritual Proibido finas com ponta farpada, cabeça decepada legível (coto, brilho, rastro de sangue e câmera que a segue).
- **Desempenho:** qualidade **Automática** (padrão) com resolução dinâmica (baixa quando cai de ~52 qps; desliga sombras
  só em último caso), preset baixo automático no celular, luz de clarão reutilizada (sem recompilar shaders no meio
  da luta), pré-compilação de shaders, opção “Mostrar qps”.
- **Visual:** Varkhan com placa peitoral com caveira, correntes penduradas, ombreiras com espetos, capa rasgada com
  física de mola e machado maior em crescente (chamas na Fúria); Lilith com corpete dourado, saia em painéis que seguem
  as pernas, mangas de sino, garras, cabelo com mola e orbes de sangue orbitando. Animações com molas secundárias.
- **Conteúdo:** Sentenças 3 e 4 por personagem; 2º supergolpe por personagem (Tribunal dos Condenados; Sabá Sangrento);
  arenas interativas e transições; Modo Arcade; remapeamento de teclas do Jogador 1.

## Como rodar

O jogo é uma pasta estática. Abra um servidor na pasta (módulos ES não funcionam via `file://`):

```bash
python3 -m http.server 8080      # depois abra http://localhost:8080
# ou
npx serve .
```

No celular, use o link do GitHub Pages acima ou o endereço da rede local (`http://IP-do-PC:8080`), em paisagem.

## Controles (padrão; J1, J2 e gamepads podem ser remapeados em Opções)

| Ação | Jogador 1 | Jogador 2 | Toque |
|---|---|---|---|
| Movimento | W A S D (setas no modo 1P) | Setas | Direcional virtual |
| Soco rápido / forte | J / K | Num1 / Num2 (Insert / Home) | SR / SF |
| Chute rápido / forte | U / I | Num4 / Num5 (Delete / End) | CR / CF |
| Bloqueio (segurar; agachado bloqueia baixos) | L | Num3 (PageDown) | DEF |
| Agarrão (e escapar de agarrão) | O | Num6 (PageUp) | AGR |
| Esquiva | Espaço | Num0 (Shift direito) | ESQ |
| Especial simplificado (+ direção) | P | Num+ (Enter) | ESP |
| Especial potencializado (1 barra) | comando + J+K | | |
| Supergolpe 1 (2 barras) | U + I | | ESP + ↑ |
| **Supergolpe 2 (2 barras)** | **↓ + U + I** | | **ESP + ↗** |
| **Elemento da arena** | **↑ + O** perto da borda, de costas para ela | | ↑ + AGR |
| Transformação (Fúria cheia) | L + O | | |
| Quebra de combo (2 barras) | Espaço + L durante o combo sofrido | | |
| Pausa | Esc | | botão II |

Comandos de especiais (relativos ao lado do lutador): `↓→`, `↓←`, `←→`, `↓↓` + Soco/Chute. A lista completa
(dano, início, vantagem no bloqueio, supergolpes, combos, fatalidades e arenas) está no menu **Lista de Golpes**.

### Supergolpes
| Personagem | Supergolpe 1 (U + I) | Supergolpe 2 (↓ + U + I) |
|---|---|---|
| Varkhan | Execução Carmesim | **Tribunal dos Condenados** (médio, alcance longo; carrascos espectrais) |
| Lilith | Eclipse Sangrento | **Sabá Sangrento** (golpe **baixo**: defenda agachado; pentagrama e lanças) |
| Kazuro | Tempestade de Lâminas | Despertar do Oni (a entidade gigante corta três vezes) |
| Brakkor | Apocalipse Ígneo (meteoros e pilar de fogo) | **Banquete do Devorador** (agarrão imbloqueável de curto alcance; cura 80) |
| Nymera | **Inverno Eterno** (nevasca e lanças; prende no gelo) | **Túmulo de Gelo** (sarcófago de estacas que implode) |
| Pestilus | **Pandemia** (nuvem pestilenta) | **Praga Negra** (revoada de corvos) |
| RX-99 | **Protocolo Ômega** (barragem de mísseis e laser) | **Núcleo Crítico** (sobrecarga do reator) |
| Fenrakk | **Caçada Noturna** (saltos e garras) | **Lua de Sangue** (uivo e lua vermelha) |
| Azrael | **Queda do Éden** (mergulho e raios) | **Evangelho Negro** (julgamento de luz negra) |
| Seraphis | **Império das Serpentes** (ninho e veneno) | **Sarcófago de Areia** (sepulta o oponente) |
| Dullahan | **Hoste Sem Cabeça** (cavalaria espectral) | **Ceifador da Estrada** (corte final da espada) |
| Magnus | **Tempestade de Punhos** (rajada e gancho) | **Quebra-Coluna** (agarrão que parte a espinha) |

### Especiais dos novos lutadores
| Comando | Kazuro | Brakkor |
|---|---|---|
| `↓→` + Soco (ESP) | Corte Espectral (projétil) | Bola de Fogo Infernal |
| `↓→` + Chute (ESP + →) | Investida Relâmpago | Investida do Touro (superarmadura) |
| `↓←` + Soco | Iaijutsu do Vazio | Esmagamento (agarrão de comando, ESP + ←) |
| `↓←` + Chute | Lâmina Reflexa (contra-ataque, ESP + ←) | Sopro Infernal (4 golpes) |
| `←→` + Soco | Dança das Mil Lâminas (5 cortes) | Punho de Magma (superarmadura) |
| `←→` + Chute | Duplicata Sombria | Salto Esmagador (por cima) |
| `↓↓` + Soco (ESP + ↓) | Lâmina Ascendente (antiaéreo) | Terremoto (baixo) |
| `↓↓` + Chute | Passo das Sombras (teletransporte) | Devorar (agarrão que cura 60) |

| Comando | Nymera | Pestilus |
|---|---|---|
| `↓→` + Soco (ESP) | Lança de Gelo (EX congela) | Bomba Tóxica (arco → nuvem) |
| `↓→` + Chute (ESP + →) | Deslize Glacial (baixo) | Bisturi Corrompido (envenena) |
| `↓←` + Soco | Espinhos Glaciais (no alvo) | Nuvem Corrosiva (persistente) |
| `↓←` + Chute (ESP + ↓) | Armadilha de Gelo (imbloqueável) | Enxame de Ratos (baixo, ESP + ↓) |
| `←→` + Soco (ESP + ←) | Clone Congelado (contra-ataque) | Seringa Venenosa |
| `←→` + Chute | Garra do Inverno (antiaéreo) | Corvos da Peste (por cima) |
| `↓↓` + Soco | Nevasca (4 golpes) | Explosão Miasmática (antiaéreo, ESP + ←) |
| `↓↓` + Chute | Passo Glacial (teletransporte) | Frasco Ácido (2 golpes) |

| Comando | RX-99 | Fenrakk |
|---|---|---|
| `↓→` + Soco (ESP) | Míssil Teleguiado (EX rajada) | Corte Lunar (2 golpes) |
| `↓→` + Chute (ESP + →) | Investida do Pistão (superarmadura) | Salto do Predador (por cima) |
| `↓←` + Soco | Laser de Corte | Mordida da Besta (cura) |
| `↓←` + Chute (ESP + ↓) | Sobrecarga Elétrica (paralisa) | Uivo da Lua |
| `←→` + Soco | Punho Hidráulico (superarmadura) | Dança das Garras (5 golpes) |
| `←→` + Chute | Barragem de Mísseis | Investida Bestial |
| `↓↓` + Soco (ESP + ←) | Canhão de Plasma (antiaéreo) | Garra do Céu (antiaéreo) |
| `↓↓` + Chute | Propulsão de Combate (teletransporte) | Salto das Sombras (teletransporte) |

| Comando | Azrael | Seraphis |
|---|---|---|
| `↓→` + Soco (ESP) | Corte Alado (projétil) | Serpente Venenosa (baixo, envenena) |
| `↓→` + Chute (ESP + →) | Mergulho Celeste (por cima) | Dança da Serpente |
| `↓←` + Soco | Raio Celeste (paralisia) | Tempestade de Areia (nuvem) |
| `↓←` + Chute | Asas Cortantes | Maldição Ancestral (prende) |
| `←→` + Soco | Investida Serafim | Ninho de Víboras (armadilha, ESP + ↓) |
| `←→` + Chute | Asa Ascendente (antiaéreo, ESP + ↓) | Constrição (agarrão de comando) |
| `↓↓` + Soco | Juízo do Raio (área, paralisia) | Picada do Céu (antiaéreo, ESP + ←) |
| `↓↓` + Chute | Ascensão (teletransporte) | Deslize de Areia (baixo) |

| Comando | Dullahan | Magnus |
|---|---|---|
| `↓→` + Soco (ESP) | Chama Negra | Soco em Cruz |
| `↓→` + Chute (ESP + →) | Investida Fantasma (superarmadura) | Investida de Ombro (superarmadura) |
| `↓←` + Soco | Gume Espectral | Quebra-Ossos (agarrão de comando, ESP + ←) |
| `↓←` + Chute (ESP + ↓) | Arremesso da Cabeça (teleguiado) | Contra-Punho |
| `←→` + Soco | Cavalgada Espectral (superarmadura) | Rajada de Punhos (5 golpes) |
| `←→` + Chute | Pisoteio Fantasma (por cima) | Martelo Brutal (por cima, superarmadura) |
| `↓↓` + Soco (ESP + ←) | Chamado da Cavalaria (baixo) | Gancho Devastador (antiaéreo, ESP + ↓) |
| `↓↓` + Chute | Passo Umbral (teletransporte) | Pisão do Carrasco (baixo, superarmadura) |

### Sentenças de Sangue (após “FINALIZE-O!” no último round)
| Personagem | Sentença | Comando | Distância | Toque |
|---|---|---|---|---|
| Varkhan | Execução Real | `↓ → ↓ + K` | perto | ESP |
| Varkhan | Machado da Condenação | `← → ← + I` | longe | ESP + ↓ |
| Varkhan | **Correntes do Suplício** | `→ ← → + J` | média | ESP + → |
| Varkhan | **Ruptura Infernal** | `↓ ↓ ↓ + U` | perto | ESP + ← |
| Lilith | Explosão Carmesim | `↓ → → + K` | média | ESP |
| Lilith | Ritual Proibido | `← ← ↓ + I` | perto | ESP + ↓ |
| Lilith | **Beijo da Morte** | `→ → ↓ + J` | perto | ESP + → |
| Lilith | **Chuva de Lanças Final** | `← ↓ ← + U` | longe | ESP + ← |
| Kazuro | Mil Cortes | `→ ← → + K` | perto | ESP |
| Kazuro | Último Suspiro | `← ← → + I` | média | ESP + ↓ |
| Kazuro | Corte Fantasma | `↓ ← ↓ + J` | perto | ESP + → |
| Kazuro | Possessão Oni | `→ ↓ → + U` | longe | ESP + ← |
| Brakkor | Devorador de Almas | `↓ ↓ → + K` | colado/perto | ESP |
| Brakkor | Fornalha Infernal | `← → ↓ + I` | perto/média | ESP + ↓ |
| Brakkor | Esmagamento Sísmico | `↓ → → + U` | média | ESP + → |
| Brakkor | Rasgo Duplo | `→ → ← + J` | colado | ESP + ← |
| Nymera | Estilhaços Humanos | `↓ → ↓ + K` | perto | ESP |
| Nymera | Frio Absoluto | `← → → + I` | longe | ESP + ↓ |
| Nymera | **Coração de Gelo** | `→ → ← + J` | colado | ESP + → |
| Nymera | **Prisão Cristalina** | `↓ ↓ → + U` | média | ESP + ← |
| Pestilus | Decomposição | `↓ ← ↓ + K` | perto/média | ESP |
| Pestilus | Último Experimento | `→ ← → + I` | colado | ESP + ↓ |
| Pestilus | **Enxame Faminto** | `← ← → + J` | longe | ESP + → |
| Pestilus | **Dissecação** | `↓ ↓ ← + U` | perto | ESP + ← |
| RX-99 | Desmontagem Total | `↓ → ↓ + K` | perto | ESP |
| RX-99 | Incineração | `← → → + I` | longe | ESP + ↓ |
| RX-99 | **Sucata Humana** | `→ → ← + J` | colado | ESP + → |
| RX-99 | **Eletrocussão Total** | `↓ ↓ → + U` | média | ESP + ← |
| Fenrakk | Banquete Lunar | `↓ → ↓ + K` | perto | ESP |
| Fenrakk | Fúria Selvagem | `← → ← + I` | perto | ESP + ↓ |
| Fenrakk | **Lua Vermelha** | `→ → ← + J` | longe | ESP + → |
| Fenrakk | **Despedaçamento** | `↓ ↓ ← + U` | perto | ESP + ← |
| Azrael | Julgamento Divino | `↓ → ↓ + K` | perto | ESP |
| Azrael | Asas da Morte | `← → ← + I` | perto | ESP + ↓ |
| Azrael | **Queda do Céu** | `→ → ← + J` | longe | ESP + → |
| Azrael | **Crucifixão de Luz** | `↓ ↓ ← + U` | perto | ESP + ← |
| Seraphis | Ninho Mortal | `↓ → ↓ + K` | perto | ESP |
| Seraphis | Maldição da Areia | `← → ← + I` | perto | ESP + ↓ |
| Seraphis | **Coroa de Víboras** | `→ → ← + J` | longe | ESP + → |
| Seraphis | **Enterro de Areia** | `↓ ↓ ← + U` | perto | ESP + ← |
| Dullahan | Colecionador de Cabeças | `↓ → ↓ + K` | perto | ESP |
| Dullahan | Cavalgada Final | `← → ← + I` | perto | ESP + ↓ |
| Dullahan | **Fogueira Negra** | `→ → ← + J` | longe | ESP + → |
| Dullahan | **Corte do Limiar** | `↓ ↓ ← + U` | perto | ESP + ← |
| Magnus | Fragmentação | `↓ → ↓ + K` | perto | ESP |
| Magnus | Punho do Carrasco | `← → ← + I` | perto | ESP + ↓ |
| Magnus | **Jaula de Costelas** | `→ → ← + J` | longe | ESP + → |
| Magnus | **Esmagamento de Crânio** | `↓ ↓ ← + U` | perto | ESP + ← |

### Arenas interativas (desligáveis em Opções → “Perigos e transições de arena”)
- **Corrente do Muro** (Coliseu/Fosso): `↑ + O` de costas para a borda — salta por cima do oponente.
- **Estátua do Carrasco** (Catedral/Cripta): `↑ + O` de costas para a borda — a estátua tomba sobre o oponente
  (90 de dano, golpe alto: bloqueie em pé; uma por lado por round).
- **Poço de Lava / Braseiro Profano**: derrubar o oponente perto da borda causa +50 de dano.
- **Espírito Ancestral** (Templo/Cemitério): `↑ + O` de costas para o altar — um samurai fantasma atravessa a arena
  (uma vez por lado por round).
- **Estátua do Guardião** (Templo): derrubar o oponente na borda quebra a estátua sobre ele (dano extra, uma por lado).
- **Corrente da Forja** (Forja/Coração): `↑ + O` de costas para a borda — balança e chuta o oponente (bloqueável).
- **Boca da Fornalha**: lava na borda da Forja (+50 em derrubada).
- **Transição**: golpe pesado que derruba (ex.: rasteira `↓ + I`) colado à borda arremessa o oponente para o
  **Fosso do Coliseu**, a **Cripta Profana**, o **Cemitério dos Ronins** ou o **Coração da Forja** (+70 de dano, uma
  vez por luta). A luta continua no novo cenário.

### Modo Arcade
Escolha o lutador e enfrente 12 lutas (os outros 11 lutadores nas arenas → Reflexo Sombrio, com dificuldade crescente). Derrota
permite continuar a mesma luta; vencer a última mostra o final do personagem.


### Treinamento (atalhos)
No modo Treinamento: **R** reinicia as posições, **H** liga/desliga as caixas, **F** troca o comportamento do boneco, **B** auto-defesa, **T** configura a energia, **G** grava ou reproduz comandos, **Y** passa o desafio de combo, **V** alterna prática de combate / supergolpes / fatalidades.


## Áudio e vozes

O locutor usa amostras `.ogg`/`.mp3` em `assets/audio/announcer/`, geradas offline
com [Piper](https://github.com/rhasspy/piper) (MIT) e a voz **pt_BR-edresson-low**
treinada no [TTS-Portuguese-Corpus](https://github.com/Edresson/TTS-Portuguese-Corpus)
de Edresson Casanova (**CC BY 4.0**; modelo afinado a partir da voz Ryan, inglês).
O tom foi abaixado e processado com ffmpeg (compressão e eco de arena). A voz
pt-BR do navegador (`speechSynthesis`) permanece como fallback. As vocalizações
dos 12 lutadores são sintéticas (Web Audio: formantes e ruído filtrado; RX-99
robótico, Fenrakk com rosnado, Dullahan com eco espectral, Seraphis com sibilo),
com variação aleatória e limite de vozes simultâneas. Volumes: **Voz do locutor**
e **Vozes** nas opções. Nenhuma amostra de Mortal Kombat foi usada. Para
regenerar os clips: `tools/gen-announcer.sh` (requer o binário Piper e o modelo,
não versionados). Licença completa em `assets/audio/announcer/LICENSE.txt`.

## Desenvolvimento

```bash
npm test                 # testes automatizados da simulação (node --test)
node tools/balance.mjs 2 all  # balanceamento CPU×CPU (W/L/D/abortado; `2 all` = 2 lutas por par em todas as dificuldades)
node tools/qa.mjs        # QA no Chromium headless (precisa de servidor em http://127.0.0.1:8090)
node tools/live.mjs      # verifica o site publicado (GitHub Pages) sem erros de console
python3 tools/build.py   # gera /workspace/sanguinarium-build.zip
```

Ferramentas de inspeção visual: `tools/poseshot.mjs` (poses), `tools/cineshot.mjs` (cinemáticas),
`tools/arenashot.mjs` (elementos de arena).

Estrutura: `src/combat` (dados de golpes, entrada, simulação determinística 60 Hz, regras de arena em `arena.js`),
`src/hitboxes`, `src/ai`, `src/animation` (poses e máquina de estados), `src/characters` (modelos), `src/render`
(cena/arenas/VFX/desempenho), `src/blood`, `src/fatalities` (timelines), `src/camera`, `src/audio` (Web Audio
procedural), `src/input`, `src/ui`, `src/modes` (Arcade).

## Capturas

Veja `docs/screenshots/` e `docs/qa-report.json`.

![Seleção com 12 lutadores](docs/screenshots/30-selecao-12-lutadores.png)
![Azrael: Julgamento Divino](docs/screenshots/64-fatalidade-julgamento_divino.png)
![Seraphis: Ninho Mortal](docs/screenshots/68-fatalidade-ninho_mortal.png)
![Dullahan: Colecionador de Cabeças](docs/screenshots/72-fatalidade-colecionador_cabecas.png)
![Magnus: Fragmentação](docs/screenshots/76-fatalidade-fragmentacao.png)
![RX-99: Incineração na Forja](docs/screenshots/57-fatalidade-incineracao.png)
![Fenrakk: Banquete Lunar](docs/screenshots/60-fatalidade-banquete_lunar.png)
![Nymera: Estilhaços Humanos](docs/screenshots/48-fatalidade-estilhacos_humanos.png)
![Pestilus: Último Experimento](docs/screenshots/53-fatalidade-ultimo_experimento.png)
![Kazuro: Mil Cortes](docs/screenshots/40-fatalidade-mil_cortes.png)
![Brakkor: Fornalha Infernal](docs/screenshots/45-fatalidade-fornalha_infernal.png)
![Sentença de Sangue: Correntes do Suplício](docs/screenshots/17-fatalidade-correntes_suplicio.png)
![Transição para o Fosso do Coliseu](docs/screenshots/25-arena-transicao-fosso.png)
