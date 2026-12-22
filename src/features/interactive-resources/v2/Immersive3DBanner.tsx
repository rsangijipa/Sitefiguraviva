import Image from "next/image";
import Link from "next/link";
import { IMMERSIVE_3D_PATH } from "@/components/resources/resourceCatalog";
import styles from "./Immersive3DBanner.module.css";

const previews = [
  { title: "Igarapé", image: "igarape.webp" },
  { title: "Ateliê do Gesto Lento", image: "atelie.webp" },
  { title: "Lago 3D", image: "lago.webp" },
];

export function Immersive3DBanner() {
  return (
    <section className={styles.card} aria-labelledby="ambientes-imersivos-titulo">
      <header className={styles.copy}>
        <h2 id="ambientes-imersivos-titulo">Ambientes Imersivos</h2>
        <p>Cenários interativos em 3D para tocar, observar e fazer uma pausa.</p>
      </header>
      <ul className={styles.previews} aria-label="Prévia dos ambientes">
        {previews.map(({ title, image }) => (
          <li key={image} className={styles.preview}>
            <Image fill unoptimized src={`/brand/recursos/ambientes-3d/${image}`} alt="" />
            <span>{title}</span>
          </li>
        ))}
      </ul>
      <Link className={styles.entry} href={IMMERSIVE_3D_PATH} prefetch={false}>
        Entrar nos ambientes
      </Link>
    </section>
  );
}
