import { opsSurface } from "@/components/ops/shared/ops-theme";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const ProductsLoading = () => (
  <div className={cn(opsSurface.panel, "flex w-full flex-col gap-3 p-4")} role="status">
    <span className="sr-only">Cargando productos…</span>
    {[1, 2, 3, 4, 5, 6].map((item) => (
      <Skeleton className="h-14 w-full rounded-xl" key={item} />
    ))}
  </div>
);
