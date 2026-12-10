<div align="center">

<br />

# MaschTech CRM
### Gestão Comercial, Entregas &amp; Pós-Venda

Ferramenta interna da **MaschTech** para prospecção, controle de prazos de entrega e acompanhamento de carteira recorrente e chamados.

<br />

![Next.js](https://img.shields.io/badge/Next.js_15-090D16?style=flat-square&logo=next.js&logoColor=F8FAFC)
![TypeScript](https://img.shields.io/badge/TypeScript-090D16?style=flat-square&logo=typescript&logoColor=94A3B8)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-090D16?style=flat-square&logo=tailwindcss&logoColor=94A3B8)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-090D16?style=flat-square&logo=framer&logoColor=F8FAFC)
![Supabase](https://img.shields.io/badge/Supabase_Auth_+_RLS-090D16?style=flat-square&logo=supabase&logoColor=94A3B8)

</div>

---

## Módulos

| Módulo | Foco operacional |
| :--- | :--- |
| **Hoje** | Resumo operacional no topo (**MRR Ativo**, **Pipeline em Aberto**, **Entregas Ativas** e **Follow-ups Hoje**) + filas diretas do que resolver no dia. |
| **Prospecção** | Kanban em 6 etapas (`Mapeado` → `Fechado` / `Perdido`), WhatsApp com mensagem pronta, painel lateral com anotações e conversão direta para produção. |
| **Produção** | Controle de prazos com contagem de dias restantes/atrasados, checklist de etapas, links técnicos e passagem direta para a carteira recorrente. |
| **Recorrente &amp; SLA** | Tabela de mensalidades com alternância `Pago` / `Pendente` em 1 clique, status do sistema e histórico de chamados de suporte. |

---

## Identidade &amp; Segurança

- **Visual:** paleta oficial **MaschTech** (`#090D16`, `#0F172A`, `#475569`, `#94A3B8`, `#F8FAFC`, `#FFFFFF`), tipografia `Plus Jakarta Sans` + `Inter` + `JetBrains Mono` e transições fluidas com Framer Motion.
- **Acesso:** autenticação administrativa via **Supabase Auth**, proteção de rotas em `src/middleware.ts` e políticas **RLS** em `supabase/schema.sql`.

---

<div align="center">

<sub>Software interno e proprietário — <strong>MaschTech</strong>.</sub>

</div>
