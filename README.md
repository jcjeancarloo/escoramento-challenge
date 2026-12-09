# Escoramento.com — Desafio Técnico Full Stack

Sistema de gerenciamento de solicitações de aluguel de equipamentos. Clientes enviam solicitações com documentos; operadores internos revisam, atualizam e acompanham as solicitações.

## Documentos do projeto
- `docs/source/Teste_Tecnico_Escoramento.pdf`: desafio original fornecido para este exercício.
- `docs/PROJECT_SCOPE.md`: requisitos estruturados extraídos do desafio.
- `docs/EXECUTION_BRIEF.md`: abordagem de execução e portas de decisão.
- `docs/architecture/`: design de sistema aprovado e registros de decisões arquiteturais.

## Pré-requisitos
- **Node.js 22+**
- **pnpm 9+**
- **MongoDB 7+** (instalação local ou serviço externo acessível pelo host)
- **MinIO** (opcional — para desenvolvimento usa-se mock storage em memória via `USE_MOCK_STORAGE=true`)

> **Nota**: Docker e Docker Compose **não são mais necessários** para desenvolvimento local. Os Dockerfiles e `docker-compose.yaml` de produção são preservados para CI/deploy.

## Início Rápido (Desenvolvimento Local)

```bash
# Clone e entre no repositório
git clone <repository-url>
cd escoramento-challenge

# 1. Instale as dependências
pnpm install

# 2. Configure o ambiente (copie os arquivos de exemplo)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# 3. Inicie o MongoDB (se não estiver rodando)
# Opção A: Instalação local
mongod

# Opção B: Serviço externo (ajuste MONGODB_URI no apps/api/.env)

# 4. Execute os servidores de desenvolvimento
# Terminal 1: API (http://localhost:3001)
pnpm --filter=api dev

# Terminal 2: Web (http://localhost:3000)
pnpm --filter=web dev
```

Os serviços estarão disponíveis em:
- **Web (Frontend)**: http://localhost:3000
- **API (Backend)**: http://localhost:3001
- **Health check API**: http://localhost:3001/health

> **MinIO não é necessário** para desenvolvimento. O armazenamento usa mock em memória (`USE_MOCK_STORAGE=true` por padrão). Para testar com MinIO real, instale localmente ou use serviço externo e defina `USE_MOCK_STORAGE=false` no `apps/api/.env`.

### Parar os serviços
```bash
# Ctrl+C em cada terminal, ou:
pkill -f "tsx watch"
pkill -f "next dev"
```

## Produção (Docker)

Os Dockerfiles e `docker-compose.yaml` originais são mantidos para CI/deploy:

```bash
# Build e inicia todos os serviços (MongoDB, MinIO, API, Web)
docker compose up --build

# Ou use o script npm
pnpm docker:up

# Para parar e remover volumes
pnpm docker:down
```

## Variáveis de Ambiente

### API (`apps/api/.env`)
Copie de `apps/api/.env.example`:

```env
# Servidor
NODE_ENV=development
PORT=3001
HOST=0.0.0.0

# MongoDB
# Instale MongoDB localmente ou use um serviço externo acessível pelo host
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=escoramento

# S3 / MinIO
# Para desenvolvimento, USE_MOCK_STORAGE=true usa armazenamento em memória (sem MinIO)
# Para usar MinIO real, instale localmente ou use serviço externo e defina USE_MOCK_STORAGE=false
S3_ENDPOINT=http://localhost:9000
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin
S3_BUCKET=escoramento
S3_FORCE_PATH_STYLE=true

# Auth
JWT_SECRET=dev-secret-change-in-production
ADMIN_EMAIL=admin@escoramento.local
ADMIN_PASSWORD_HASH=$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S  # bcrypt de "admin123"

# Storage adapter (defina true para usar mock em memória em vez de S3/MinIO)
USE_MOCK_STORAGE=true
```

### Web (`apps/web/.env.local`)
Copie de `apps/web/.env.example`:

