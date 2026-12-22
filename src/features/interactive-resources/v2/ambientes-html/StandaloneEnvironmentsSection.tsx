import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { standaloneEnvironments, standaloneEnvironmentHref } from "./catalog";
import { EnvironmentCover } from "./EnvironmentCover";
import "./ambientes-html.css";

/** Seção da página de Recursos com um card para cada ambiente HTML autônomo. */
export function StandaloneEnvironmentsSection() {
  return <section className="fv-envhtml" id="ambientes-html" aria-labelledby="fv-envhtml-title">
    <div className="fv-envhtml-inner">
      <header className="fv-envhtml-head">
        <span className="fv-envhtml-eyebrow"><Sparkles size={16} aria-hidden="true" /> Ambientes imersivos</span>
        <h2 id="fv-envhtml-title">Mundos para entrar e ficar um pouco</h2>
        <p>Experiências completas em 3D, cada uma com seu próprio cenário. Funcionam melhor em tela grande e com fones de ouvido.</p>
      </header>
      <ul className="fv-envhtml-grid">
        {standaloneEnvironments.map(item => <li key={item.slug}>
          <Link className="fv-envhtml-card" href={standaloneEnvironmentHref(item)} aria-label={`Entrar no ambiente: ${item.title}`}>
            <EnvironmentCover item={item} />
            <span className="fv-envhtml-body">
              <span className="fv-envhtml-tagline">{item.tagline}</span>
              <strong>{item.title}</strong>
              <span className="fv-envhtml-text">{item.description}</span>
              <span className="fv-envhtml-cta">Entrar <ArrowRight size={16} aria-hidden="true" /></span>
            </span>
          </Link>
        </li>)}
      </ul>
    </div>
  </section>;
}
