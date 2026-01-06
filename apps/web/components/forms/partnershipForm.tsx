"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle } from "lucide-react";
import { Fragment, useEffect, useTransition } from "react";
import {
  Controller,
  FormProvider,
  useForm,
  useFormContext,
} from "react-hook-form";
import type * as z from "zod";
import { GoogleIcon } from "@/app/(auth)/login/page";
import { addSolicitudColaborador } from "@/app/(site)/partnerships/actions";
import {
  identidadSchema,
  propositoSchema,
  sesionSchema,
} from "@/app/(site)/partnerships/shema";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/lib/auth-client";
import { defineStepper } from "../stepper";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../ui/input-group";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { Spinner } from "../ui/spinner";

const { useStepper, steps, utils } = defineStepper(
  { id: "sesion", label: "Autenticación", schema: sesionSchema },
  { id: "identidad", label: "Identidad", schema: identidadSchema },
  { id: "proposito", label: "Propósito", schema: propositoSchema }
);

export function PartnerForm() {
  const stepper = useStepper();

  const { data: session } = authClient.useSession();

  const form = useForm({
    mode: "onTouched",
    resolver: zodResolver(stepper.current.schema),
    defaultValues: {
      userId: session?.user.id || "",
      name: "",
      email: "",
      phone: "",
      message: "",
    },
  });

  useEffect(() => {
    if (session?.user.id) {
      form.setValue("userId", session.user.id);
    }
  }, [session?.user.id, form.setValue]);

  async function onSubmit() {
    if (stepper.isLast) {
      await addSolicitudColaborador(form.getValues());
    } else {
      stepper.next();
    }
  }

  const currentIndex = utils.getIndex(stepper.current.id);

  const isNextDisabled = stepper.isFirst && !session?.user.id;
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <nav aria-label="Checkout Steps" className="group my-4">
          <ol className="flex items-center justify-between gap-2">
            {stepper.all.map((step, index, array) => (
              <Fragment key={step.id}>
                <li className="flex items-center gap-4 flex-shrink-0">
                  <Button
                    type="button"
                    role="tab"
                    variant={index <= currentIndex ? "default" : "secondary"}
                    aria-current={
                      stepper.current.id === step.id ? "step" : undefined
                    }
                    aria-posinset={index + 1}
                    aria-setsize={steps.length}
                    aria-selected={stepper.current.id === step.id}
                    className="flex size-10 items-center justify-center rounded-full"
                    onClick={async () => {
                      const valid = await form.trigger();
                      if (!valid) return;
                      if (index - currentIndex > 1) return;
                      stepper.goTo(step.id);
                    }}
                  >
                    {index + 1}
                  </Button>
                  <span className="text-sm font-medium">{step.label}</span>
                </li>
                {index < array.length - 1 && (
                  <Separator
                    className={`flex-1 ${
                      index < currentIndex ? "bg-primary" : "bg-muted"
                    }`}
                  />
                )}
              </Fragment>
            ))}
          </ol>
        </nav>
        <FieldGroup className="py-8">
          {stepper.switch({
            sesion: () => <SesionComponent />,
            identidad: () => <IdentidadComponent />,
            proposito: () => <PropositoComponent />,
          })}

          <Field orientation="horizontal" className="justify-end">
            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="secondary"
                onClick={stepper.prev}
                disabled={stepper.isFirst}
              >
                Atrás
              </Button>
              <Button type="submit" disabled={isNextDisabled}>
                {stepper.isLast ? "Enviar solicitud" : "Siguiente"}
              </Button>
            </div>
          </Field>
        </FieldGroup>
      </form>
    </FormProvider>
  );
}

function SesionComponent() {
  const { data: session, isPending } = authClient.useSession();
  const [loadingGoogle, startTransition] = useTransition();
  const signInGoogle = () =>
    startTransition(async () => {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: window.location.href,
      });
    });

  if (isPending) {
    return (
      <div className="flex justify-center items-center h-40 gap-2">
        <Spinner />
        <p>Verificando sesión...</p>
      </div>
    );
  }

  if (session?.user.id && !isPending) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-emerald-500/80">
            <CheckCircle className="text-white" />
          </EmptyMedia>
          <EmptyTitle>Sesión iniciada</EmptyTitle>
          <EmptyDescription>
            Estás autenticado, Ya puedes continuar al siguiente paso.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <FieldSet>
      <FieldLegend>Iniciar Sesión</FieldLegend>
      <FieldDescription>
        Para comenzar tu solicitud de colaboración, por favor, inicia sesión con
        tu cuenta de Google.
      </FieldDescription>
      <div className="my-6 flex justify-center">
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={signInGoogle}
          disabled={loadingGoogle}
        >
          {loadingGoogle ? <Spinner /> : <GoogleIcon />}
          Continue with Google
        </Button>
      </div>
    </FieldSet>
  );
}

function IdentidadComponent() {
  const form = useFormContext<z.infer<typeof identidadSchema>>();
  return (
    <FieldSet>
      <FieldLegend>Identidad de la organizacion</FieldLegend>
      <FieldDescription>
        Esta información se utilizará para identificar a la organización en la
        plataforma.
      </FieldDescription>
      <FieldGroup>
        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field>
              <FieldLabel htmlFor="checkout-7j9-card-name-43j">
                Nombre de la organización
              </FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                id="checkout-7j9-card-name-43j"
                placeholder="Nombre de la organización"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field>
              <FieldLabel htmlFor="checkout-7j9-card-name-43j">
                Correo electrónico de contacto
              </FieldLabel>
              <Input
                {...field}
                aria-invalid={fieldState.invalid}
                id="checkout-7j9-card-name-43j"
                placeholder="correo@organizacion.com"
              />
              <FieldDescription>
                Este correo electrónico se utilizará para contactar a la
                organización.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="phone"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field>
              <FieldLabel htmlFor="checkout-7j9-card-name-43j">
                Teléfono de contacto (opcional)
              </FieldLabel>
              <InputGroup>
                <InputGroupInput
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id="email"
                  placeholder="12345678"
                />
                <InputGroupAddon>
                  <Label htmlFor="email">+53</Label>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>
                Este teléfono se utilizará para contactar a la organización.
              </FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
    </FieldSet>
  );
}

function PropositoComponent() {
  const form = useFormContext<z.infer<typeof propositoSchema>>();
  return (
    <>
      <FieldSet>
        <FieldLegend>Ah que te dedicas?</FieldLegend>
        <FieldDescription>
          Esta información no sera publicada, solo queremos conocer tu
          organización, necesidades y expectativas al trabajar juntos.
        </FieldDescription>
      </FieldSet>
      <FieldSet>
        <FieldGroup>
          <Controller
            name="message"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field>
                <Textarea
                  {...field}
                  aria-invalid={fieldState.invalid}
                  id="checkout-7j9-card-name-43j"
                  className="resize-none"
                  placeholder="Nos dedicamos a...  Nos gustaría trabajar con tu organización para... Esperamos poder..."
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>
      </FieldSet>
    </>
  );
}
