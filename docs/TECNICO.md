# Guia técnico do Finora

## Arquitetura

```mermaid
flowchart TD
    UI["React e TypeScript"] -->|Demonstração| Mem["Estado temporário"]
    UI -->|Conta local| Guard["Gin e middleware"]
    Guard --> Auth["Sessão e autenticação"]
    Auth --> Model["Validação do documento"]
    Model --> Store["Repositório por usuário"]
    Store -->|Padrão| Local["JSON local"]
    Store -->|DATABASE_URL| DB["sqlc e PostgreSQL"]
```

- O servidor em Go incorpora a saída do Vite com go:embed. O navegador usa a mesma origem. Os componentes locais seguem o padrão shadcn/ui com Radix, Tailwind CSS e CVA. Recharts cuida dos gráficos e Lucide dos ícones.
- A interface calcula agregados, projeções, recorrências e parcelas em centavos. O servidor valida referências, datas, valores, identificadores e a revisão antes de salvar cada documento. Cada gravação substitui o planejamento inteiro. Um conflito HTTP 409 exige recarregar e reaplicar a edição.
- O PostgreSQL mantém um documento serializado por usuário e uma revisão. As consultas estão em backend/queries.sql. O sqlc 1.29 gera o pacote interno db. A tabela é criada na inicialização. O modo arquivo usa gravação temporária e renomeação. Use somente uma instância por diretório de dados.
- Sessões ficam em memória por 12 horas ou até reiniciar o servidor. Cookies HttpOnly e SameSite Strict. O servidor exige X-Finora em chamadas da API. Limite por IP de 20 requisições de autenticação e 240 nas demais rotas por minuto. Corpo máximo de 12 MiB e até 30 mil lançamentos armazenados por perfil. Logs HTTP em JSON sem corpo nem senha.
- O sistema tem escopo pessoal. Antes de qualquer exposição externa, revisar TLS, cadastro, e-mail, controle de abuso, uso de memória, armazenamento, privacidade, restauração e dependências. O modo arquivo e as sessões locais não foram projetados para múltiplas réplicas.

## Executar a partir dos fontes

Use Go 1.25, Node.js 24 e npm. A instalação inicial das dependências requer internet. No Windows, abra PowerShell na raiz e execute `./iniciar.ps1 -Recompilar`. Para rodar manualmente em qualquer plataforma, use a sequência abaixo.

```sh
cd frontend
npm ci --ignore-scripts
npm test
npm run build
cd ../backend
go test ./...
go run ./cmd/server
```

A compilação do frontend prepara o Swagger e recria backend/cmd/server/web. Para desenvolvimento com recarga rápida, mantenha Go em execução e rode `npm run dev` em frontend em outro terminal. O Vite encaminha /api ao Go. Em caso de mudança no SQL, execute `sqlc generate` em backend. As consultas geradas já acompanham o pacote.

## Docker com PostgreSQL 17

Com Docker Desktop em execução, feche o executável e rode na raiz pelo PowerShell.

```powershell
.\iniciar.ps1 -Docker
docker compose ps
docker compose logs api
```

O script cria .env com segredo aleatório apenas se o arquivo não existir. Alternativamente copie .env.example para .env, preencha POSTGRES_PASSWORD com uma sequência aleatória alfanumérica e execute `docker compose up --build -d`. Guarde esse arquivo fora do controle de versão. O serviço api inclui a interface. O Dockerfile do frontend é uma alternativa para servir a interface separadamente em uma rede com serviço api.

O endereço local é [http://127.0.0.1:8787](http://127.0.0.1:8787). Para parar preservando o volume, execute `docker compose down`. Mantenha o segredo original ao reutilizar o volume existente.

| Variável | Uso |
|---|---|
| FINORA_DIR | Diretório alternativo para o modo arquivo |
| DATABASE_URL | URL do PostgreSQL. Se ausente, usa arquivos |
| LISTEN | Endereço e porta, padrão 127.0.0.1:8787 |
| SECURE_COOKIE | Valor 1 exige HTTPS para envio do cookie |
| TEST_DATABASE_URL | Banco descartável para integração. O teste cria perfis fictícios |

## Backup e restauração

Feche o executável e rode `./backup.ps1` para copiar os perfis locais. Para Docker, mantenha o banco ativo e rode `./backup.ps1 -Docker`. Os arquivos ficam em `%LOCALAPPDATA%\Finora\backups`. Não envie backups a repositórios. Teste a restauração em um diretório ou banco separado.

Para restaurar arquivos, extraia o ZIP em uma pasta vazia, defina FINORA_DIR para essa pasta e inicie o executável. Para restaurar um dump em um banco novo, substitua o nome do arquivo abaixo pelo backup escolhido. Os comandos preservam o banco principal.

```powershell
docker compose cp backup.dump db:/tmp/restaurar.dump
docker compose exec db createdb -U finora finora_verificacao
docker compose exec db pg_restore -U finora -d finora_verificacao --exit-on-error /tmp/restaurar.dump
docker compose exec db psql -U finora -d finora_verificacao -c "SELECT count(*) FROM users"
docker compose exec db rm /tmp/restaurar.dump
```

## API e testes

Acesse [Swagger UI local](http://127.0.0.1:8787/api-docs/) ou consulte [OpenAPI 3](openapi.json). Experimente com um perfil de teste. O PUT exige o e-mail, a revisão e o planejamento completo retornados pelo GET. Nunca inclua seu código de recuperação no documento financeiro.

| Método | Caminho | Finalidade |
|---|---|---|
| POST | /api/auth/register | Cadastro com Name, Email e Password |
| POST | /api/auth/login | Entrada com Email e Password |
| POST | /api/auth/reset | Troca de senha com Email, Password e Code |
| GET | /api/book | Planejamento da sessão |
| PUT | /api/book | Substituição validada por revisão |
| POST | /api/logout | Encerramento de sessão |

```sh
cd backend
go vet ./...
go test ./...
go test -count=1 -coverpkg=./internal/... -coverprofile=coverage.out ./internal/handler
go tool cover -func=coverage.out
```

Por padrão, o teste de integração usa um diretório temporário. Para testar o segundo modo, defina TEST_DATABASE_URL com um banco isolado e repita o comando com -count=1. O fluxo em .github/workflows/testes.yml prepara essas verificações, sem etapa de publicação.

## Verificação desta versão

- Oito testes Vitest passaram para conversão monetária, datas, faturas, séries, saldo, simulador, CSV e OFX.
- A integração HTTP passou com arquivos e com PostgreSQL 17.5 em Linux. A cobertura do teste de integração local foi de 66,8% das instruções de backend/internal. O teste cobre cadastro, isolamento, revisão, persistência, validação, logout e recuperação.
- O Chromium foi usado para validar cadastro, edição de dados, persistência, importação CSV, downloads CSV, XLSX e PDF, parcelamento, recorrência, simulação, recuperação e Swagger. As dez telas foram verificadas em larguras de 360, 390, 768, 1024 e 1440 pixels.
- Executável Windows x64 compilado de forma cruzada em Linux. Windows, PowerShell, Docker Compose, restauração de dump e GitHub Actions ainda precisam de validação nos ambientes correspondentes. Não houve auditoria externa ou teste de carga.
