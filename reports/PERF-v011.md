# Desempenho — v0.11.0

Medição honesta no único ambiente disponível neste trabalho: **Chromium headless + SwiftShader** (sem GPU), 1280×720, preset de qualidade `auto` (o governador já baixou a escala para 0,6), luta CPU×CPU Nymera × Varkhan no Coliseu, ~10 s após o início da fase `fight`.

| Métrica | Valor |
|---|---|
| FPS médio (`avgFps`) | ~6,8 |
| 1% low (`low1Fps`) | ~2,1 |
| Frame time médio | ~147 ms |
| Heap JS (`usedJSHeapSize`) | ~39 MB |

A simulação lógica continua em 60 Hz por passo; no wall-clock do SwiftShader o quadro de renderização é lento e o jogo não sustenta 60 FPS visuais. **GTX 1050, gráficos integrados e celulares não foram medidos.** As metas de 60 FPS em 1080p/720p e 30–60 FPS no celular permanecem metas de desenvolvimento, sem número inventado.
