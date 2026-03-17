import { redirect } from "next/navigation";

/** O mapa é a página inicial (/). Redireciona /mapa para /. */
export default function MapaPage() {
  redirect("/");
}
