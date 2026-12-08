import { Link } from "react-router";
import { buttonVariants } from "@/components/common/Button";
import { EmptyState } from "@/components/common/Feedback";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4">
      <title>Página não encontrada</title>
      <EmptyState
        title="Página não encontrada"
        description="O endereço pode estar errado ou a página foi removida."
        action={
          <Link to="/" className={buttonVariants()}>
            Ir para o início
          </Link>
        }
      />
    </main>
  );
}
