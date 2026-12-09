"use client";

import { AlertCircleIcon, ImageIcon, UploadIcon, XIcon } from "lucide-react";

import {
  FileMetadata,
  FileWithPreview,
  useFileUpload,
} from "../hooks/use-file-upload";
import { Button } from "./button";

type FileUploaderProps = {
  initialFiles?: FileMetadata[];
  // Controlled value from react-hook-form (optional). It's an array of File or FileMetadata
  value?: Array<File | FileMetadata>;
  // onChange should receive an array of File | FileMetadata so the parent (RHF) can store whatever it expects
  onChange?: (files: Array<File | FileMetadata>) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  accept?: string;
};

export function FileUploader({
  initialFiles,
  value,
  onChange,
  maxFiles = 6,
  maxSizeMB = 10,
  accept = "image/png,image/jpeg,image/jpg,image/webp,image/avif",
}: FileUploaderProps) {
  const maxSize = maxSizeMB * 1024 * 1024; // default

  const [
    { files, isDragging, errors },
    {
      handleDragEnter,
      handleDragLeave,
      handleDragOver,
      handleDrop,
      openFileDialog,
      removeFile,
      getInputProps,
    },
  ] = useFileUpload({
    accept,
    initialFiles,
    maxFiles,
    maxSize,
    multiple: true,
    onFilesChange: (filesWithPreview: FileWithPreview[]) => {
      // propagate to parent as raw File or FileMetadata
      onChange?.(
        filesWithPreview.map((f) => (f.file instanceof File ? f.file : f.file)),
      );
    },
  });

  return (
    <div className="flex flex-col gap-2">
      {/* Drop area */}
      <div
        className="relative flex min-h-52 flex-col items-center not-data-files:justify-center overflow-hidden rounded-xl border border-input border-dashed p-4 transition-colors has-[input:focus]:border-ring has-[input:focus]:ring-[3px] has-[input:focus]:ring-ring/50 data-[dragging=true]:bg-accent/50"
        data-dragging={isDragging || undefined}
        data-files={files.length > 0 || undefined}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          {...getInputProps()}
          aria-label="Upload image file"
          className="sr-only"
        />
        {files.length > 0 ? (
          <div className="flex w-full flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="truncate font-medium text-sm">
                ({files.length}) {files.length === 1 ? "imagen" : "imágenes"}{" "}
                subida{files.length > 1 ? "s" : ""}
              </h3>
              <Button
                disabled={files.length >= maxFiles}
                onClick={openFileDialog}
                size="sm"
                variant="outline"
              >
                <UploadIcon
                  aria-hidden="true"
                  className="-ms-0.5 size-3.5 opacity-60"
                />
                Añadir más
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
              {files.map((file) => (
                <div
                  className="relative aspect-square rounded-md bg-accent"
                  key={file.id}
                >
                  <img
                    alt={file.file.name}
                    className="size-full rounded-[inherit] object-cover"
                    src={file.preview}
                  />
                  <Button
                    aria-label="Remove image"
                    className="-top-2 -right-2 absolute size-6 rounded-full border-2 border-background shadow-none focus-visible:border-background"
                    onClick={() => removeFile(file.id)}
                    size="icon"
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-3 text-center">
            <div
              aria-hidden="true"
              className="mb-2 flex size-11 shrink-0 items-center justify-center rounded-full border bg-background"
            >
              <ImageIcon className="size-4 opacity-60" />
            </div>
            <p className="mb-1.5 font-medium text-sm">
              Arrastra tus imágenes aquí
            </p>
            <p className="text-muted-foreground text-xs">
              PNG, JPG, WEBP o AVIF (máx. {maxSizeMB}MB)
            </p>
            <Button className="mt-4" onClick={openFileDialog} variant="outline">
              <UploadIcon aria-hidden="true" className="-ms-1 opacity-60" />
              Seleccionar imágenes
            </Button>
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <div
          className="flex items-center gap-1 text-destructive text-xs"
          role="alert"
        >
          <AlertCircleIcon className="size-3 shrink-0" />
          <span>{errors[0]}</span>
        </div>
      )}
    </div>
  );
}
