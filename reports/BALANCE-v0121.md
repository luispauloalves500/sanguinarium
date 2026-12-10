# Balanceamento CPU × CPU — v0.12.1 (Difícil)

Indicador apenas (CPU×CPU, não é equilíbrio entre humanos).
Metodologia: `node tools/balance.mjs 10 2` — 10 partidas por par ordenado (1320 lutas; 220 por lutador). Taxa = W/(W+L).

| Lutador | Difícil | V | D |
|---|---:|---:|---:|
| varkhan | 55.9% | 123 | 97 |
| seraphis | 55.5% | 122 | 98 |
| nymera | 53.2% | 117 | 103 |
| brakkor | 50.5% | 111 | 109 |
| azrael | 50.5% | 111 | 109 |
| pestilus | 50.0% | 110 | 110 |
| lilith | 49.5% | 109 | 111 |
| kazuro | 48.6% | 107 | 113 |
| rx99 | 48.2% | 106 | 114 |
| magnus | 48.2% | 106 | 114 |
| fenrakk | 45.9% | 101 | 119 |
| dullahan | 44.1% | 97 | 123 |

Alvo 42–58%. Todos os 12 ficaram dentro nesta amostra.

Ajustes depois do F e da CPU que usa direcionais:
- Fenrakk: agressão, pausa, super e fúria reduzidos; Mordida 76→62 e cura 40→18; direcionais e pesados reduzidos. jumpIn ficou em 0.09 para continuar acima do RX-99 (0.06).
- Nymera: agressão, zoning, super e fúria reduzidos; Estocada Gélida 58→52.
- Pestilus e RX-99: mais agressão; RX-99 Punho Blindado 62→72; Pestilus Bisturi Largo 60→68.
- Brakkor: mais agressão e Punho de Pedra mais rápido (início 12→10).
- Dullahan e Seraphis: ajustes menores de agressão e pausa.
