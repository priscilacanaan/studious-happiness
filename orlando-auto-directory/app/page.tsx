import Link from "next/link";
import { activeCategories, allAreas } from "@/lib/directory";

export default function HomePage() {
  const categories = activeCategories();
  const areas = allAreas();

  return (
    <main>
      <h1>Serviços automotivos em Orlando</h1>
      <p className="muted">
        Oficinas e serviços de manutenção, com foco em Kissimmee e na região do MetroWest.
      </p>

      <h2>Escolha um serviço e um bairro</h2>
      <ul className="grid-links">
        {categories.flatMap((c) =>
          areas.map((a) => (
            <li key={`${c.slug}-${a.slug}`}>
              <Link href={`/${c.slug}/${a.slug}`}>
                {c.name}
                <br />
                <span className="muted">{a.name}</span>
              </Link>
            </li>
          )),
        )}
      </ul>
    </main>
  );
}
