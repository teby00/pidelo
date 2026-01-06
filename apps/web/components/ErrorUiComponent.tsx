import { CloudOff, LifeBuoy } from "lucide-react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Button } from "./ui/button";

export function ErrorUiComponent() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CloudOff />
        </EmptyMedia>
        <EmptyTitle>Error al conectar con el servidor</EmptyTitle>
        <EmptyDescription>
          Si el problema persiste, contactar con soporte.
        </EmptyDescription>
        <EmptyContent className="mt-4">
          <Button variant="outline" size="sm">
            <LifeBuoy />
            <span className="sr-only">Contactar con soporte</span>
            Contactar con soporte
          </Button>
        </EmptyContent>
      </EmptyHeader>
    </Empty>
  );
}
