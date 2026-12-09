"use client";

import { Button, Form, Label, Radio, RadioGroup } from "@heroui/react";
import clsx from "clsx";
import { ShoppingBasketIcon } from "lucide-react";
import { useForm } from "react-hook-form";

type Options = {
  id: string;
  name: string;
  position: number;
  productId: string;
  values: {
    id: string;
    value: string;
    optionId: string;
  }[];
}[];

export function FormDetail({ options }: { options: Options }) {
  const form = useForm({
    defaultValues: {
      options: options.map((option) => ({
        id: option.id,
        value: "",
      })),
    },
  });

  const onSubmit = (data: any) => {
    console.log(data);
  };

  return (
    <Form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
    >
      {options.map((option, index) => (
        <RadioGroup
          key={option.id}
          onChange={(v) => {
            const [index, value] = v.split(".");
            if (!value || !index) return;
            form.setValue(`options.${parseInt(index)}.value`, value);
          }}
        >
          <Label>{option.name}</Label>
          <div className="flex gap-4">
            {option.values.map((value) => (
              <Radio
                key={value.id}
                value={`${index}.${value.id}`}
                className={clsx(
                  "group rounded-xl border border-transparent bg-surface px-5 py-2 transition-all data-[selected=true]:border-accent data-[selected=true]:bg-accent/10",
                  "data-[focus-visible=true]:border-accent data-[focus-visible=true]:bg-accent/10",
                )}
              >
                <Radio.Content>{value.value}</Radio.Content>
              </Radio>
            ))}
          </div>
        </RadioGroup>
      ))}
      <Button className="w-full" type="submit">
        <ShoppingBasketIcon />
        Agregar al carrito
      </Button>
    </Form>
  );
}
