# Tutorial: colocar o banco do diretório no Supabase (passo a passo para leigos)

Tempo: cerca de 30 minutos. Custo: zero (plano gratuito). Você só precisa de um navegador no computador.

## Passo 1. Criar a conta
1. Abra **supabase.com** e clique em **Start your project**.
2. Escolha **Continue with GitHub** e entre com a mesma conta do GitHub do projeto.
3. Se pedir para criar uma **organização**, coloque um nome (ex.: "Orlando Auto") e escolha o plano **Free**.

## Passo 2. Criar o projeto
1. Clique em **New project**.
2. Preencha:
   - **Project name:** `orlando-auto-directory`
   - **Database password:** clique em **Generate a password** e **guarde essa senha** num lugar seguro (gerenciador de senhas). Não mande para ninguém.
   - **Region:** **East US (North Virginia)**, a mais perto da Flórida.
3. Clique em **Create new project** e espere 1 a 2 minutos até o painel aparecer.

## Passo 3. Criar as tabelas (schema.sql)
1. Em outra aba, abra o arquivo no GitHub:
   https://github.com/priscilacanaan/studious-happiness/blob/claude/upbeat-knuth-5mjz92/orlando-auto-directory/supabase/schema.sql
2. No canto direito, acima do código, clique no ícone **Copy raw file** (dois quadradinhos).
3. Volte ao Supabase. No menu da esquerda, clique em **SQL Editor**.
4. Clique em **New query** (ou no **+**). Apague o que estiver escrito e cole (Ctrl+V).
5. Clique em **Run** (canto inferior direito) ou aperte **Ctrl+Enter**.
6. Se aparecer um aviso dizendo que a consulta tem operações "destrutivas", clique em **Run this query**. É normal: o arquivo só remove regras antigas para recriá-las.
7. Deve aparecer **Success. No rows returned**. Pronto.

## Passo 4. Carregar os dados (seed.sql)
1. Abra:
   https://github.com/priscilacanaan/studious-happiness/blob/claude/upbeat-knuth-5mjz92/orlando-auto-directory/supabase/seed.sql
2. Copie igual ao passo anterior (**Copy raw file**).
3. No SQL Editor, clique em **New query**, cole e clique em **Run**.
4. Deve aparecer **Success**.

**Conferir:** no menu da esquerda, clique em **Table Editor** e depois em **businesses**. Devem aparecer **19 linhas**. Em **articles**, 13.

## Passo 5. Enviar as fotos
1. Baixe as fotos: abra
   https://github.com/priscilacanaan/studious-happiness/tree/claude/upbeat-knuth-5mjz92
   clique no botão verde **Code** → **Download ZIP**. Descompacte. As fotos estão em `orlando-auto-directory/public/photos/`.
2. No Supabase: menu da esquerda → **Storage** → clique no bucket **business-photos** (ele já foi criado no passo 3). As fotos já entram liberadas para o público.
3. Clique em **Upload files** e selecione as 14 fotos `.webp`. **Não mude os nomes dos arquivos.**

## Passo 6. Pegar as chaves para ligar o site
1. Menu da esquerda: **Project Settings** (engrenagem) → **API Keys** (ou **Data API**).
2. Copie:
   - **Project URL** (ex.: `https://abcd.supabase.co`)
   - a chave **publishable** (ou **anon public**)

   Essas duas podem ser compartilhadas: são usadas pelo site.
3. **Nunca compartilhe** a chave **secret** / **service_role** nem a senha do banco. Se vazar, gere outra no mesmo lugar.

## Como editar no dia a dia
- **Verificar um negócio:** Table Editor → **businesses** → na linha do negócio, mude **status** para `verified`, preencha **verified_at** com a data e **verified_note** com como você conferiu. Save.
- **Mudar telefone, horário ou site:** Table Editor → **locations**.
- **Esconder um negócio sem apagar:** em **businesses**, mude **published** para FALSE.
- **Ver reivindicações e anunciantes** (depois que os formulários forem ligados): tabelas **claims** e **ad_inquiries**.
- **Esconder uma foto:** Table Editor → **business_photos** → mude **rights_confirmed** para FALSE.

Você **não precisa criar usuário nem fazer login no site**: o painel do Supabase (Table Editor) já deixa você, que é responsável pelo projeto, ver e editar tudo. O público lê o diretório sem login.
- **Histórico de quem mudou o quê:** tabela **audit_log**.

## Se algo der errado
- **"relation already exists" ou "already exists":** você rodou de novo; não tem problema, os arquivos podem ser rodados mais de uma vez.
- **Já rodou o seed antigo e as fotos estão escondidas:** rode no SQL Editor `update public.business_photos set rights_confirmed = true;`
- **Erro no seed dizendo que uma tabela não existe:** o passo 3 não rodou até o fim. Rode o `schema.sql` de novo e depois o `seed.sql`.
- Qualquer outro erro: copie a mensagem vermelha e me mande.
