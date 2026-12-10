import { useState } from 'react'
import { IMG, problems, benefits, testimonials, solutions, planGroups, stats, differentials, credentials, faq } from '../data'

const input = 'w-full rounded-md border border-neutral-600 bg-neutral-700/80 px-3 py-2.5 text-sm text-white placeholder:text-neutral-400'

function Step({ icon, children }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-neutral-900 p-8 text-center">
      <img src={IMG(icon)} alt="" className="h-12 w-12 text-red-600 md:h-16 md:w-16" />
      <p className="font-semibold">{children}</p>
    </div>
  )
}

export function Header() {
  return (
    <a href="#contato" className="fixed right-4 bottom-4 z-30 flex items-center gap-2 rounded-full bg-black/80 px-5 py-3 text-sm font-bold ring-1 ring-white/20 backdrop-blur">
      💬 Fale Conosco
    </a>
  )
}

export function Content() {
  const [sent, setSent] = useState(false)
  return (
    <main className="bg-black text-white">
      {/* Como participar */}
      <section id="contato" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="mb-12 text-center text-3xl font-bold md:text-4xl">Como participar?</h2>
        <div className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col justify-center gap-8">
            <Step icon="Planos%20Eficientes.svg">Preencha o <span className="text-red-600">formulário</span> com suas informações.</Step>
            <Step icon="Pacotes%20Personalizados.svg">Nosso time entrará em contato para <span className="text-red-600">agendar</span> seu atendimento com nosso <span className="text-red-600">especialista</span>.</Step>
          </div>
          <form className="grid gap-3 rounded-3xl bg-neutral-900 p-8" onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
            <input required className={input} placeholder="Qual é o seu nome e sobrenome?" />
            <input required type="email" className={input} placeholder="Qual seu e-mail corporativo" />
            <input className={input} placeholder="Qual o nome da sua empresa" />
            <div className="flex gap-0">
              <select className={input + ' !w-24 rounded-r-none'}><option>🇧🇷 +55</option><option>🇺🇸 +1</option><option>🇵🇹 +351</option><option>🇪🇸 +34</option></select>
              <input required className={input + ' rounded-l-none'} placeholder="Digite seu telefone" />
            </div>
            <input className={input} placeholder="Qual o faturamento mensal da sua empresa?" />
            <input className={input} placeholder="Qual o seu segmento?" />
            <select className={input} defaultValue=""><option value="" disabled>Escolha o plano</option>{planGroups.flatMap((g) => g.plans).map((p) => <option key={p.name}>{p.name}</option>)}</select>
            <button className="rounded-md bg-green-500 px-6 py-3 text-xs font-bold text-white hover:bg-green-600">
              {sent ? 'RECEBIDO! (demonstração)' : 'RECEBER MAIS INFORMAÇÕES'}
            </button>
          </form>
        </div>
      </section>

      {/* Faixa vermelha */}
      <section className="bg-gradient-to-b from-red-700 to-red-600 py-16 text-center">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="text-3xl font-bold md:text-5xl">Somos a sua parceira estratégica em marketing digital.</h2>
          <p className="mt-6 text-lg">Nossa missão é conectar o seu negócio com os clientes certos para que você tenha resultados satisfatório.</p>
        </div>
      </section>

      {/* Problemas */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-black uppercase leading-tight md:text-5xl">
            Já sentiu que está<br />
            <span className="bg-gradient-to-r from-red-500 via-rose-500 to-pink-500 bg-clip-text text-transparent">ficando para trás da concorrência?</span>
          </h2>
          <p className="mt-4 text-xs uppercase tracking-widest text-neutral-400">Nós podemos te ajudar</p>
        </div>
        <div className="rounded-2xl bg-white p-6 text-gray-900">
          <h3 className="mb-6 text-center font-bold">Se você enfrenta problemas como estes</h3>
          <ul className="space-y-4">{problems.map((p) => (
            <li key={p} className="flex items-center gap-3 text-sm"><span className="h-4 w-4 rounded-sm bg-gray-800" />{p}</li>
          ))}</ul>
          <a href="#contato" className="mt-6 block rounded-lg bg-red-600 px-4 py-3 text-center text-sm font-bold text-white">Dê o primeiro passo para resolver seus problemas de marketing Agora!</a>
        </div>
      </section>

      {/* Te ajudamos a ter */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="mb-10 text-center text-3xl font-bold">Te ajudamos a ter:</h2>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{benefits.map(([f, t]) => (
          <li key={f} className="overflow-hidden rounded-2xl bg-neutral-900">
            <img src={IMG(f)} alt="" className="h-44 w-full object-cover" loading="lazy" />
            <p className="p-4 text-sm font-semibold">{t}</p>
          </li>
        ))}</ul>
      </section>

      {/* Histórias de Sucesso */}
      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold md:text-4xl">Histórias de Sucesso</h2>
        <p className="mt-2 text-neutral-300">Veja como ajudamos empresas como a sua a alcançar novos patamares.</p>
        <ul className="my-10 grid gap-6 md:grid-cols-3">{testimonials.map((t) => (
          <li key={t.who} className="rounded-2xl bg-neutral-900 p-6 text-left">
            <p className="italic">“{t.text}”</p>
            <p className="mt-4 font-bold">{t.who}</p><p className="text-sm text-neutral-400">{t.role}</p>
          </li>
        ))}</ul>
        <p className="font-semibold">Faça parte das empresas que somadas converteram + de 50 milhões em faturamento através do digital.</p>
      </section>

      {/* Soluções */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center text-3xl font-bold md:text-4xl">Soluções Completas para Todos os Estágios do Seu Negócio</h2>
        <p className="mx-auto mt-3 max-w-3xl text-center text-neutral-300">Você precisa aumentar suas vendas, conquistar mais seguidores ou fortalecer sua marca? Temos a solução ideal.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">{solutions.map((s) => (
          <div key={s.title} className="rounded-3xl bg-neutral-900 p-6">
            <img src={IMG(s.img)} alt="" className="mb-4 h-48 w-full rounded-2xl object-cover" loading="lazy" />
            <h3 className="mb-3 text-center font-bold">{s.title}</h3>
            <ul className="list-disc space-y-1 pl-5 text-xs text-neutral-200">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        ))}</div>
      </section>

      {/* Faixa CTA */}
      <section className="bg-[#FF0000]/70 py-16 text-center">
        <h2 className="text-3xl font-bold">Pronto para transformar sua marca?</h2>
        <p className="mt-2">Entre em contato agora e descubra como podemos criar algo incrível juntos.</p>
        <a href="#contato" className="mt-6 inline-block rounded-lg bg-white px-6 py-3 font-bold text-red-700">DESCUBRA COMO PODEMOS AJUDAR</a>
      </section>

      {/* Planos */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-center text-sm uppercase tracking-widest text-red-500">Já sabe do que precisa?</p>
        <h2 className="mt-2 text-center text-3xl font-bold md:text-4xl">Escolha o Plano Perfeito para o Seu Negócio</h2>
        <p className="mx-auto mt-3 max-w-3xl text-center text-neutral-300">Sabemos que cada empresa tem necessidades únicas. Por isso, criamos planos personalizados que atendem tanto pequenos negócios quanto grandes corporações.</p>
        {planGroups.map((g) => (
          <div key={g.group} className="mt-12">
            <h3 className="mb-6 text-center text-xl font-bold text-red-500">{g.group}</h3>
            <div className="flex flex-wrap justify-center gap-6">{g.plans.map((p) => (
              <div key={p.name} className="flex w-full max-w-sm flex-col rounded-3xl bg-neutral-900 p-7 ring-1 ring-white/10 md:w-[calc(50%-1.5rem)] lg:w-[24rem]">
                <h4 className="font-bold">{p.name} <span className="font-normal text-neutral-400">- {p.sub}</span></h4>
                <p className="my-4">{p.price ? <><span className="text-sm">R$</span> <span className="text-4xl font-black">{p.price}</span><span className="text-sm text-neutral-400">/Mês</span></> : <span className="text-2xl font-black">Solicitar Proposta</span>}</p>
                <ul className="mb-6 flex-1 list-disc space-y-1 pl-5 text-sm">{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
                <a href="#contato" className="rounded-lg bg-gradient-to-r from-red-600 to-red-700 py-3 text-center text-xs font-bold uppercase">Escolher {p.name}</a>
              </div>
            ))}</div>
          </div>
        ))}
        <p className="mt-12 text-center">Ainda tem dúvida de qual o melhor plano para o seu negócio? <a href="#contato" className="font-bold underline">Entre em contato</a></p>
      </section>

      {/* Números e diferenciais */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-5">{stats.map(([a, b]) => (
          <div key={a} className="rounded-2xl bg-neutral-900 p-5"><b className="block text-xl text-red-500">{a}</b><span className="text-xs text-neutral-300">{b}</span></div>
        ))}</div>
        <h2 className="mt-16 mb-6 text-center text-3xl font-bold">Diferente das agências, você vai contar com:</h2>
        <ul className="mx-auto grid max-w-3xl gap-3">{differentials.map((d) => <li key={d} className="rounded-xl bg-neutral-900 p-4">✅ {d}</li>)}</ul>
      </section>

      {/* Credenciais e mapa */}
      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold">Nossas Credenciais</h2>
        <ul className="my-6 flex flex-wrap justify-center gap-3 text-sm">{credentials.map((c) => <li key={c} className="rounded-full bg-neutral-900 px-4 py-2">{c}</li>)}</ul>
        <h3 className="mt-12 text-2xl font-bold">Atendemos todo o Brasil</h3>
        <img src={IMG('mapa.webp')} alt="Mapa do Brasil" className="mx-auto mt-4 w-full max-w-3xl opacity-40" loading="lazy" />
        <p className="mt-4 font-semibold">Venha fazer parte do nosso mapa!</p>
      </section>

      {/* CTA final + FAQ */}
      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold">Não espere mais! Comece a transformar o seu negócio hoje!</h2>
        <p className="mt-2 text-neutral-300">Está na hora de investir no futuro do seu negócio. Temos a solução perfeita para você!</p>
        <a href="#contato" className="mt-6 inline-block rounded-lg bg-green-600 px-8 py-3 font-bold">Vamos Conversar?</a>
        <h3 className="mt-16 mb-4 text-2xl font-bold">Perguntas Frequentes</h3>
        <div className="space-y-2 text-left">{faq.map((q) => (
          <details key={q} className="rounded-xl bg-neutral-900 p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 text-sm text-neutral-300">Fale conosco para saber mais.</p></details>
        ))}</div>
        <div className="mt-12 rounded-3xl bg-neutral-900 p-8"><h3 className="text-xl font-bold">Tem alguma dúvida?</h3><p className="mt-2 text-sm">Fale conosco!<br />Vamos te ajudar a montar um plano estratégico para o seu negócio ou serviço de acordo com a sua necessidade.</p></div>
      </section>

      <footer className="flex flex-wrap items-center justify-center gap-8 px-6 py-12 text-xs text-neutral-300">
        <img src={IMG('logo-large.webp')} alt="W2A Company" className="h-10" />
        <img src={IMG('google.webp')} alt="Google Partner" className="h-10" />
        <img src={IMG('kommo.webp')} alt="Kommo Partner" className="h-8" />
        <p className="w-full text-center">© 2024 W2A Company. Todos os direitos reservados. · recriação de demonstração</p>
      </footer>
    </main>
  )
}
