import Image from "next/image";
import type { Partner } from "@/lib/page-content";

/** Foto e mapa do instituto, seguidos dos parceiros cadastrados. */
export default function SpaceAndPartners({
  title,
  description,
  photo,
  address,
  partners,
}: {
  title: string;
  description: string;
  photo: string;
  address: string;
  partners: Partner[];
}) {
  const groups = [
    { kind: "comercial", label: "Parceiros comerciais" },
    { kind: "pessoa", label: "Pessoas parceiras" },
  ]
    .map((group) => ({
      ...group,
      items: partners.filter((partner) => partner.kind === group.kind),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <section className="mt-20" aria-labelledby="espaco-title">
        <h2 id="espaco-title" className="font-serif text-3xl text-primary">
          {title}
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-primary/70">
          {description}
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-areia">
            {photo ? (
              <Image
                src={photo}
                alt="Espaço do Instituto Figura Viva"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 560px"
              />
            ) : (
              <span className="text-sm text-primary/60">
                Foto do espaço em breve
              </span>
            )}
          </div>
          {address && (
            <iframe
              title={`Mapa: ${address}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="aspect-[4/3] w-full rounded-2xl border-0"
            />
          )}
        </div>
        {address && <p className="mt-3 text-sm text-primary/70">{address}</p>}
      </section>

      {groups.map((group) => (
        <section key={group.kind} className="mt-20">
          <h2 className="font-serif text-3xl text-primary">{group.label}</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((partner) => (
              <li
                key={partner.id}
                className="rounded-2xl border border-primary/10 p-5"
              >
                <h3 className="font-bold text-primary">{partner.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-primary/70">
                  {partner.description}
                </p>
                {partner.link && (
                  <a
                    href={partner.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Site ou rede social de ${partner.name}`}
                    className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline"
                  >
                    Visitar
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
