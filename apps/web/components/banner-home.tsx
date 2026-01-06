"use client";

import { Button, Card } from "@heroui/react";
import type { InferSelectModel } from "drizzle-orm";
import Autoplay from "embla-carousel-autoplay";
import Image from "next/image";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import type { bannerHome } from "@/db/schema";

type Banner = Omit<
  InferSelectModel<typeof bannerHome>,
  "imageId" | "active"
> & {
  image: string;
};

export function BannerHome({ data }: { data: Banner[] }) {
  return (
    <Carousel
      opts={{ loop: true }}
      plugins={[
        Autoplay({
          delay: 8000,
        }),
      ]}
    >
      <CarouselContent>
        {data.map((banner) => (
          <CarouselItem key={banner.id}>
            <Card className="col-span-12 min-h-[250px] overflow-hidden rounded-3xl lg:col-span-6">
              <Image
                alt={banner.title || "Imagen del banner"}
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
                src={banner.image}
                width={1024}
                height={300}
              />

              <Card.Header className="z-10 text-white">
                <Card.Title className="font-semibold text-2xl max-w-[450px] tracking-wide text-black/70">
                  {banner.title}
                </Card.Title>
              </Card.Header>

              <Card.Footer className="z-10 mt-auto flex items-center justify-between">
                <div className="text-sm font-medium text-black/60">
                  {banner.description}
                </div>
                <Button
                  className="bg-white text-black"
                  size="sm"
                  variant="tertiary"
                >
                  {banner.callToActionText}
                </Button>
              </Card.Footer>
            </Card>
          </CarouselItem>
        ))}
      </CarouselContent>
      {data.length > 1 && (
        <>
          <CarouselPrevious />
          <CarouselNext />
        </>
      )}
    </Carousel>
  );
}
