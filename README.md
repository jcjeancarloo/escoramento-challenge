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

> **Nota**: Docker e Docker Compose **não são mais necessários** para desenvolvimento local. Os Dockerfiles e `docker-compose.yaml` de produção são preservados para CI/deploy. MinIO foi removido — desenvolvimento usa armazenamento local em `.data/attachments` por padrão.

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

> **MinIO não é necessário** para desenvolvimento. O armazenamento local usa o diretório `.data/attachments` (`FILE_STORAGE_DRIVER=local` por padrão). Para usar AWS S3 em produção, defina `FILE_STORAGE_DRIVER=s3` e configure `AWS_REGION`, `S3_BUCKET` e credenciais (ou IAM role).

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

# File storage driver: 'local' (dev default), 's3' (AWS S3)
FILE_STORAGE_DRIVER=local

# Local storage directory (used when FILE_STORAGE_DRIVER=local)
# Private directory outside public/ — accessed only via controlled API endpoints.
LOCAL_STORAGE_DIR=.data/attachments

# AWS S3 (used when FILE_STORAGE_DRIVER=s3)
# Required: AWS_REGION, S3_BUCKET
# Optional: S3_ENDPOINT (only for S3-compatible endpoints)
# Optional: AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (fall back to IAM role)
AWS_REGION=us-east-1
S3_BUCKET=escoramento
# S3_ENDPOINT=https://s3.us-east-1.amazonaws.com
# AWS_ACCESS_KEY_ID=...
# AWS_SECRET_ACCESS_KEY=...
# S3_FORCE_PATH_STYLE=false

# Auth
JWT_SECRET=dev-secret-change-in-production
ADMIN_EMAIL=admin@escoramento.local
ADMIN_PASSWORD_HASH=$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S  # bcrypt de "admin123"
```

### Web (`apps/web/.env.local`)
Copie de `apps/web/.env.example`:

```env
# URL da API (padrão funciona com desenvolvimento local)
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Credenciais Padrão do Admin
- **Email**: `admin@escora.demo`
- **Senha**: `escora123`

> **Nota**: A autenticação de admin é **simulada** (não usa JWT nem cookies HttpOnly). A sessão é mantida em `sessionStorage` do navegador com as credenciais de demonstração acima. Não há registro, recuperação de senha, RBAC ou suporte multi-usuário.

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

### Endpoints Administrativos

Os endpoints administrativos são acessados pelo painel web (sem autenticação de API — sessão simulada no frontend).

| Método | Caminho | Descrição |
|--------|---------|-----------|
| `GET` | `/api/admin/requests` | Lista paginada com filtro de status |
| `GET` | `/api/admin/requests/:id` | Detalhe da solicitação com anexos |
| `PATCH` | `/api/admin/requests/:id` | Atualiza campos do cliente + descrição |
| `PATCH` | `/api/admin/requests/:id/status` | Altera status (transições validadas) |
| `POST` | `/api/admin/requests/:id/attachments` | Upload de anexo(s) (multipart) |
| `DELETE` | `/api/admin/requests/:id/attachments/:fileId` | Remove anexo |
| `GET` | `/api/admin/requests/:id/attachments/:fileId` | Obtém URL de download assinada (expira em 5 min) |

#### Listar Solicitações
```bash
curl "http://localhost:3001/api/admin/requests?page=1&limit=20&status=PENDING"
```

#### Obter Detalhe da Solicitação
```bash
curl "http://localhost:3001/api/admin/requests/<requestId>"
```

#### Alterar Status
```bash
curl -X PATCH "http://localhost:3001/api/admin/requests/<requestId>/status" \
  -H "Content-Type: application/json" \
  -d '{"status":"UNDER_REVIEW"}'
```

