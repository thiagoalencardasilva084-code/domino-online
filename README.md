# Dominó Online — starter funcional

Aplicativo web responsivo em React + Vite, preparado para uso em celular na horizontal.

## O que já está implementado
- Interface landscape com mesa verde ocupando a área principal.
- Mão de pedras fixa no rodapé e rolagem horizontal independente.
- Seleção de pedra, validação de encaixe nas pontas e ação de jogar.
- Modos selecionáveis: 1x1, 3 jogadores todos contra todos, 4 jogadores 2x2 ou 4 jogadores todos contra todos.
- Distribuição de 7 pedras por jogador; pedras restantes vão para o monte.
- Modo demonstração com robôs jogando automaticamente.
- Botão de comprar/passar, contagem de pedras, indicador de turno.
- Lobby para criar sala e entrar por código, com sincronização inicial via Supabase Realtime.
- Modo demonstração para testar a interface sem configurar servidor.

## Executar localmente
1. Instale Node.js 20 ou superior.
2. Na pasta do projeto, execute `npm install`.
3. Copie `.env.example` para `.env` e configure as chaves do Supabase (opcional para demonstração).
4. Execute `npm run dev`.
5. Abra o endereço mostrado pelo Vite no celular ou computador.

## Habilitar salas online
1. Crie um projeto no Supabase.
2. Abra SQL Editor e execute `supabase/schema.sql`.
3. Copie URL e anon key em `.env`.
4. Reinicie `npm run dev`.

## Importante antes de publicar
Esta é uma primeira versão/MVP. O modo online usa atualização direta do estado da sala pelo cliente e políticas permissivas para facilitar o teste. **Não é seguro para produção com partidas públicas ou ranking**. Antes de lançar, implementar autenticação de convidados, assentos/membros por sala, validação de jogadas no servidor via RPC/Edge Function, controle de turno no banco, proteção contra atualização concorrente, encerramento/expiração de salas, chat persistente e testes completos das regras (incluindo compra, bloqueio, dupla, pontuação por equipe e variantes regionais).

O protótipo de jogo já oferece o layout e fluxo de jogada inicial. A pontuação acumulada até 100, a lógica completa de compra/monte e as variantes regionais ainda precisam ser fechadas. O protótipo atual implementa a seleção dos formatos e a sequência inicial de jogadas, mas ainda requer testes e validação de regras antes de publicação.

## Pontuação por mão
- Meta selecionável antes da partida: 50, 100 ou 150 pontos.
- Na batida, o vencedor recebe a soma dos pontos que sobraram nas mãos dos adversários.
- Na tranca, vence quem tiver menos pontos na mão e recebe o saldo: soma dos pontos dos demais menos os próprios pontos.
- No 2x2, a pontuação é compartilhada pela dupla; na tranca, calcula-se o saldo entre as mãos das duas duplas.
- As mãos são acumuladas até a meta escolhida.
