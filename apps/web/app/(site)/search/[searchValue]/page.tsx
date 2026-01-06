import { Button, Card } from "@heroui/react";
import Image from "next/image";
import Link from "next/link";
import { search } from "./services";

export default async function Search(
  props: PageProps<"/search/[searchValue]">
) {
  const { searchValue } = await props.params;
  const { data } = await search(searchValue);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Resultados para {searchValue}</h1>
      {data.map((product) => (
        <Link key={product.id} href={`/product/${product.slug}`}>
          <Card className="w-full items-stretch md:flex-row">
            <div className="relative h-[140px] w-full flex-shrink-0 overflow-hidden rounded-2xl sm:h-[120px] sm:w-[120px]">
              {product.image && (
                <Image
                  alt="Cherries"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-125 select-none object-cover"
                  loading="lazy"
                  src={product.image}
                  width={120}
                  height={120}
                />
              )}
            </div>
            <div className="flex flex-1 flex-col gap-3">
              <Card.Header className="gap-1">
                <Card.Title className="pr-8 text-lg">
                  {product.title}
                </Card.Title>
                <Card.Description className="text-secondary-foreground line-clamp-1">
                  {product.description}
                </Card.Description>
              </Card.Header>
              <Card.Footer className="mt-auto flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-foreground text-sm font-medium">
                  {Intl.NumberFormat("es-ES", {
                    style: "currency",
                    currency: "CUP",
                    currencyDisplay: "code",
                  }).format(300)}
                </span>
                <Button className="w-full sm:w-auto">Agregar al carrito</Button>
              </Card.Footer>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
}
