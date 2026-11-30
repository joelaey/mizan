import { Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { TRANSPARANSI_CONTENT } from "@/content/transparansi";

export default function TransparansiPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Transparansi</h1>
        <p className="text-sm text-muted-foreground">
          Informasi mengenai tujuan, batasan, sumber data, dan penggunaan
          teknologi AI dalam platform Mizan.
        </p>
      </div>

      <Alert>
        <Info className="size-4" />
        <AlertTitle>Perhatian</AlertTitle>
        <AlertDescription>
          Bagian bertanda <strong>[ISI OLEH TIM: ...]</strong> adalah placeholder
          yang wajib dilengkapi oleh tim sebelum sistem dipublikasikan.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        {TRANSPARANSI_CONTENT.map((section, idx) => (
          <Card key={idx}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{section.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-foreground/90">
                {section.content}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Separator />

      <p className="text-xs text-muted-foreground">
        Halaman ini disusun sebagai bentuk akuntabilitas dan transparansi
        penggunaan sistem audit bias algoritma. Konten dapat diperbarui oleh tim
        di file <code>content/transparansi.ts</code>.
      </p>
    </div>
  );
}
