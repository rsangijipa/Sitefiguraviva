# Lançamento sem EAD: inscrições, financeiro e WhatsApp

Aprovado em conversa em 22/12/2026.

## Objetivo

Lançar o site do Instituto Figura Viva para apresentar o Instituto, cursos,
formações e supervisão, receber inscrições e permitir que a Lilian administre
tudo com o mínimo de passos. O portal EAD não é lançado agora.

## Decisões

1. **EAD oculto, código preservado.** Uma chave (`NEXT_PUBLIC_EAD_ENABLED`,
   desligada por padrão) esconde links, textos, abas e telas do EAD no site e no
   painel. Com a chave desligada, `/portal` leva ao site e as telas de EAD do
   painel levam à visão geral. Ligar a chave restaura tudo.
2. **Inscrição no próprio site, sem conta nem senha.** Formulário curto: nome,
   WhatsApp, e-mail, profissão, cidade, mensagem e consentimento LGPD (nunca
   pré-marcado). Um curso pode, opcionalmente, usar um link externo (Google
   Forms) no lugar do formulário.
3. **Lista de inscrições** com as situações nova, em contato, confirmada e
   cancelada.
4. **Financeiro manual.** Ao confirmar uma inscrição, a Lilian informa valor,
   parcelas e primeiro vencimento, e o sistema cria as cobranças. Um clique
   marca como pago. A tela mostra recebido, a receber, atrasado e despesas, e
   exporta CSV que abre no Excel. O sistema não movimenta dinheiro.
5. **WhatsApp com um toque.** Modelos editáveis e uma lista diária de quem
   contatar (boas-vindas, vencimento próximo, atraso, lembrete de encontro). O
   texto abre pronto no WhatsApp e a Lilian toca em enviar. Sem API oficial e sem
   robôs não oficiais.

## Alternativas descartadas

- Google Forms como padrão: obriga a copiar cada inscrito para o financeiro e
  para o WhatsApp. Fica como opção por curso.
- API oficial do WhatsApp: exige cadastro da empresa, modelos aprovados e custo
  por mensagem. Reavaliar depois do lançamento.

## Regras

- Valores em centavos inteiros. A soma das parcelas é sempre igual ao total; os
  centavos que sobram ficam na primeira parcela.
- Vencimentos mensais no mesmo dia; em meses curtos, no último dia do mês.
- Cobrança paga não é apagada: para corrigir, desfaz-se o pagamento.
- Cancelar uma inscrição cancela só as cobranças em aberto.
- As tabelas novas só são acessíveis pelo servidor (RLS ligada, sem políticas).
- "Mensagem aberta" registra que o WhatsApp foi aberto, não que foi enviada.