```env
# URL da API (padrão funciona com desenvolvimento local)
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Credenciais Padrão do Admin
- **Email**: `admin@escoramento.local`
- **Senha**: `admin123`

> **Nota**: A autenticação de admin é um **mecanismo simulado** explicitamente documentado como simplificação do desafio. Usa JWT com cookies HttpOnly e hash de senha bcrypt, mas não possui registro, recuperação de senha, RBAC ou suporte multi-usuário.

## Documentação da API

### Endpoints Públicos (Cliente)

| Método | Caminho | Descrição |
|--------|---------|-----------|
| `POST` | `/api/public/requests` | Criar solicitação com anexos opcionais (multipart/form-data) |
| `GET` | `/api/public/requests/:requestId/track` | Consultar status por `requestId` + parâmetro `token` na query |

#### Criar Solicitação
```bash
curl -X POST http://localhost:3001/api/public/requests \
  -F "name=John Doe" \
  -F "email=john@example.com" \
  -F "phone=+5511999999999" \
  -F "description=Need scaffolding for 2 weeks" \
  -F "files=@document.pdf" \
  -F "files=@photo.jpg"
```

Resposta (201):
```json
{
  "requestId": "uuid-v4",
  "consultationToken": "base64url-random-token",
  "status": "PENDING",
  "createdAt": "2026-12-07T10:30:00.000Z",
  "message": "Request created successfully. Save your consultation token — it cannot be recovered."
}
```

#### Acompanhar Solicitação
```bash
curl "http://localhost:3001/api/public/requests/<requestId>/track?token=<consultationToken>"
```

Resposta (200):
```json
{
  "requestId": "uuid-v4",
  "status": "PENDING",
  "createdAt": "2026-12-07T10:30:00.000Z",
  "updatedAt": "2026-12-07T10:30:00.000Z"
}
```

### Endpoints Administrativos (Protegidos)

Todos os endpoints administrativos requerem autenticação via cookie HttpOnly (obtido no login).

| Método | Caminho | Descrição |
|--------|---------|-----------|
| `POST` | `/api/admin/auth/login` | Login do admin (define cookie HttpOnly) |
| `POST` | `/api/admin/auth/logout` | Limpa cookie de autenticação |
| `GET` | `/api/admin/requests` | Lista paginada com filtro de status |
| `GET` | `/api/admin/requests/:id` | Detalhe da solicitação com anexos |
| `PATCH` | `/api/admin/requests/:id` | Atualiza campos do cliente + descrição |
| `PATCH` | `/api/admin/requests/:id/status` | Altera status (transições validadas) |
| `POST` | `/api/admin/requests/:id/attachments` | Upload de anexo(s) (multipart) |
| `DELETE` | `/api/admin/requests/:id/attachments/:fileId` | Remove anexo |
| `GET` | `/api/admin/requests/:id/attachments/:fileId` | Obtém URL de download assinada (expira em 5 min) |

#### Login do Admin
```bash
curl -X POST http://localhost:3001/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@escoramento.local","password":"admin123"}' \
  -c cookies.txt  # salva cookie
```

#### Listar Solicitações (com cookie)
```bash
curl -b cookies.txt "http://localhost:3001/api/admin/requests?page=1&limit=20&status=PENDING"
```

#### Obter Detalhe da Solicitação
```bash
curl -b cookies.txt "http://localhost:3001/api/admin/requests/<requestId>"
```

#### Alterar Status
```bash
curl -X PATCH -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"status":"UNDER_REVIEW"}' \
  "http://localhost:3001/api/admin/requests/<requestId>/status"
```

#### Upload de Anexo
```bash
curl -X POST -b cookies.txt \
  -F "file=@document.pdf" \
  "http://localhost:3001/api/admin/requests/<requestId>/attachments"
```

## Configuração do MongoDB

**Instalação local (recomendado para desenvolvimento):**
```bash
# Ubuntu/Debian
sudo apt-get install -y mongodb

# macOS (Homebrew)
brew tap mongodb/brew && brew install mongodb-community@7.0

# Windows
# Baixe o instalador MSI em https://www.mongodb.com/try/download/community
```

Execute o MongoDB:
```bash
mongod
```
- Conexão: `mongodb://localhost:27017`
- Banco de dados: `escoramento` (criado automaticamente na primeira execução)

**Serviço externo:**
Ajuste `MONGODB_URI` no `apps/api/.env` para apontar para o serviço externo.

**Índices criados automaticamente na inicialização:**
- Únicos: `requestId`, `consultationTokenHash`
- Composto: `{ status: 1, createdAt: -1 }` para paginação do admin

## Configuração de Armazenamento S3 / Arquivos

**Mock Storage (padrão em desenvolvimento):**
```env
USE_MOCK_STORAGE=true
```
- Armazenamento em memória — dados perdidos ao reiniciar
- Não requer MinIO ou S3
- Ideal para desenvolvimento rápido

