# Programa Equilibra · site novo

Site estático (HTML + CSS + JS, sem build). Abra `index.html` no navegador.

## O que falta preencher (busque por `[EDITAR]`)
- Número do WhatsApp: `script.js`, no topo (`CONFIG.whatsapp`, só números com 55 + DDD).
- Faixas etárias de crianças e adolescentes.
- Equipe: nomes, CRP, formação, fotos.
- FAQ: duração do programa, presencial/online, convênio.
- Contato: endereço, email, Instagram.
- Rodapé: responsável técnica e CRP (o Código de Ética do psicólogo pede nome e CRP na divulgação).
- Confirmar se o programa oferece todas as frentes descritas em "Como funciona" (terapia individual, grupo com a família, apoio entre sessões, equipe de consultoria). Remova o que não fizer parte.

## Decisões
- Persona: mães e pais. Linguagem acolhedora, sem culpa e sem promessa de resultado.
- Partes interativas: "Você reconhece?", abas das habilidades da DBT, termômetro das emoções e formulário que abre o WhatsApp com a mensagem pronta.
- Aviso de crise (SAMU 192, CVV 188) fixo antes do rodapé.

## Balança 3D (abertura)
- `balanca.js` + `vendor/three.min.js` (three.js 0.149, licença MIT, salvo junto para não depender de CDN).
- Arraste "aceitar" (peso 3) e "mudar" (peso 2) pela barra, ou use os dois controles abaixo dela (teclado e leitor de tela).
- Equilíbrio quando 3 × distância de "aceitar" ≈ 2 × distância de "mudar". A plataforma fica dourada e um anel pulsa.
- Sem WebGL, aparece a balança antiga em CSS. Com "reduzir movimento" ativo, os pesos não caem e a balança quase não oscila.

## STOP guiado (seção "Respire")
- `stop.js`. Etapas: Pare (5 s), Passo atrás com respiração 4 · 1 · 6 (3, 5 ou 8 ciclos), Observe (3 perguntas), Prossiga.
- Botões Começar/Pausar/Continuar e Recomeçar; pausa sozinho se a pessoa troca de aba. O termômetro sugere o STOP a partir do nível 7.
