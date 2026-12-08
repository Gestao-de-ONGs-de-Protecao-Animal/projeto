# Frontend — Catálogo de Adoção e Apadrinhamento

Interface do sistema de gestão de uma ONG de proteção animal (projeto de extensão UFFS): site público
(catálogo, apadrinhamento e página de cada animal) e painel dos voluntários.
Fala com a API do [Backend](../Backend).

## Como rodar

```bash
cp .env.example .env    # VITE_API_URL aponta para a API (padrão http://localhost:3333)
yarn install            # Node < 20.19: yarn install --ignore-engines
yarn dev                # http://localhost:6969
```

Com o Backend rodando e o seed aplicado, entre em `/login` com a conta da coordenação.

## Telas

| Rota | Tela |
| --- | --- |
| `/` | Início + catálogo dos disponíveis, com filtro por porte e espécie (RF07) |
| `/apadrinhe` | Animais em tratamento contínuo, com botão do WhatsApp (RF08) |
| `/animais/:id` | Ficha pública com galeria, botões de adotar/apadrinhar e compartilhar (RF10) |
| `/login` | Acesso dos voluntários (RF09) |
| `/painel` | Resumo: totais por status, adoções, visitas e contatos dos últimos 30 dias |
| `/painel/animais` | Lista com busca, filtros e troca rápida de status |
| `/painel/animais/novo` | Cadastro com fotos pela câmera ou galeria (RF01, RF02) |
| `/painel/animais/:id` | Ficha, fotos, status + histórico e vacinas (RF03–RF06) |
| `/painel/usuarios` | Contas (só coordenação) |
| `/painel/configuracoes` | Nome da ONG, WhatsApp, Instagram (só coordenação) |
| `/painel/conta` | Troca de senha |

A arquitetura (camada de API, redux × react-query, mutations otimistas,
formulários) está descrita em [CLAUDE.md](CLAUDE.md).
