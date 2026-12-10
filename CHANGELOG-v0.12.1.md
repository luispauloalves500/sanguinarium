# CHANGELOG — SANGUINARIUM v0.12.1

Base: v0.12.0 (`ffce0f4`).

## CPU e combos
- A IA traduz golpes direcionais (`flp`, `blp`, `blk`, `fhk`, `bhk`, aéreos `jfhp`) em direção + botão.
- A escolha de combo pondera o estilo: agressão favorece comandos para frente; zoning favorece comandos de recuo.
- Direcionais cujo alcance não cobre a distância são descartados da escolha.
- Especial dentro do combo só é executado se houve confirmação de acerto.
- Salto de entrada pode usar →+K aéreo.

## Floresta
- A lua vermelha estava no topo da textura e saía cortada. Foi descida para o céu visível, entre as copas.

## Balanço
- Difícil, n=10 por par, depois do F e da CPU nova: todos entre 44,1% e 55,9%. Ver `reports/BALANCE-v0121.md`.

## Pendências
Oito lutadores procedurais; desempenho em GPU/celular não medido; balanço é indicador de CPU.
