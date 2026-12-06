# CHANGELOG — SANGUINARIUM v0.11.0 "Combat Evolution"

Base: v0.10.0 (`e5ba89b`). Modelos GLB atuais e placeholders procedurais foram mantidos.

## A — Netcode (preparação) e placar
- `src/combat/net.js`: serialização, restore, replay, `checkDivergence`, `matchOutcome`.
- Histórico de entradas por quadro; eventos visuais fora do estado lógico.
- `tools/balance.mjs` conta vitórias, derrotas, empates e partidas interrompidas (taxa = W/(W+L)).

## B — Colisões e movimentação
- Hurtboxes segmentadas (cabeça, tronco, braços, pernas) independentes de GLB.
- Overlay de depuração (`?boxes=1`, `SANG.debug.setBoxes`).
- Aceleração/desaceleração por peso, dash, golpe com impulso, troca de lado em 3 quadros, amortecimento nas bordas.

## C — Defesa, golpes e combos
- Golpes de comando únicos por lutador, ataque ao levantar, rotas aéreas jlp→jhp.
- Confirmação de acerto para cancelar especiais lentos; escala de dano refinada; ricochete de parede 1× por combo.
- Recuo defensivo (esquiva para trás, bloqueio) e aviso de punição.
- Progresso rumo a 24/12: cerca de 17–19 básicos e 7–8 combos — a meta do GDD permanece aberta.

## D — Impacto e HUD
- Hit-stop e tremor proporcionais; reações direcionais; sons por categoria; recuo de peso do atacante.
- Opções de reduzir tremor e flash preservadas.
- Dano recente, avisos de contra-ataque / punição / defesa perfeita / quebra; estatísticas finais ampliadas.

## E — Treino avançado
- Histórico, frame data, dano, desafios, caixas, reinício, boneco (parado/defesa/agressivo/pulo), auto-defesa, energia configurável, gravação/reprodução, prática de supers e fatalidades.

## F — IA e balanceamento
- Padrões observáveis, confirmação de combo, alcance, variação, uso de esquiva/agarrão/energia/fúria; a IA não lê a fila de comandos do jogador.
- Ajustes leves de perfil (Pestilus, Brakkor, Azrael, Lilith, Dullahan).
- Relatório: `reports/BALANCE-v011.md` (amostra de 2 lutas por par × 5 dificuldades; indicadores, não equilíbrio humano). Sem partidas interrompidas nessa amostra.

## G — Desempenho
- Governador: FPS médio, 1% low, frame time, memória; restauração gradual de sombras.
- Residual de até 2 passos quando o quadro atrasa (não descarta todo o atraso).
- Shaders já pré-compilados no warmup.
- **Não há números de GTX 1050, iGPU ou celular** — só SwiftShader headless.

## Testes desta versão
- `npm test`: 140 testes automatizados (regressão + v0.11).
- QA de navegador e `tools/live.mjs` no GitHub Pages (ver relatórios da publicação).

## Problemas conhecidos e pendências
Oito lutadores ainda usam modelo procedural; Umbra, Ghorum, Mordrek e Draven seguem fora do elenco jogável; desmembramento ainda estica a pele dos GLB; 24 básicos e 12 combos por lutador não foram atingidos; multiplayer online completo, campanha, torres/sobrevivência/Krypta e clips baked permanecem adiados; desempenho em hardware alvo não foi medido.
