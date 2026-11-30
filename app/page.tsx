import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="flex max-w-xl flex-col items-center gap-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight">Mizan</h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          Platform audit dan mitigasi bias algoritma pada pembiayaan mikro
          syariah untuk membantu mengevaluasi keadilan keputusan pembiayaan
          secara transparan dan terukur.
        </p>
        <Link href="/data" className={buttonVariants({ size: "lg" })}>
          Mulai Audit
        </Link>
      </div>
    </main>
  );
}