**MinIO local (opcional):**
```bash
# Instalação local
# Baixe o binário em https://min.io/download#/linux
# Ou use o pacote do seu gerenciador de pacotes

# Execute
minio server /data --console-address ":9001"
```
- S3 API: `http://localhost:9000`
- Console: `http://localhost:9001` (minioadmin / minioadmin)
- Defina `USE_MOCK_STORAGE=false` no `apps/api/.env`
- Bucket `escoramento` deve ser criado manualmente no console

**AWS S3 (produção):**
Defina as variáveis de ambiente no `apps/api/.env`:
```env
S3_ENDPOINT=https://s3.<region>.amazonaws.com
AWS_REGION=<region>
AWS_ACCESS_KEY_ID=<key>
AWS_SECRET_ACCESS_KEY=<secret>
S3_BUCKET=<bucket-name>
S3_FORCE_PATH_STYLE=false
USE_MOCK_STORAGE=false
```

## Regras de Validação de Arquivos
- Máximo de **5 arquivos por solicitação**
- Máximo de **10 MB por arquivo**
- Formatos aceitos: **PDF, PNG, JPEG**
- Validação por **magic bytes** (biblioteca file-type), não apenas MIME/extensão
- Extensão derivada do tipo MIME validado

## Decisões técnicas

### Arquitetura: Monorepo com pnpm Workspaces
- Repositório único com `apps/api` (Fastify), `apps/web` (Next.js), `packages/contracts` (schemas Zod compartilhados)
- Commits atômicos, tipos compartilhados evitam drift, único `docker compose up`
- Escolhido em vez de repositórios separados para evitar drift de contratos e configuração duplicada

### Backend: API Fastify Separada
- Separação limpa do frontend Next.js
- Lógica de domínio testável sem servidor HTTP
- TypeScript nativo, integração Zod via `fastify-type-provider-zod`
- Alternativas consideradas: Next.js Route Handlers (acoplado), NestJS (overhead), Go (sem tipos compartilhados)

### Arquitetura Interna: Modular em Camadas (Domain-Driven Light)
```
routes/      → Handlers Fastify (finos, apenas HTTP)
services/    → Lógica de domínio: RequestService, FileService, AuthService
repositories/ → Acesso a dados: RequestRepository, FileRepository
models/      → Entidades de domínio + documentos MongoDB
plugins/     → Plugins Fastify: MongoDB, S3, multipart
```
- Direção das dependências: `routes → services → repositories`
- Lógica de domínio sem imports de framework
- Interfaces apenas onde substituição agrega valor (adapter S3, repository)

### Modelagem de Dados MongoDB
- Coleção única `requests` com anexos embutidos (máx. 5) e histórico de status
- Embutido evita `$lookup`, padrões de acesso em leitura única
- Índices únicos em `requestId` e `consultationTokenHash`
- Índice composto `{ status: 1, createdAt: -1 }` para paginação do admin
- Concorrência otimista via `updatedAt` nas transições de status

### Autenticação e Autorização
**Acompanhamento público (cliente):**
- Token aleatório criptograficamente seguro de 32 bytes (base64url) gerado na criação
- Apenas hash bcrypt armazenado (`consultationTokenHash`) — token retornado **uma vez** na resposta
- Lookup verifica via `bcrypt.compare(token, hash)`
- Resposta exclui PII e anexos

