"use client";

import { Button as ButtonHero, Card } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type z from "zod";
import { addBanner } from "@/app/dashboard-admin/banners/new/actions";
/* import { addBanner } from "@/app/dashboard/banners/new/actions"; */
import { newBannerSchema } from "@/app/dashboard-admin/banners/new/schema";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  Dropzone,
  DropzoneContent,
  DropzoneEmptyState,
} from "../kibo-ui/dropzone";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

export default function NewBannerForm() {
  const [filePreview, setFilePreview] = useState<string | undefined>();

  const form = useForm({
    resolver: zodResolver(newBannerSchema),
    defaultValues: {
      title: "",
      description: "",
      callToActionText: "",
      callToActionUrl: "",
      image: "",
      active: true,
    },
  });

  console.log(form.formState.errors);
  console.log(form.getValues());

  async function onSubmit(data: z.infer<typeof newBannerSchema>) {
    await addBanner(data);
  }
  return (
    <>
      <div>
        <Card className="col-span-12 min-h-[250px] overflow-hidden rounded-3xl lg:col-span-6">
          {filePreview && (
            <Image
              alt="Banner image"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
              src={filePreview}
              width={1024}
              height={300}
            />
          )}

          <Card.Header className="z-10 text-white">
            <Card.Title className="font-semibold text-2xl max-w-[450px] tracking-wide text-black/70">
              {form.watch("title")}
            </Card.Title>
          </Card.Header>

          <Card.Footer className="z-10 mt-auto flex items-center justify-between">
            <div className="text-sm font-medium text-black/60">
              {form.watch("description")}
            </div>
            <ButtonHero
              className="bg-white text-black"
              size="sm"
              variant="tertiary"
            >
              {form.watch("callToActionText")}
            </ButtonHero>
          </Card.Footer>
        </Card>
      </div>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FieldSet>
          <FieldGroup>
            <Controller
              name="image"
              control={form.control}
              render={({ field }) => (
                <Dropzone
                  accept={{ "image/*": [".png", ".jpg", ".jpeg"] }}
                  onDrop={(value) => {
                    field.onChange(value[0]);
                    if (value.length > 0) {
                      const reader = new FileReader();

                      reader.onload = (e) => {
                        if (typeof e.target?.result === "string") {
                          setFilePreview(e.target?.result);
                        }
                      };
                      reader.readAsDataURL(value[0]);
                    }
                  }}
                  onError={console.error}
                >
                  <DropzoneEmptyState />
                  <DropzoneContent>
                    {filePreview && (
                      <div className="h-[102px] w-full ">
                        <Image
                          alt="Preview"
                          className="h-full w-full object-cover"
                          src={filePreview}
                        />
                      </div>
                    )}
                  </DropzoneContent>
                </Dropzone>
              )}
            />
            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel>Título</FieldLabel>
                  <Input
                    {...field}
                    aria-invalid={fieldState.invalid}
                    placeholder="Título..."
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel>Descripción</FieldLabel>
                  <Textarea
                    {...field}
                    aria-invalid={fieldState.invalid}
                    placeholder="Descripción..."
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              name="callToActionText"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field>
                  <FieldLabel>Texto de acción</FieldLabel>
                  <Input
                    {...field}
                    aria-invalid={fieldState.invalid}
                    placeholder="Texto de acción..."
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </FieldSet>

        <Button type="submit">Guardar</Button>
      </form>
    </>
  );
}
