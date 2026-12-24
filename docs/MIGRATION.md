# Migração Firebase → Supabase

A arquitetura canônica está em [`docs/architecture/CURRENT.md`](./architecture/CURRENT.md).
Supabase Auth, Postgres e Storage são a fonte de verdade. Firebase permanece
apenas como legado em retirada: nenhum fluxo novo deve gravar em Firestore,
Auth ou Storage do Firebase.

## Estado atual

- Login de aluno e visitante: `/auth`
- Login administrativo: `/admin/login`
- Dados de curso, matrícula, progresso, certificados e analytics: Supabase
- Pagamento comercial: Pix manual
- Stripe: somente modo de teste documentado, nunca cobrança de produção

## O que ainda pode aparecer

Módulos em `src/lib/firebase`, serviços legado e o script `scripts/sync_data.mjs`
existem para tooling e testes antigos. Eles não são o caminho de lançamento.
`npm run audit:firebase` lista as referências restantes. O corte final só remove
os pacotes `firebase` e `firebase-admin` quando `src/` não tiver mais imports de
runtime.

## Variáveis

Produção precisa das variáveis públicas e de serviço do Supabase. As variáveis
`NEXT_PUBLIC_FIREBASE_*` e `FIREBASE_*` são opcionais e só servem ao legado.

## Verificação

```bash
npm run audit:firebase
npm run audit:no-firebase
```

Não use este documento para migrar dados de Supabase de volta ao Firebase.