**Área administrativa (simulada):**
- Usuário admin único via variáveis de ambiente (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`)
- JWT HS256 em cookie HttpOnly, Secure, SameSite=Strict (15min access, 7d refresh)
- Documentado como simplificação do desafio — sem registro, reset ou RBAC

### Upload de Arquivos e Integração S3
- Upload streaming para S3 (sem buffer completo em memória)
- Validação por magic bytes via `file-type` nos primeiros 4KB
- Objetos privados, acesso via URLs assinadas (expira em 5 min)
- Padrão adapter S3: produção usa AWS SDK, local usa MinIO, testes usam fake em memória

### Estratégia de Consistência MongoDB/S3
| Cenário de Falha | Estratégia |
|------------------|------------|
| Upload S3 succeeds, MongoDB `$push` falha | Delete compensatório: captura erro, deleta objeto S3, retorna 500 |
| MongoDB `$push` succeeds, upload S3 falha | Impossível — upload S3 acontece primeiro |
| Delete S3 succeeds, MongoDB `$pull` falha | Log de órfão, alerta, admin pode repetir delete |
| MongoDB `$pull` succeeds, delete S3 falha | Retry: captura erro, re-adiciona metadados (compensatório), retorna 500 |

**Limitação documentada**: Objetos S3 órfãos possíveis se compensação falhar. Job de limpeza periódica fora de escopo.

### Contratos da API: Schemas Zod Compartilhados
- Fonte única da verdade em `packages/contracts`
- Validação em tempo de execução no Fastify via `fastify-type-provider-zod`
- Frontend importa tipos e valida formulários com mesmos schemas
- Sem geração OpenAPI — schemas Zod servem como contrato

### Ambiente de Desenvolvimento Docker
- Dockerfiles multi-stage (builder → runner, usuário não-root)
- Healthchecks para ordenação correta de inicialização
- Volumes para persistência de dados
- `.env.example` documenta todas as variáveis necessárias

## Uso de IA

Este projeto foi desenvolvido com assistência do **Claude Code** (agente CLI da Anthropic) e seus subagentes embutidos:

| Ferramenta / Agente | Atividades Assistidas | Como a Saída Foi Validada |
|-------------------|----------------------|---------------------------|
| **Claude Code (principal)** | Estruturação do projeto, decisões arquiteturais (ADRs), revisão de código, fluxo git | Revisão manual de todo código gerado, execução de typecheck/lint/build, verificação contra requisitos |
| **backend-engineer** | Implementação da API Fastify: rotas, serviços, repositórios, integração MongoDB/S3, auth | Compilação TypeScript, revisão de lógica de testes unitários, testes manuais de API via curl |
| **frontend-engineer** (×2 paralelo) | Páginas Next.js App Router (cliente + admin), componentes UI, cliente API, validação | Compilação TypeScript, build Next.js bem-sucedido, revisão de acessibilidade, verificação de layout responsivo |
| **senior-architect** | Proposta de arquitetura (ADR-001 até ADR-009), design de sistema | Cruzado com restrições do desafio e PROJECT_SCOPE.md |
| **code-review** | Revisão de qualidade de código da implementação | Achados reportados e endereçados antes do commit |

**Abordagem de validação:**
1. Todo código gerado foi **lido e compreendido** antes do commit
2. **TypeScript typecheck** passou para todos os pacotes (`pnpm typecheck`)
3. **Build Next.js** e **build Fastify** concluídos com sucesso
4. **Docker Compose** subiu stack completa sem erros
5. **Testes manuais de API** verificaram endpoints contra contratos documentados
6. **Decisões arquiteturais** documentadas em ADRs e cruzadas com requisitos

Nenhum código foi aceito sem revisão humana. Código gerado por IA foi tratado como rascunho — lógica, tratamento de erros, segurança e alinhamento com requisitos foram verificados manualmente.

## Limitações Conhecidas e Próximas Melhorias

### Limitações Atuais
1. **Sem testes automatizados implementados** — infraestrutura de testes (Vitest, testcontainers) configurada mas arquivos de teste não escritos devido ao timebox
2. **Auth de admin é simulado** — usuário único, sem registro/reset/RBAC, segredo JWT com padrão hardcoded
3. **Sem recuperação de email/senha** — token de consulta mostrado uma vez, não pode ser recuperado
4. **Sem API de substituição de arquivo** — apenas adicionar/deletar anexos; substituição = delete + add
5. **Sem limpeza periódica de órfãos S3** — transações compensatórias logadas mas não automatizadas
6. **Sem rate limiting** — endpoints públicos create/track podem ser abusados
7. **Sem audit logging** — histórico de status rastreia transições mas não todas ações do admin
8. **Console MinIO exposto** — na porta 9001 em desenvolvimento

### Melhorias com Mais Tempo
1. **Suite de testes completa**: Testes unitários para transições de status, validação de arquivos, hash de token; testes de integração para fluxos de API; testes E2E para jornadas críticas de usuário
2. **Hardening para produção**: Rate limiting, logging estruturado (Pino), endpoints de métricas/health, gerenciamento de segredos
3. **Auth aprimorado**: Suporte multi-admin, recuperação de senha, gerenciamento de sessão, trilha de auditoria
4. **Recursos de arquivo**: Endpoint de substituição, operações em lote, preview/thumbnails para imagens
5. **Observabilidade**: Tracing distribuído, correlation IDs de logging de requisições, rastreamento de erros
6. **CI/CD**: GitHub Actions para lint, typecheck, test, build, publicação de imagem Docker
7. **Versionamento de API**: Namespace `/v1/`, estratégia de compatibilidade reversa
8. **Internacionalização**: Suporte completo pt-BR/EN além de formatação de datas

## Licença
MIT — Submissão de desafio para fins de avaliação.