# CHANGELOG — SANGUINARIUM v0.12.0

Base: v0.11.0 (`ae2f2d6`). Modelos GLB atuais e placeholders procedurais foram mantidos.

## A — Pés no chão
- Causa: o `stand` dos GLB não segue o comprimento das pernas no retarget; o `d.foot` procedural (0,06) é menor que a sola (~0,08); não havia sombra de contato e o preset automático frequentemente desligava o shadow map.
- Correção visual (`src/render/footplant.js`): planta a sola no chão sem mudar a simulação; blob de contato sempre visível.
- Teste: sola no idle dos 12 em [-0,01, 0,02].

## B — Arenas 2.5D
- Fundo 2D procedural em camadas com parallax; chão, pilares, tochas, estátuas e props 3D na frente.
- Interatividade e transições preservadas. Coliseu deixou a arquibancada 360° instanciada em favor das camadas pintadas.

## C — Mais cenários
- Novas arenas do GDD: Manicômio Abandonado, Navio dos Condenados, Laboratório RX, Cemitério Congelado, Tumba das Serpentes, Floresta da Lua Sangrenta, Castelo dos Imortais, Trono do Abismo.
- Cada uma tem elemento interativo, perigo de borda e transição, reusando os sistemas existentes com nomes próprios.
- Entram na seleção e na escada do Arcade. As 4 arenas originais permanecem.

## D — Correções
- Chão do Cemitério Congelado (gelo claro) e da Floresta da Lua Sangrenta (terra iluminada).
- Gamepad: latch da borda de subida entre passos, para toque curto não se perder. QA do remapeamento Num7/Start ganha foco e uma repetição.
- Balanceamento Difícil, 10 partidas por par (220 por lutador): todos entre 41,8% e 60,0%. Magnus 60,0%, Seraphis 45,9%, Pestilus 54,1%, RX-99 52,7%, Azrael 41,8%. Indicador CPU×CPU.

## E — Vozes
- Locutor: Piper (MIT) + voz pt_BR-edresson-low (TTS-Portuguese-Corpus, CC BY 4.0), tom mais grave, compressão e eco de arena (ffmpeg). Clips em `assets/audio/announcer/` com preload. Fallback `speechSynthesis` pt-BR.
- Falas: Round 1/2/3/final, Lutem!, Finalize-o!, Fatalidade, Vitória, nomes, Perfeito, Combo, Nocaute, Tempo, Empate.
- Vocalizações procedurais dos 12 (Web Audio), com variação e limite de 3 vozes simultâneas. RX-99 robótico, Fenrakk rosnado, Dullahan eco espectral, Seraphis sibilo.
- Opção **Vozes** separada de **Voz do locutor**.

## F — Golpes e combos
- 25 básicos e 12 combos por lutador (meta do GDD: 24 e 12). Nomes duplicados introduzidos neste passo foram renomeados; o combo repetido “Pistão e Míssil” do RX-99 virou “Investida Curta e Míssil”.
- Novos comandos comuns: →+J (`flp`), ←+J (`blp`), ←+U (`blk`), →+K aéreo (`jfhp`), ↓+I aéreo (`jdhk`), mais direcionais que faltavam por lutador e seguimentos de corrente (`lp2`/`lk2`).
- Sensação: buffer 6→8 quadros; janela de cancelamento +16→+20 após o último quadro ativo.
- A Lista de Golpes passou a listar os básicos de comando.

## Pendências
Oito lutadores ainda usam modelo procedural; Umbra, Ghorum, Mordrek e Draven seguem fora; multiplayer online completo, campanha, torres/Krypta, clips baked, desmembramento real; desempenho em GPU/celular não medido. A meta numérica de 24/12 foi atingida na contagem de dados; a sensação em partida humana e em plataformas-alvo não foi validada.
