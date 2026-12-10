import { useEffect, useRef, useState } from 'react'
import { english } from './translations'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import portrait from './assets/bryan-portrait-natural.webp'
import cv from './assets/Curriculum Vitae - Bryan Castano San Segundo.pdf'
import { projects, moreProjects, experience, earlier, education, toolGroups } from './portfolioData'
import { turnstileSiteKey } from './trackVisit'
import './index.css'

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollToPlugin)

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true" className={`inline-block transition-transform duration-300 ${diagonal ? 'group-hover:translate-x-1 group-hover:-translate-y-1' : 'group-hover:translate-x-1'}`}>{diagonal ? '↗' : '→'}</span>
}

function SectionHeading({ number, title, aside }) {
  return (
    <div className="section-heading flex flex-col gap-5 pt-6 relative md:flex-row md:items-end md:justify-between">
      <span className="section-line absolute inset-x-0 top-0 h-px origin-left bg-line" aria-hidden="true" />
      <div className="flex items-start gap-5 md:gap-12">
        <span className="section-number pt-2 font-mono text-xs text-accent">{number}</span>
        <h2 className="overflow-hidden pb-[0.08em] font-display text-5xl leading-[0.95] tracking-tight text-cream sm:text-6xl lg:text-7xl"><span className="section-title block">{title}</span></h2>
      </div>
      {aside && <p className="max-w-xs text-sm leading-relaxed text-muted md:text-right">{aside}</p>}
    </div>
  )
}

