# Balanceamento CPU × CPU — v0.11
Indicadores apenas (não equivalem a equilíbrio entre jogadores humanos).
Metodologia: `node tools/balance.mjs 2 all` — 2 partidas por par (ida e volta, 12×11×2 = 44 lutas por lutador) em cada uma das 5 dificuldades, arenas em ciclo. Taxa = W/(W+L). Empates e interrupções: **nenhuma** nesta amostra.
Amostra pequena: variações de ±10 p.p. são esperadas.

| Lutador | Fácil | Normal | Difícil | Pesadelo | Infernal |
|---|---:|---:|---:|---:|---:|
| varkhan | 40.9% | 31.8% | 56.8% | 56.8% | 50.0% |
| lilith | 27.3% | 34.1% | 65.9% | 59.1% | 70.5% |
| kazuro | 56.8% | 36.4% | 56.8% | 50.0% | 54.5% |
| brakkor | 56.8% | 50.0% | 36.4% | 36.4% | 43.2% |
| nymera | 56.8% | 40.9% | 50.0% | 47.7% | 52.3% |
| pestilus | 45.5% | 43.2% | 29.5% | 34.1% | 40.9% |
| rx99 | 50.0% | 52.3% | 45.5% | 50.0% | 61.4% |
| fenrakk | 47.7% | 59.1% | 52.3% | 54.5% | 38.6% |
| azrael | 36.4% | 52.3% | 31.8% | 45.5% | 52.3% |
| seraphis | 56.8% | 65.9% | 52.3% | 50.0% | 34.1% |
| dullahan | 70.5% | 59.1% | 59.1% | 61.4% | 56.8% |
| magnus | 54.5% | 75.0% | 63.6% | 54.5% | 45.5% |

> Depois desta amostra, os perfis de IA de Pestilus, Brakkor, Azrael, Lilith e Dullahan receberam um ajuste leve. Uma nova bateria completa não foi refeita na hora; trate a tabela como retrato pré-ajuste fino.
