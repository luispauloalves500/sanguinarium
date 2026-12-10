# Balanceamento CPU × CPU — v0.12.1 (Difícil)

Indicador apenas (CPU×CPU, não é equilíbrio entre humanos).
Metodologia: `node tools/balance.mjs 10 2` — 10 partidas por par ordenado (1320 lutas; 220 por lutador). Taxa = W/(W+L).

| Lutador | Difícil | V | D |
|---|---:|---:|---:|
| seraphis | 56.4% | 124 | 96 |
| varkhan | 55.9% | 123 | 97 |
| nymera | 53.6% | 118 | 102 |
| azrael | 50.5% | 111 | 109 |
| brakkor | 50.0% | 110 | 110 |
| pestilus | 50.0% | 110 | 110 |
| lilith | 49.5% | 109 | 111 |
| kazuro | 48.6% | 107 | 113 |
| rx99 | 48.2% | 106 | 114 |
| magnus | 48.2% | 106 | 114 |
| fenrakk | 45.0% | 99 | 121 |
| dullahan | 44.1% | 97 | 123 |

Alvo 42–58%. Todos os 12 ficaram dentro nesta amostra.

Ajustes principais depois do F e da CPU que usa direcionais:
- Fenrakk: agressão e pausa, super 0.20→0.08, fúria 0.26→0.10; Mordida 76→62 e cura 40→18; Chute da Alcateia 72→58; Investida da Presa 62→52; Presa Ascendente 78→64; Chute da Lua 66→56.
- Nymera: agressão/zoning/super/fúria reduzidos; Estocada Gélida 58→52.
- Pestilus e RX-99: agressão maior; RX-99 Punho Blindado 62→72; Pestilus Bisturi Largo 60→68.
- Brakkor: agressão maior e Punho de Pedra mais rápido (startup 12→10).
- Dullahan e Seraphis: ajustes menores de agressão/pausa.
