import { useState } from 'react'
import { problems, testimonials, solutions, plans, stats } from '../data'

const Block = ({ id, title, children }) => (
  <section id={id} className="mx-auto max-w-5xl px-[5vw] pt-[12vh] pb-4 text-center">
    {title && <h2 className="mb-4 text-[clamp(1.6rem,4vw,2.6rem)] font-bold">{title}</h2>}
    {children}
  </section>
)

const Grid = ({ children }) => (
  <ul className="my-6 grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4 text-left">{children}</ul>
)
const Card = ({ children }) => <li className="rounded-2xl border border-neutral-700 bg-card p-5">{children}</li>

export function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between bg-black/60 px-[5vw] py-3.5 backdrop-blur">
      <strong>W2A <span className="text-brand-red">Company</span></strong>
      <a href="#contato" className="rounded-lg bg-brand-green px-4 py-2 text-sm font-bold">Falar com especialista</a>
    </header>
  )
}

export function Content() {
  const [sent, setSent] = useState(false)
  const field = 'rounded-xl border border-neutral-600 bg-card p-3.5'
  return (
    <main>
      <Block title="Somos a sua parceira estratégica em marketing digital.">
        <p>Nossa missão é conectar o seu negócio com os clientes certos para que você tenha resultados satisfatórios.</p>
      </Block>
      <Block title="Já sentiu que está ficando para trás da concorrência?">
        <Grid>{problems.map((p) => <Card key={p}>{p}</Card>)}</Grid>
      </Block>
      <Block title="Histórias de Sucesso">
        <Grid>{testimonials.map((t) => (
          <Card key={t.who}>“{t.text}”<br /><b>{t.who}</b>, {t.role}</Card>
        ))}</Grid>
        <p>Empresas que somadas converteram +50 milhões em faturamento através do digital.</p>
      </Block>
      <Block title="Soluções Completas">
        <Grid>{solutions.map((s) => <Card key={s.title}><b>{s.title}</b><br />{s.text}</Card>)}</Grid>
      </Block>
      <Block title="Escolha o Plano Perfeito para o Seu Negócio">
        <Grid>{plans.map((p) => (
          <Card key={p.name}>
            <b>{p.name}</b>
            <i className="my-1 block text-2xl font-extrabold not-italic text-brand-green">{p.price}</i>
            {p.text}
          </Card>
        ))}</Grid>
      </Block>
      <section className="mx-auto grid max-w-5xl grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-5 px-[5vw] pt-[12vh] text-center">
        {stats.map((s) => (
          <div key={s.n}><b className="block text-4xl text-brand-red">{s.n}</b>{s.t}</div>
        ))}
      </section>
      <Block title="Nossas Credenciais">
        <p>+5 anos de mercado · Google Partner · CST em Google e Meta Ads · KOMMO Partner · Atendemos todo o Brasil</p>
      </Block>
      <Block id="contato" title="Vamos Conversar?">
        <form
          className="mx-auto my-6 grid max-w-md gap-3"
          onSubmit={(e) => { e.preventDefault(); setSent(true) }}
        >
          <input required placeholder="Nome" className={field} />
          <input required type="email" placeholder="E-mail" className={field} />
          <select className={field}><option>🇧🇷 +55</option><option>🇺🇸 +1</option><option>🇵🇹 +351</option></select>
          <input required placeholder="WhatsApp" className={field} />
          <button className="rounded-xl bg-brand-green px-6 py-3.5 font-bold">
            {sent ? 'Recebido! (demo)' : 'RECEBER MAIS INFORMAÇÕES'}
          </button>
        </form>
      </Block>
      <footer className="p-10 text-center text-sm opacity-50">© W2A Company — recriação de demonstração</footer>
    </main>
  )
}
