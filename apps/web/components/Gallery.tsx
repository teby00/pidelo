"use client";

import { useEmblaCarousel } from "@repo/ui/components/carousel";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Thumb } from "@/app/(site)/product/[id]/thumbComponent";
import styles from "@/app/(site)/product/[id]/thumbs.module.css";

export function Gallery({ images }: { images: string[] }) {
	const slides = images.map((image, index) => ({ id: index, image }));
	const [selectedIndex, setSelectedIndex] = useState(0);

	const [emblaMainRef, emblaMainApi] = useEmblaCarousel();
	const [emblaThumbsRef, emblaThumbsApi] = useEmblaCarousel({
		containScroll: "keepSnaps",
		dragFree: true,
	});

	const onThumbClick = useCallback(
		(index: number) => {
			if (!emblaMainApi) return;
			emblaMainApi.scrollTo(index);
		},
		[emblaMainApi],
	);

	const onSelect = useCallback(() => {
		if (!emblaMainApi || !emblaThumbsApi) return;
		const idx = emblaMainApi.selectedScrollSnap();
		setSelectedIndex(idx);
		emblaThumbsApi.scrollTo(idx);
	}, [emblaMainApi, emblaThumbsApi]);

	useEffect(() => {
		if (!emblaMainApi) return;
		onSelect();
		emblaMainApi.on("select", onSelect).on("reInit", onSelect);
		return () => {
			emblaMainApi.off("select", onSelect).off("reInit", onSelect);
		};
	}, [emblaMainApi, onSelect]);

	if (slides.length === 0) {
		return (
			<div className="bg-default-100 flex aspect-square w-full items-center justify-center rounded-lg">
				<span className="text-muted-foreground text-sm">Sin imágenes</span>
			</div>
		);
	}

	return (
		<div className="space-y-4">
			<div className="embla overflow-hidden" ref={emblaMainRef}>
				<div className="embla__container flex -ml-4">
					{slides.map((slide) => (
						<div
							key={slide.id}
							className="embla__slide min-w-0 shrink-0 grow-0 basis-full pl-4"
						>
							<Image
								alt={`Imagen ${slide.id + 1}`}
								width={800}
								height={800}
								className="aspect-square h-full w-full rounded-lg object-cover"
								src={slide.image}
							/>
						</div>
					))}
				</div>
			</div>

			{slides.length > 1 ? (
				<div className={styles.thumbs}>
					<div className={styles.thumbs__viewport} ref={emblaThumbsRef}>
						<div className={styles.thumbs__container}>
							{slides.map((slide, index) => (
								<Thumb
									key={slide.id}
									onClick={() => onThumbClick(index)}
									selected={index === selectedIndex}
									index={index}
									image={slide.image}
								/>
							))}
						</div>
					</div>
				</div>
			) : null}
		</div>
	);
}
