# AMISTOS · Landing page Radar 360

Landing page de conversão para a AMISTOS, baseada no conteúdo de amistos.com.br.
Arquivos estáticos: abra `index.html` no navegador ou publique a pasta em qualquer hospedagem.

## O que tem
- Hero com radar animado e CTA principal.
- Termômetro de "modo incêndio" interativo (sintomas).
- Radar 360 completo na própria página: as 15 perguntas reais, gráfico que se desenha a cada resposta, nota por dimensão e maior vazamento.
- Captura de lead depois do resultado; o envio abre o WhatsApp da Tayane com o resultado preenchido.
- Planos (gratuito e premium), HumanAI, método em 5 etapas, PDCA, Tayane Souto, mídia, formatos, FAQ e CTA final.
- Botão de WhatsApp flutuante e barra de CTA fixa no celular.

## Cores e fontes (as mesmas do site atual)
- Azul-marinho `#103456`, dourado `#EBC05F`, off-white `#FDFDF9`, cinza `#A8A9A9`.
- Montserrat (títulos) e Inter (texto).

## Painel de leads (`admin/`)
- Login com e-mail e senha (Supabase Auth). Papéis: **superadmin** (tudo + equipe) e **admin** (vê e move leads).
- Superadmin inicial: o e-mail cadastrado no convite inicial. Ela entra em `admin/` → "Primeiro acesso", cria a senha e confirma pelo e-mail.
- Kanban: Novos → Em contato → Diagnóstico agendado → Proposta enviada → Fechado / Perdido. Arrastar e soltar, histórico, notas, valor, responsável, CSV.
- Tempo real: lead novo da landing aparece na hora.
- `admin/?demo` abre com dados fictícios, sem login, só para visualizar.
- Banco: projeto Supabase `amistos`. Visitante só consegue criar lead; ler, editar e apagar exige login de admin (RLS).

## Para colocar no ar
- Trocar a marca em texto do topo pelo arquivo oficial da logo, se preferir.
- Política de Privacidade e Termos: adicionar os links no rodapé.
