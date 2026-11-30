"use client";

import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TradeoffPoint } from "@/lib/schemas";

export function TradeoffChart({ data }: { data: TradeoffPoint[] }) {
  const baselinePoints = data.filter(
    (p) => p.isBaseline || p.method === "sebelum debias"
  );
  const reweighingPoints = data.filter(
    (p) => !p.isBaseline && p.method === "reweighing"
  );
  const egPoints = data.filter(
    (p) => !p.isBaseline && p.method === "exponentiated_gradient"
  );
  const otherPoints = data.filter(
    (p) =>
      !p.isBaseline &&
      p.method !== "sebelum debias" &&
      p.method !== "reweighing" &&
      p.method !== "exponentiated_gradient"
  );

  return (
    <Card className="min-w-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">
          Kurva Trade-off Akurasi vs Bias
        </CardTitle>
        <CardDescription>
          Perbandingan akurasi model (sumbu X) terhadap Demographic Parity
          Difference (sumbu Y).
        </CardDescription>
      </CardHeader>
      <CardContent className="min-w-0 space-y-3">
        <div
          className="h-[280px] w-full min-w-0"
          role="img"
          aria-label="Grafik trade-off akurasi terhadap demographic parity difference"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 16, left: -8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                type="number"
                dataKey="accuracy"
                name="Akurasi"
                domain={["auto", "auto"]}
                tickFormatter={(val: number) => `${(val * 100).toFixed(0)}%`}
                tick={{ fontSize: 12 }}
                className="fill-muted-foreground"
              />
              <YAxis
                type="number"
                dataKey="demographicParityDifference"
                name="Demographic Parity Diff"
                domain={[0, "auto"]}
                tickFormatter={(val: number) => val.toFixed(2)}
                tick={{ fontSize: 12 }}
                className="fill-muted-foreground"
              />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                formatter={(value, name) => {
                  const num = typeof value === "number" ? value : Number(value);
                  if (!Number.isFinite(num)) return [String(value), name];
                  if (name === "Akurasi") {
                    return [`${(num * 100).toFixed(1)}%`, name];
                  }
                  return [num.toFixed(3), name];
                }}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  color: "var(--popover-foreground)",
                  borderRadius: "0.5rem",
                  fontSize: "0.75rem",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {baselinePoints.length > 0 && (
                <Scatter
                  name="Sebelum Debias"
                  data={baselinePoints}
                  fill="var(--destructive)"
                  shape="diamond"
                />
              )}
              {reweighingPoints.length > 0 && (
                <Scatter
                  name="Reweighing"
                  data={reweighingPoints}
                  fill="var(--chart-1)"
                  shape="circle"
                />
              )}
              {egPoints.length > 0 && (
                <Scatter
                  name="Exponentiated Gradient"
                  data={egPoints}
                  fill="var(--chart-2)"
                  shape="triangle"
                />
              )}
              {otherPoints.length > 0 && (
                <Scatter
                  name="Metode Lain"
                  data={otherPoints}
                  fill="var(--chart-3)"
                />
              )}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-muted-foreground">
          Menurunkan bias biasanya mengorbankan sedikit akurasi.
        </p>
      </CardContent>
    </Card>
  );
}
