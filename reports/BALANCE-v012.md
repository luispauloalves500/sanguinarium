# Balanceamento CPU × CPU — v0.12 (Difícil)

Indicadores apenas (não equivalem a equilíbrio entre jogadores humanos).
Metodologia: `node tools/balance.mjs 10 2` — 10 partidas por par ordenado (12×11×10 = 1320 lutas; 220 por lutador). Taxa = W/(W+L). Empates e interrupções: nenhuma nesta amostra.

| Lutador | Difícil | V | D |
|---|---:|---:|---:|
| magnus | 60.0% | 132 | 88 |
| pestilus | 54.1% | 119 | 101 |
| varkhan | 52.7% | 116 | 104 |
| rx99 | 52.7% | 116 | 104 |
| kazuro | 51.8% | 114 | 106 |
| fenrakk | 51.8% | 114 | 106 |
| lilith | 49.1% | 108 | 112 |
| brakkor | 48.6% | 107 | 113 |
| dullahan | 48.2% | 106 | 114 |
| seraphis | 45.9% | 101 | 119 |
| nymera | 43.2% | 95 | 125 |
| azrael | 41.8% | 92 | 128 |

Alvo 40–60%. Todos os 12 ficaram dentro nessa amostra.

Ajustes desta rodada (perfis de IA e dois golpes pesados):
- Magnus: agressão 0.84 → 0.62, pausa 0.08 → 0.18, Gancho Cruzado 64 → 58.
- Seraphis: agressão 0.48 → 0.42, pausa 0.18 → 0.24.
- Azrael: agressão 0.64 → 0.76, Golpe Serafim 56 → 62 e 1 quadro mais rápido no startup.
- RX-99: agressão 0.46 → 0.62, pausa 0.18 → 0.10.
- Nymera: agressão 0.52 → 0.60 (estava 39,4% na amostra n=6 anterior).
