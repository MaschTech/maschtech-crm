<div align="center">

<br />

# Masch Tech OS
### CRM Comercial &amp; Gestão Operacional

Sistema interno oficial da **Masch Tech** para operação comercial, controle rigoroso de prazos de entrega e gestão de carteira recorrente &amp; SLA.

<br />

![Next.js](https://img.shields.io/badge/Next.js_15-09090B?style=flat-square&logo=next.js&logoColor=FAFAFA)
![TypeScript](https://img.shields.io/badge/TypeScript-09090B?style=flat-square&logo=typescript&logoColor=10B981)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-09090B?style=flat-square&logo=tailwindcss&logoColor=10B981)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-09090B?style=flat-square&logo=framer&logoColor=FAFAFA)
![Supabase](https://img.shields.io/badge/Supabase_Auth_+_RLS-09090B?style=flat-square&logo=supabase&logoColor=10B981)

</div>

---

## Módulos do Sistema

| Módulo | Responsabilidade |
| :--- | :--- |
| **Visão Geral** | KPIs executivos em tempo real no topo: **MRR**, **Pipeline de Vendas**, **Projetos em Produção** e **Follow-ups de Hoje**. |
| **Funil de Prospecção** | Kanban de 6 etapas (`Mapeado` → `Fechado` / `Perdido`), drag-and-drop, WhatsApp direto com mensagem contextual, Apple Sheet lateral com histórico de notas e conversão em 1 clique para produção. |
| **Projetos em Produção** | Garantia de prazo com contagem regressiva semafórica (`> 5d` verde, `<= 5d` âmbar, vencido vermelho), checklist personalizável, links de GitHub/Vercel e ativação direta na recorrência. |
| **Carteira &amp; SLA** | Gestão de mensalidades com alternância `Pago` / `Pendente` em 1 clique, monitoramento de status do sistema e registro de chamados de pós-venda com tempo decorrido de SLA. |

---

## Arquitetura &amp; Segurança

- **Interface:** estética *Apple Productivity / Linear* em Dark Mode nativo (`#09090B` / `#121215`) com alternância para Light Mode (`#F5F5F7`), tipografia `Inter` + `JetBrains Mono` para métricas e datas, e navegação responsiva para desktop e mobile.
- **Proteção de Acesso:** autenticação administrativa via **Supabase Auth**, bloqueio de rotas por **Middleware** (`src/middleware.ts`) e políticas de **Row Level Security (RLS)** exclusivas para sessões autenticadas (`supabase/schema.sql`).

---

<div align="center">

<sub>Software interno e proprietário — <strong>Masch Tech</strong>. Acesso restrito à operação administrativa.</sub>

</div>
