![Finora • Planejamento financeiro pessoal com Go, React e PostgreSQL](docs/banner.svg)

# Finora

O Finora reúne contas, faturas, orçamentos e metas em um painel mensal. A aplicação mostra quanto já saiu da conta e quanto ainda está comprometido com pagamentos pendentes. Os dados ficam no computador ou em uma instância local do PostgreSQL.

**[Abrir o Finora na Vercel](https://finora-gabriela.vercel.app/)** · [Vídeo](#demonstração) · [Como executar](#como-executar) · [Arquitetura](#arquitetura) · [Testes](#testes) · [Guia de uso](docs/USO.md) · [API](docs/openapi.json)

## Demonstração

[Experimente o painel sem cadastro](https://finora-gabriela.vercel.app/). A demonstração usa dados fictícios e descarta as alterações ao recarregar a página. A versão local permite criar contas e salvar lançamentos.

[![Captura do Finora em uso, da inclusão de uma compra à simulação de uma meta. Clique para abrir o MP4.](docs/Finora-Tour.gif)](https://finora-gabriela.vercel.app/video/)

**[Assistir ao vídeo completo em MP4](https://finora-gabriela.vercel.app/video/)** · 2min25s · 1440 × 960 · Dados fictícios

Na gravação, uma compra de **R$ 186,75** aparece no extrato e reduz o saldo do painel. A busca por “mercado” recupera o lançamento para edição. Em seguida, o simulador compara dois prazos para comprar um notebook de R$ 4.800,00 com R$ 1.300,00 já guardados.

[Ver painel em tela cheia](docs/painel.png) · [Tema escuro](docs/escuro.png) · [Versão para celular](docs/celular.png)

## Como executar

### Windows x64

Com Go 1.25, Node.js 24 e Git instalados, abra o PowerShell e execute os comandos abaixo.

```powershell
git clone https://github.com/gabrielaalvesx/Finora.git
Set-Location Finora
.\iniciar.ps1 -Recompilar
```

O script compila a interface, gera o executável e inicia o servidor. Nas próximas vezes, abra `Finora.exe`. Acesse [127.0.0.1:8787](http://127.0.0.1:8787) e guarde o código de recuperação ao criar a conta. Pressione `Ctrl+C` no terminal para encerrar.

### A partir do código-fonte

Com **Go 1.25** e **Node.js 24** instalados, execute na raiz do projeto.

```sh
cd frontend
npm ci --ignore-scripts
npm run build
cd ../backend
go run ./cmd/server
```

O Vite gera a interface antes da compilação do servidor Go. No Windows, o comando `.\iniciar.ps1 -Recompilar` automatiza essas etapas.

### Com PostgreSQL

Feche a instância anterior, inicie o Docker Desktop e execute na raiz do projeto.

```powershell
.\iniciar.ps1 -Docker
docker compose ps
```

O script prepara o arquivo local de configuração e inicia a aplicação com PostgreSQL 17. Para encerrar e manter o volume, use `docker compose down`. Os dois modos de armazenamento são independentes. Veja como [migrar e restaurar dados](docs/TECNICO.md).

## Funcionalidades

| Área | O que você pode fazer |
| --- | --- |
| Visão geral | Comparar meses, consultar despesas por categoria e projetar o saldo após as pendências |
| Transações e contas | Registrar entradas e saídas, filtrar o extrato e conferir o saldo de cada conta |
| Cartões | Simular o fechamento da fatura, dividir compras em parcelas e registrar pagamentos |
| Calendário e recorrências | Consultar vencimentos e editar uma ocorrência sem alterar as demais |
| Orçamentos e metas | Definir limites por categoria, acompanhar o progresso e comparar prazos |
| Relatórios | Importar CSV ou OFX e exportar a seleção em PDF, XLSX ou CSV |
| Perfil | Alterar nome e foto, alternar o tema e fazer backup dos dados em JSON |

## Arquitetura

A interface em **React e TypeScript** calcula os indicadores e apresenta os gráficos. A API em **Go e Gin** autentica o usuário, verifica as referências entre os registros e controla qual versão do planejamento pode ser salva.

| Camada | Implementação |
| --- | --- |
| [Interface](frontend/src) | React, TypeScript, Tailwind CSS, Radix UI e Recharts |
| [Regras financeiras](frontend/src/lib/finance.ts) | Saldos, faturas, séries mensais e simulação de metas |
| [Domínio](backend/internal/domain) | Validação de datas, valores e vínculos entre contas, cartões e lançamentos |
| [API HTTP](backend/internal/handler) | Gin, sessões, autenticação e controle de revisão |
| [Persistência](backend/internal/repository) | Arquivos JSON por usuário ou PostgreSQL com pgx e consultas geradas pelo sqlc |

### Decisões de implementação

- **Valores em centavos.** Uma compra de R$ 100,00 em três parcelas gera R$ 33,34, R$ 33,33 e R$ 33,33. O total permanece exato.
- **Saldo e orçamento.** Uma conta pendente já consome o orçamento da categoria. Ela só altera o saldo realizado quando o pagamento é confirmado.
- **Edições simultâneas.** Se duas abas editarem a mesma versão, a segunda gravação recebe HTTP 409. O usuário pode recarregar os dados antes de reaplicar a mudança.
- **Sessão de demonstração.** A interface mantém os exemplos temporariamente em memória, separados dos perfis cadastrados.

Com o servidor em execução, abra o [Swagger UI local](http://127.0.0.1:8787/api-docs/). A [especificação OpenAPI](docs/openapi.json) e o [guia técnico com diagrama de arquitetura](docs/TECNICO.md) também estão no projeto.

## Testes

Após a compilação da interface, execute na raiz do projeto.

```sh
cd frontend
npm test
cd ../backend
go test ./...
go vet ./...
```

O Vitest verifica cálculos, datas, recorrências e importações. O teste de integração da API cobre cadastro, isolamento entre usuários, persistência, conflitos de edição e recuperação de senha. Para testar o PostgreSQL, configure `TEST_DATABASE_URL` com um banco descartável.

O [fluxo de integração contínua](.github/workflows/testes.yml) reúne as verificações de frontend e backend e inclui um serviço PostgreSQL para os testes de integração.

## Dados e privacidade

O Finora funciona localmente, sem conexão bancária. Confirmar uma fatura atualiza apenas o planejamento. Use um apelido para identificar o cartão e evite inserir credenciais bancárias.

As senhas usam Argon2id. Os registros financeiros e backups ficam sem criptografia adicional do aplicativo. Proteja a pasta de dados e mantenha os arquivos exportados fora do repositório. Consulte o [guia de uso](docs/USO.md) para entender o que cada backup inclui.

## Sobre o projeto

Desenvolvido por **[Gabriela Alves](https://github.com/gabrielaalvesx)** a partir do desafio *Desenvolvendo um sistema de planejamento financeiro com Golang*, da DIO.

[Licença](LICENSE) · [Dependências e avisos de terceiros](docs/TERCEIROS.md)
