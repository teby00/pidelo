import { Button, InputGroup, TextField } from "@heroui/react";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";

export function SearchForm() {
  const router = useRouter();
  const form = useForm({
    defaultValues: {
      searchValue: "",
    },
  });

  const onSubmit = (data: any) => {
    router.push(`/search/${data.searchValue}`);
  };
  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <TextField className="w-full max-w-[400px]">
        <InputGroup>
          <Controller
            name="searchValue"
            control={form.control}
            render={({ field }) => (
              <InputGroup.Input
                {...field}
                className="w-full"
                placeholder="Buscar..."
              />
            )}
          />
          <InputGroup.Suffix className="pr-2">
            <Button isIconOnly className="bg-transparent" type="submit">
              <Search />
            </Button>
          </InputGroup.Suffix>
        </InputGroup>
      </TextField>
    </form>
  );
}