function App() {
  const root = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [language, setLanguage] = useState('es')
  const t = (text) => language === 'en' ? (english[text] ?? text) : text

  useEffect(() => { document.documentElement.lang = language }, [language])

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('header .shell > *', { opacity: 0, y: -14, duration: 0.6, stagger: 0.08 })
      .from('.hero-kicker', { opacity: 0, y: 18, duration: 0.65 }, '-=0.35')
      .from('.hero-line', { yPercent: 110, duration: 1.05, stagger: 0.12 }, '-=0.3')
      .from('.hero-photo', { clipPath: 'inset(100% 0 0 0)', scale: 1.08, duration: 1.15 }, '-=0.9')
      .from('.hero-after', { opacity: 0, y: 20, duration: 0.7, stagger: 0.08 }, '-=0.55')

    // Encabezados de capítulo: la raya se dibuja y el título sube desde su máscara, como el nombre del inicio.
    gsap.utils.toArray('.section-heading').forEach((heading) => {
      gsap.timeline({ defaults: { ease: 'power3.out' }, scrollTrigger: { trigger: heading, start: 'top 85%', once: true } })
        .from(heading.querySelector('.section-line'), { scaleX: 0, duration: 1.1, ease: 'power3.inOut' })
        .from(heading.querySelector('.section-number'), { opacity: 0, x: -10, duration: 0.5 }, '-=0.6')
        .from(heading.querySelector('.section-title'), { yPercent: 110, duration: 0.9 }, '-=0.55')
    })

    // Capturas de proyecto: se descubren de abajo arriba y sus tecnologías entran en cascada.
    gsap.utils.toArray('.project-card').forEach((card) => {
      gsap.timeline({ defaults: { ease: 'power3.out' }, scrollTrigger: { trigger: card, start: 'top 85%', once: true } })
        .from(card.querySelector('.project-frame'), { clipPath: 'inset(100% 0 0 0)', duration: 1.1, ease: 'power3.inOut' }, 0.15)
        .from(card.querySelectorAll('.tech-tag'), { opacity: 0, y: 10, duration: 0.45, stagger: 0.05 }, 0.7)
    })

    gsap.utils.toArray('.reveal').forEach((element) => {
      gsap.from(element, {
        opacity: 0, y: 42, duration: 0.85, ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true },
      })
    })
  }, { scope: root })

  // Capítulos como paneles por capas (demo «Layered pinning» de GSAP, sin bucle): cada capítulo se fija
  // al llegar a su final (o a su inicio si cabe en pantalla) y el siguiente lo tapa por completo.
  // El scroll encaja en el inicio de cada capítulo; dentro de los largos se puede leer con libertad.
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const chapters = gsap.utils.toArray('.chapter')
      const stops = chapters.map((chapter) => ScrollTrigger.create({ trigger: chapter, start: 'top top', end: 'bottom bottom' }))
      chapters.slice(0, -1).forEach((chapter) => {
        ScrollTrigger.create({
          trigger: chapter,
          start: () => (chapter.offsetHeight > window.innerHeight ? 'bottom bottom' : 'top top'),
          pin: true,
          pinSpacing: false,
          invalidateOnRefresh: true,
        })
      })
      ScrollTrigger.create({
        snap: {
          snapTo: (progress) => {
            const max = ScrollTrigger.maxScroll(window)
            const scroll = progress * max
            const points = [0, max, ...stops.flatMap((stop) => [stop.start, stop.end])]
            const nearest = gsap.utils.snap(points, scroll)
            return Math.abs(nearest - scroll) < window.innerHeight * 0.3 ? nearest / max : progress
          },
          duration: { min: 0.3, max: 0.8 },
          delay: 0.08,
          ease: 'power2.inOut',
        },
      })
    })
    return () => mm.revert()
  }, { scope: root })

  // Enlaces internos con desplazamiento animado. «#inicio» lleva hasta arriba del todo (header incluido).
  // Se mide el pin-spacer de los capítulos fijados porque el propio capítulo puede estar en position: fixed.
  useGSAP((context, contextSafe) => {
    const onClick = contextSafe((event) => {
      const link = event.target.closest('a[href^="#"]')
      const hash = link?.getAttribute('href')
      const target = hash && hash !== '#' && document.querySelector(hash)
      if (!target) return
      event.preventDefault()
      const anchor = target.parentElement.classList.contains('pin-spacer') ? target.parentElement : target
      const y = hash === '#inicio' ? 0 : anchor.getBoundingClientRect().top + window.scrollY
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const duration = reduced ? 0 : gsap.utils.clamp(0.6, 1.4, Math.abs(y - window.scrollY) / 3000)
      gsap.to(window, { scrollTo: { y, autoKill: true }, duration, ease: 'power3.inOut', overwrite: true })
      if (hash !== '#inicio') history.pushState(null, '', hash)
    })
    root.current.addEventListener('click', onClick)
    return () => root.current?.removeEventListener('click', onClick)
  }, { scope: root })

  // Botón de volver arriba: aparece cuando el header sale de la pantalla.
  useGSAP((context, contextSafe) => {
    gsap.set('.back-to-top', { autoAlpha: 0, y: 16 })
    ScrollTrigger.create({
      trigger: 'header',
      start: 'bottom top',
      onEnter: contextSafe(() => gsap.to('.back-to-top', { autoAlpha: 1, y: 0, duration: 0.5, ease: 'back.out(1.7)' })),
      onLeaveBack: contextSafe(() => gsap.to('.back-to-top', { autoAlpha: 0, y: 16, duration: 0.25, ease: 'power2.in' })),
    })
    // El relleno del botón sigue el avance de la página.
    gsap.to('.back-to-top-fill', {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true },
    })
  }, { scope: root })

  const closeMenu = () => setMenuOpen(false)

  return (
    <div ref={root} className="min-h-screen overflow-hidden bg-ink text-cream">
      <a className="skip-link" href="#contenido">{t("Ir al contenido")}</a>

      <header className="relative z-40 border-b border-line/70">
        <div className="shell flex h-20 items-center justify-between gap-5 md:grid md:grid-cols-[1fr_auto_1fr]">
          <a href="#inicio" className="group font-display text-xl font-bold tracking-tight sm:text-2xl" onClick={closeMenu} aria-label={t("Bryan Castaño, volver al inicio")}>BC<span className="text-accent">.</span></a>
          <nav aria-label={t("Navegación principal")} className="hidden items-center gap-8 text-[13px] text-muted md:flex">
            <a className="nav-link" href="#proyectos">{t("Proyectos")}</a>
            <a className="nav-link" href="#experiencia">{t("Experiencia")}</a>
            <a className="nav-link" href="#formacion">{t("Formación")}</a>
            <a className="nav-link" href="#sobre-mi">{t("Sobre mí")}</a>
          </nav>
          <div className="flex items-center gap-3 justify-self-end md:gap-6"><a href="mailto:bryan.sanse@gmail.com" className="group hidden items-center gap-3 text-sm font-medium text-cream transition-colors hover:text-accent md:inline-flex">{t("Hablemos")} <Arrow diagonal /></a><button type="button" onClick={() => setLanguage(language === 'es' ? 'en' : 'es')} className="border border-line px-3 py-2 text-xs font-medium text-cream hover:text-accent" aria-label={language === 'es' ? 'Switch to English' : 'Cambiar a español'}>{language === 'es' ? 'EN' : 'ES'}</button><button className="inline-flex h-10 w-10 items-center justify-center border border-line text-lg md:hidden" type="button" aria-label={t(menuOpen ? 'Cerrar menú' : 'Abrir menú')} aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>{menuOpen ? '×' : '☰'}</button></div>
        </div>
        {menuOpen && <nav className="absolute left-0 right-0 top-full flex flex-col border-b border-line bg-ink px-6 py-3 shadow-2xl md:hidden" aria-label={t("Navegación móvil")}>
          {[['Proyectos', '#proyectos'], ['Experiencia', '#experiencia'], ['Formación', '#formacion'], ['Sobre mí', '#sobre-mi'], ['Contacto', '#contacto']].map(([label, href]) => <a key={href} href={href} onClick={closeMenu} className="border-b border-line/60 py-4 font-display text-2xl last:border-0">{t(label)}</a>)}
        </nav>}
      </header>

      <main id="contenido">
        <section id="inicio" className="chapter hero relative isolate pb-12 pt-10 sm:pb-16 sm:pt-14 lg:pb-20 lg:pt-20">
          <div className="hero-orbit pointer-events-none absolute inset-0 -z-10" />
          <div className="shell hero-layout">
            <div className="hero-title relative z-10">
              <p className="hero-kicker mb-6 flex items-center gap-3 text-[11px] font-medium tracking-[0.1em] text-accent sm:mb-8 sm:text-xs">{t("DESARROLLADOR FULL STACK")}</p>
              <h1 className="font-display text-[clamp(4.1rem,9.5vw,9.5rem)] font-semibold leading-[0.82] tracking-[-0.078em] text-cream">
                <span className="block overflow-hidden pb-[0.09em]"><span className="hero-line block">Bryan</span></span>
                <span className="block overflow-hidden pb-[0.09em]"><span className="hero-line block">Castaño<span className="text-accent">.</span></span></span>
              </h1>
            </div>
            <div className="hero-after hero-picture">
              <div className="portrait-frame relative aspect-square overflow-hidden">
                <img className="hero-photo h-full w-full object-cover object-center" src={portrait} alt={t("Retrato de Bryan Castaño")} fetchPriority="high" />
              </div>
            </div>
            <div className="hero-details relative z-10">
              <div className="grid max-w-xl gap-5 border-t border-line pt-6 sm:grid-cols-[1fr_auto] sm:items-end">
                <p className="hero-after max-w-md text-lg leading-[1.55] text-cream/85 sm:text-xl">{t("Diseño y desarrollo soluciones digitales que funcionan de verdad, del dato a la interfaz.")}</p>
                <a href="#proyectos" className="hero-after text-link group inline-flex items-center gap-3 whitespace-nowrap text-sm font-semibold text-accent">{t("Ver proyectos")} <Arrow diagonal /></a>
              </div>
              <div className="hero-after hero-actions mt-7">
                <a href={cv} download className="action-primary group inline-flex items-center gap-3 bg-accent px-5 py-3 text-sm font-semibold text-ink">{t("Descargar CV")} <Arrow diagonal /></a>
                <a href="https://www.linkedin.com/in/bryan-castaño-san-segundo/" target="_blank" rel="noreferrer" className="action-secondary group inline-flex items-center gap-3 border border-line px-5 py-3 text-sm font-medium">LinkedIn <Arrow diagonal /></a>
                <a href="https://github.com/bryancastanosansegundo5" target="_blank" rel="noreferrer" className="action-secondary group inline-flex items-center gap-3 border border-line px-5 py-3 text-sm font-medium">GitHub <Arrow diagonal /></a>
              </div>
            </div>
          </div>
        </section>

        <section id="proyectos" className="chapter scroll-mt-20 pb-28 pt-14 md:pb-40 md:pt-20">
          <div className="shell">
          <SectionHeading number="01" title={t("Trabajo seleccionado")} />
          <div className="mt-12 grid gap-x-8 gap-y-20 md:mt-20 md:grid-cols-2">
            {projects.map((project) => {
              const projectUrl = project.live || project.demo
              const Visual = projectUrl ? 'a' : 'div'
              return <article key={project.name} className="project-card reveal">
              <Visual {...(projectUrl ? { href: projectUrl, target: '_blank', rel: 'noreferrer', 'aria-label': language === 'es' ? `Ver ${t(project.name)} en directo` : `View ${t(project.name)} live` } : {})} className="project-visual group block overflow-hidden border border-line bg-[#241d1c] p-2 sm:p-3">
                <div className="flex h-8 items-start justify-between gap-3 px-2">
                  <span className="flex gap-1.5 pt-1" aria-hidden="true"><i className="h-1.5 w-1.5 rounded-full bg-muted/60" /><i className="h-1.5 w-1.5 rounded-full bg-muted/60" /><i className="h-1.5 w-1.5 rounded-full bg-muted/60" /></span>
                  <span className="truncate font-mono text-[10px] text-muted">{t(project.name)}</span>
                  {projectUrl && <span className="project-open text-base leading-none text-accent" aria-hidden="true">↗</span>}
                </div>
                <div className="project-frame aspect-[16/9] overflow-hidden border border-line/70 bg-ink">
                  <img src={project.image} alt={language === 'es' ? `Captura del proyecto ${t(project.name)}` : `Screenshot of ${t(project.name)}`} loading="lazy" className="project-shot h-full w-full object-contain object-center" />
                </div>
              </Visual>
              <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-line pb-4">
                <h3 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{t(project.name)}</h3>
                <span className="shrink-0 text-xs text-muted">{t(project.type)}</span>
              </div>
              <p className="mt-4 max-w-[48ch] text-sm leading-relaxed text-muted">{t(project.description)}</p>
              <div className="mt-6 flex flex-wrap items-center gap-2">{project.stack.map((tech) => <span key={tech} className="tech-tag border border-line px-3 py-1.5 text-[11px] text-cream/75">{tech}</span>)}</div>
              {(project.live || project.demo || project.repo) && <div className="mt-6 flex items-center gap-6 text-sm">{project.live && <a className="text-link group font-medium text-accent" href={project.live} target="_blank" rel="noreferrer">{t("Ver proyecto")} <Arrow diagonal /></a>}{project.demo && <a className="text-link group font-medium text-accent" href={project.demo} target="_blank" rel="noreferrer">{t("Demo web")} <Arrow diagonal /></a>}{project.repo && <a className="text-link group text-muted hover:text-cream" href={project.repo} target="_blank" rel="noreferrer">{t("Código")} <Arrow diagonal /></a>}</div>}
            </article>})}
          </div>
          <div className="reveal mt-32 border-t border-line pt-6 md:mt-44">
            <div className="mb-9 flex flex-wrap items-end justify-between gap-5"><h3 className="font-display text-3xl tracking-tight sm:text-4xl">{t("Más proyectos y experimentos")}</h3><a className="text-link group text-sm font-semibold text-accent" href="https://github.com/bryancastanosansegundo5" target="_blank" rel="noreferrer">{t("Ver GitHub")} <Arrow diagonal /></a></div>
            <div>{moreProjects.map(([name, type, url]) => <a key={name} className="more-project group grid items-center gap-2 border-t border-line/70 py-4 sm:grid-cols-[1fr_1fr_auto] sm:gap-5" href={url} target="_blank" rel="noreferrer"><span className="font-display text-lg sm:text-xl">{t(name)}</span><span className="text-xs text-muted">{t(type)}</span><span className="more-project-arrow text-xl text-accent">↗</span></a>)}</div>
          </div>
          </div>
        </section>

        <section id="experiencia" className="chapter scroll-mt-20 py-28 md:py-40">
          <div className="shell">
            <SectionHeading number="02" title={t("Experiencia")} />
            <div className="mt-16 lg:mt-24">{experience.map((job) => <article key={`${job.company}-${job.period}`} className="experience-row reveal grid gap-4 border-t border-line py-8 md:grid-cols-[0.75fr_1.35fr_1.8fr] md:gap-8 md:py-11">
              <span className="font-mono text-xs text-accent md:pt-2">{t(job.period)}</span>
              <div><h3 className="font-display text-2xl font-medium leading-tight sm:text-3xl">{t(job.role)}</h3><p className="mt-2 text-sm text-accent">{job.company}</p></div>
              <p className="max-w-[55ch] text-sm leading-[1.8] text-muted md:pt-1">{t(job.description)}</p>
            </article>)}</div>
            <div className="reveal mt-7 border-t border-line pt-7 lg:grid lg:grid-cols-[0.75fr_3.15fr] lg:gap-8"><p className="mb-5 font-mono text-xs text-muted lg:mb-0">{t("Anteriormente")}</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{earlier.map(([company, role, period]) => <div key={`${company}-${period}`} className="border-l border-accent/50 pl-4"><p className="text-sm font-medium">{t(role)}</p><p className="mt-1 text-xs leading-relaxed text-muted">{t(company)} · {t(period)}</p></div>)}</div></div>
          </div>
        </section>

        <section id="formacion" className="chapter scroll-mt-20 py-28 md:py-40">
          <div className="shell">
          <SectionHeading number="03" title={t("Formación")} />
          <div className="mt-14 grid gap-4 lg:mt-20 lg:grid-cols-2">{education.map((item) => <article key={item.title} className={`reveal education-card flex min-h-52 flex-col justify-between border p-6 sm:p-8 ${item.current ? 'border-accent bg-accent text-ink' : 'border-line bg-panel/45'}`}>
            <div className="flex items-start justify-between gap-4"><span className={`text-xs font-medium ${item.current ? 'text-ink/70' : 'text-muted'}`}>{t(item.qualification)}</span>{item.current && <span className="h-2 w-2 rounded-full bg-ink" aria-label={t("En curso")} />}</div>
            <div><h3 className="mt-8 max-w-[20ch] font-display text-[clamp(1.6rem,3vw,2.5rem)] font-medium leading-[1.1] tracking-tight">{t(item.title)}</h3>{item.detail && <p className={`mt-3 text-xs ${item.current ? 'text-ink/70' : 'text-muted'}`}>{t(item.detail)}</p>}</div>
          </article>)}</div>
          </div>
        </section>

        <section id="sobre-mi" className="chapter scroll-mt-20 py-28 md:py-40">
          <div className="shell">
            <SectionHeading number="04" title={t("Sobre mí")} />
            <div className="reveal mt-14 lg:mt-20 lg:ml-[40%]">
              <p className="max-w-[65ch] text-sm leading-[1.9] text-muted">{t("Soy Bryan, desarrollador full stack con experiencia en aplicaciones web, sistemas empresariales e integraciones. He trabajado tanto en producto visual como en procesos internos que necesitan ser fiables. Ahora amplío ese recorrido con una especialización en Inteligencia Artificial y Big Data.")}</p>
              <div className="mt-12 border-t border-line pt-5">
                <h3 className="font-display text-2xl tracking-tight text-cream">{t("Desarrollo con inteligencia artificial")}</h3>
                <p className="mt-4 max-w-[65ch] text-sm leading-[1.9] text-muted">{t("Uso agentes de IA en mi flujo de desarrollo, con pruebas automatizadas y revisión personal de cada resultado.")}</p>
              </div>
              <div className="mt-12 space-y-8">{toolGroups.map(([category, ...tools]) => <div key={category} className="border-t border-line pt-5 sm:grid sm:grid-cols-[135px_1fr] sm:gap-6"><h3 className="mb-3 text-xs text-accent sm:mb-0">{t(category)}</h3><p className="text-sm leading-[1.9] text-cream/80">{tools.join(' / ')}</p></div>)}</div>
              <a href={cv} download className="text-link group mt-11 inline-flex items-center gap-4 border-b border-accent pb-2 text-sm font-semibold text-accent">{t("Descargar CV")} <Arrow diagonal /></a>
            </div>
          </div>
        </section>

        <section id="contacto" className="chapter scroll-mt-20 py-28 md:py-40">
          <div className="shell">
          <SectionHeading number="05" title={t("Contacto")} />
          <div className="reveal mt-12 lg:ml-[40%]">
            <div className="flex flex-col items-start gap-5"><a className="group break-all border-b border-accent pb-2 font-display text-xl text-accent sm:text-2xl" href="mailto:bryan.sanse@gmail.com">bryan.sanse@gmail.com <Arrow diagonal /></a><a className="group text-sm text-cream/80 hover:text-accent" href="tel:+34657423330">+34 657 423 330 <Arrow diagonal /></a></div>
          </div>
          <div className="reveal mt-28 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-6 text-xs text-muted"><span>© {new Date().getFullYear()} Bryan Castaño San Segundo</span><div className="flex gap-6"><a className="hover:text-accent" href="https://www.linkedin.com/in/bryan-castaño-san-segundo/" target="_blank" rel="noreferrer">LinkedIn ↗</a><a className="hover:text-accent" href="https://github.com/bryancastanosansegundo5" target="_blank" rel="noreferrer">GitHub ↗</a></div></div>
          {turnstileSiteKey && <p className="mt-4 text-[11px] leading-relaxed text-muted">{t("Registro de visitas sin cookies de seguimiento: fecha y hora, página, procedencia, país y tipo de dispositivo, conservados 12 meses. Para filtrar bots se usa")} <a className="underline hover:text-accent" href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noreferrer">Cloudflare Turnstile</a>.</p>}
          </div>
        </section>
      </main>
      <a href="#inicio" className="back-to-top group fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center overflow-hidden border border-line bg-ink/90 text-accent backdrop-blur transition-colors duration-300 hover:border-accent sm:bottom-8 sm:right-8" aria-label={t("Volver arriba")}>
        <span className="back-to-top-fill absolute inset-0 origin-bottom scale-y-0 bg-accent/15" aria-hidden="true" />
        <span className="relative text-lg leading-none transition-transform duration-300 group-hover:-translate-y-1" aria-hidden="true">↑</span>
      </a>
    </div>
  )
}

export default App
