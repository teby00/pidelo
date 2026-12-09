"use client";
import { cn } from "@repo/ui/lib/utils";
import Image from "next/image";
import styles from "./thumbs.module.css";

type PropType = {
	selected: boolean;
	index: number;
	onClick: () => void;
	image?: string;
};

export function Thumb(props: PropType) {
	const { selected, index, onClick, image } = props;

	return (
		<div className={styles.thumbs__slide}>
			<button
				onClick={onClick}
				type="button"
				className={cn(styles.thumbs__slide__number)}
				style={{
					borderColor: selected
						? "var(--color-accent)"
						: "var(--detail-medium-contrast)",
					borderWidth: selected ? "3px" : "2px",
					transition: "all 0.2s ease",
				}}
			>
				{image ? (
					<div className="h-full w-full">
						<Image
							alt={`Thumbnail ${index + 1}`}
							src={image}
							width={300}
							height={300}
							className="w-full object-cover rounded-lg aspect-square"
						/>
					</div>
				) : (
					<span>{index + 1}</span>
				)}
			</button>
		</div>
	);
}