#### Upload de Anexo
```bash
curl -X POST "http://localhost:3001/api/admin/requests/<requestId>/attachments" \
  -F "file=@document.pdf"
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

## Configuração de Armazenamento de Arquivos

O driver de armazenamento é selecionado por `FILE_STORAGE_DRIVER`:

**Driver local (padrão em desenvolvimento):**
```env
FILE_STORAGE_DRIVER=local
LOCAL_STORAGE_DIR=.data/attachments
```
- Arquivos gravados em diretório privado `.data/attachments` (fora de `public/`)
- Acesso apenas pelos endpoints controlados da API (download via URL assinada)
- Não requer MinIO, S3 ou credenciais AWS
- Chaves de armazenamento geradas pelo backend, independentes do nome original do arquivo

**AWS S3 (produção):**
```env
FILE_STORAGE_DRIVER=s3
AWS_REGION=<region>
S3_BUCKET=<bucket-name>
# Opcional: credenciais (fallback para IAM role)
# AWS_ACCESS_KEY_ID=<key>
# AWS_SECRET_ACCESS_KEY=<secret>
# Opcional: endpoint compatível com S3 (ex. MinIO)
# S3_ENDPOINT=https://s3.<region>.amazonaws.com
# S3_FORCE_PATH_STYLE=false
```
- Objetos privados por padrão, sem ACL pública
- Download via URL pré-assinada de curta validade (5 min)
- Credenciais nunca retornadas ao frontend
- Em produção, se S3 estiver configurado incorretamente, a API falha explicitamente (sem fallback silencioso para local)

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
- Login simulado com credenciais fixas (`admin@escora.demo` / `escora123`)
- Sessão mantida em `sessionStorage` do navegador
- Nenhum JWT, cookie ou token de API é usado no frontend admin
- Documentado como simplificação do desafio — sem registro, reset ou RBAC

### Upload de Arquivos e Integração de Armazenamento
- Upload de buffer com `ContentLength` conhecido (arquivos ≤ 10 MB) — evita erro "non-retryable streaming request" do AWS SDK v3
- Validação por magic bytes via `file-type` nos primeiros 4KB, não confia em Content-Type/extensão do cliente
- Máximo 5 arquivos por solicitação, 10 MB por arquivo, tipos PDF/PNG/JPEG
- Chaves de armazenamento geradas pelo backend (UUID), independentes do nome original
- Driver local: `.data/attachments` (privado, fora de `public/`); driver S3: AWS SDK v3, bucket privado
- Download via URL pré-assinada (5 min) ou endpoint controlado da API

### Estratégia de Consistência MongoDB/Storage
| Cenário de Falha | Estratégia |
|------------------|------------|
| Upload OK, MongoDB `$push` falha | Delete compensatório do objeto armazenado, retorna 500 |
| Upload falha | MongoDB não é modificado; request existe sem anexo |
| Delete storage OK, MongoDB `$pull` falha | Log de órfão; admin pode repetir delete |
| MongoDB `$pull` OK, delete storage falha | Log para limpeza manual; objeto órfão possível |

**Driver selecionado via `FILE_STORAGE_DRIVER`**: `local` (dev), `s3` (produção). Sem fallback silencioso — S3 mal configurado causa falha explícita.

**Limitação documentada**: Objetos órfãos possíveis se compensação falhar. Job de limpeza periódica fora de escopo.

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
| **Agente 1 (Senior Backend / Storage)** | Diagnóstico e correção do erro de upload (`non-retryable streaming request`); substituição do MinIO por driver local `.data/attachments`; driver S3 com `ContentLength`; estratégia de consistência MongoDB/storage; testes de storage adapter | Typecheck, build, 112 testes passando (incluindo 14 novos de storage adapter), revisão de código |
| **frontend-engineer** (×2 paralelo) | Páginas Next.js App Router (cliente + admin), componentes UI, cliente API, validação | Compilação TypeScript, build Next.js bem-sucedido, revisão de acessibilidade, verificação de layout responsivo |
| **senior-architect** | Proposta de arquitetura (ADR-001 até ADR-009), design de sistema | Cruzado com restrições do desafio e PROJECT_SCOPE.md |
| **code-review** | Revisão de qualidade de código da implementação | Achados reportados e endereçados antes do commit |

**Abordagem de validação:**
1. Todo código gerado foi **lido e compreendido** antes do commit
2. **TypeScript typecheck** passou para todos os pacotes (`pnpm typecheck`)
3. **Build Fastify** concluído com sucesso (`pnpm --filter=api build`)
4. **112 testes passando** (`pnpm --filter=api test`), incluindo 14 novos testes de storage adapter
5. **Testes de validação de arquivo**: PDF, PNG, JPEG válidos; conteúdo inválido com extensão permitida; tipo não permitido; arquivo > 10 MB; sexto arquivo rejeitado
6. **Testes de storage local**: integridade binária, proteção contra path traversal, exclusão idempotente
7. **Testes de storage S3 (mock)**: PutObject com ContentLength correto, chave, tipo e tamanho; DeleteObject; validação de variáveis obrigatórias
8. **Decisões arquiteturais** documentadas em ADRs e cruzadas com requisitos

Nenhum código foi aceito sem revisão humana. Código gerado por IA foi tratado como rascunho — lógica, tratamento de erros, segurança e alinhamento com requisitos foram verificados manualmente.

## Testes

O monorepo usa **Vitest** para contratos e testes de integração da API, e **Playwright** para E2E do frontend.

```bash
# Contratos + API (unitários e integração HTTP, sem Playwright)
pnpm test

