# Auditoria de qualidade — v0.11.0

Notas de 0 a 10, com evidência real. Não sobem só porque a função existe. A meta da especificação está na coluna "Meta".

| Categoria | Nota anterior | Meta | Nota v0.11 | Justificativa |
|---|---:|---:|---:|---|
| Combate | 7,5 | 9,0 | **8,2** | Houve evolução concreta (comandos, confirmação, escala, parede, defesa com risco). A meta 9,0 exigiria o elenco 24/12 fechado e mais rotas profundas testadas em luta humana; ainda não é o caso (17–19 básicos, 7–8 combos). |
| Movimentação | 7,0 | 9,0 | **8,0** | Aceleração por peso, dash, lunge, facing com atraso e bordas estão testados na simulação. Sem playtest em GPU, 9,0 seria inflado. |
| Inteligência artificial | 7,0 | 8,5 | **7,8** | Padrões observáveis, confirmação, alcance e gestão de recursos estão no código e cobertos por teste (a IA não lê `op.inp`). A taxa CPU×CPU ainda oscila bastante entre dificuldades numa amostra pequena; dificuldade estratégica melhorou, mas não chega a 8,5. |
| Animações e impacto | 6,5 | 8,0 | **7,5** | Hit-stop proporcional, reações direcionais, SFX por categoria e tremor controlado (com reduzir tremor). As animações de base já vinham da v0.10; ainda não há clips baked e o desmembramento estica a pele. |
| Balanceamento | 6,5 | 8,5 | **7,0** | O placar W/L/D/abortado funciona e rodamos as 5 dificuldades (2 lutas por par). São indicadores de CPU, não equilíbrio competitivo humano. A amostra é pequena e alguns lutadores saem de 30–70% conforme a dificuldade. Ajustes de perfil foram leves. |
| Treinamento | 5,0 | 8,5 | **8,0** | O modo passou de “luta infinita” para um treino de fato (caixas, frame data, histórico, dummy, auto-defesa, energia, gravação, desafios, prática de super/fatality). Falta interface por botões (hoje é atalho de teclado) e o detector de desafio ainda é simples — por isso não chega a 8,5. |
| HUD | 7,0 | 8,5 | **8,0** | Dano recente, avisos de contra/punição/perfeito/quebra e estatísticas finais estão no jogo, com visual sombrio coerente. Ainda é um HUD compacto, sem gráfico de dano ou layout completamente novo. |
| Desempenho | 6,0 | 8,5 | **6,8** | O governador e o residual de simulação melhoram a base. **Só medimos Chromium headless + SwiftShader** (1280×720, qualidade automática, escala já em 0,6): média ~6,8 qps, 1% low ~2,1 qps, frame ~147 ms, heap JS ~39 MB. Isso é rasterização por software, não um PC com GPU. GTX 1050, integrada e celular **não foram medidos**; atribuir 8,5 ou “60 FPS estáveis” seria inventar benchmark. |
| Estabilidade | 7,5 | 9,0 | **8,5** | 140 testes automatizados verdes, replay determinístico, 0 partidas abortadas no balance, QA headless **160/160** (0 erros de console; 48 fatalidades e 24 supers inclusos) e `live.mjs` no GitHub Pages em 0.11.0 com os 4 GLB em HTTP 200. A meta 9,0 pediria validação em GPU real e um histórico longo sem a falha intermitente do harness de gamepad (Num7/Start), que nesta bateria não apareceu. |

As notas de Desempenho e Balanceamento são deliberadamente conservadoras. Combate, treino e HUD subiram com evidência de código e testes, não com a meta da especificação.
