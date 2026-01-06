import { Card } from "@heroui/react";
import Image from "next/image";
import Link from "next/link";
import { getSections } from "@/app/(site)/services";

export async function ListSectionsHome() {
  const { data: sections } = await getSections();
  return (
    <div>
      {sections.map((section) => (
        <div key={section.id} className="space-y-4">
          <p className="text-2xl font-semibold">{section.title}</p>
          <div className=" grid grid-cols-4">
            {section.items.map((item) => (
              <Link key={item.id} href={item.url}>
                <Card className="col-span-4 gap-2 md:col-span-1">
                  <Card.Header>
                    <Image
                      src={item.image}
                      alt={item.url}
                      width={100}
                      height={100}
                      className="w-full h-full object-cover"
                    />
                  </Card.Header>
                  <Card.Content className="mt-1">
                    <p className="text-lg font-medium">{item.title}</p>
                  </Card.Content>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