# Apenas Playwright E2E (requer API em localhost:3001 e Next.js em localhost:3000)
pnpm test:e2e

# Todas as suítes, incluindo E2E
pnpm test:all

# Por pacote
pnpm --filter=contracts test   # Zod schema validation (unit)
pnpm --filter=api test         # API integration (mongodb-memory-server, MongoDB em memória)
pnpm --filter=front-escora test:e2e  # Frontend E2E (Playwright)
```

### Pré-requisitos

- **Contratos (`packages/contracts`)**: sem dependências externas, roda com `pnpm install`.
- **API (`apps/api`)**: testes de integração usam `mongodb-memory-server` (MongoDB real em memória), não precisam de MongoDB instalado. Defina `FILE_STORAGE_DRIVER=memory` para usar armazenamento em memória nos testes.
- **Frontend E2E (`apps/front-escora`)**: os testes E2E chamam a API real em `http://localhost:3001` e navegam pelo Next.js em `http://localhost:3000`. Antes de rodar, inicie ambos os serviços:
  ```bash
  # Terminal 1: API
  pnpm --filter=api dev
  # Terminal 2: Web
  pnpm --filter=front-escora dev
  # Terminal 3: E2E
  pnpm --filter=front-escora test:e2e
  ```

### O que está coberto

- **Contratos**: validação de schemas Zod (requests, anexos, transições de status, paginação).
- **API (integração HTTP)**: criação pública com anexos, validação de tipo/tamanho/limite de arquivos, rastreamento público por protocolo+token, listagem paginada e filtro por status, detalhe/atualização/mudança de status admin, upload/remoção/download de anexos, estatísticas.
- **Frontend E2E**: fluxos de cliente (criação, validação de arquivo), rastreamento, login admin e upload de anexos, todos contra a API real.

### O que está fora de escopo (intencionalmente)

Sem CI/CD, sem AWS S3 real (S3 testado com mock), sem testes de componente (React Testing Library), sem 100% de cobertura, sem testes de desempenho/carga, sem concorrência otimística adicional. Veja `docs/PROJECT_SCOPE.md` e `docs/EXECUTION_BRIEF.md`.

## Limitações Conhecidas e Próximas Melhorias

### Limitações Atuais
1. **Auth de admin é simulado** — usuário único, sem registro/reset/RBAC, segredo JWT com padrão hardcoded
2. **Sem recuperação de email/senha** — token de consulta mostrado uma vez, não pode ser recuperado
3. **Sem API de substituição de arquivo** — apenas adicionar/deletar anexos; substituição = delete + add
4. **Sem limpeza periódica de órfãos de storage** — transações compensatórias logadas mas não automatizadas
5. **Sem rate limiting** — endpoints públicos create/track podem ser abusados
6. **Sem audit logging** — histórico de status rastreia transições mas não todas ações do admin
7. **Testes de integração S3 não são obrigatórios** — adapter S3 testado com mock do AWS SDK; integração com AWS real opcional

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