"use client";

import * as React from "react";
import { ImagePlus, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ApiClientError, deleteUploadedImage, uploadImage } from "@/lib/api";
import { isManagedStorageUrl } from "@/lib/product-image";
import { toastError, toastSuccess, toastWarning } from "@/lib/toast";

const MAX_SIZE_MB = 10;
const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

interface ImageUploadProps {
  folder: "products" | "collections" | "reviews" | "avatars";
  value: string[];
  onChange: (urls: string[]) => void;
  maxFiles?: number;
  className?: string;
  label?: string;
  /** Larger preview for single cover/hero images */
  previewLayout?: "thumb" | "cover";
}

export function ImageUpload({
  folder,
  value,
  onChange,
  maxFiles = 5,
  className,
  label = "Upload images",
  previewLayout = "thumb",
}: ImageUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [deletingUrl, setDeletingUrl] = React.useState<string | null>(null);
  const [error, setError] = React.useState("");
  const [dragOver, setDragOver] = React.useState(false);

  async function handleFiles(files: FileList | File[]) {
    setError("");
    const list = Array.from(files);
    const remaining = maxFiles - value.length;

    if (remaining <= 0) {
      const message = `Maximum ${maxFiles} images allowed.`;
      setError(message);
      toastWarning(message);
      return;
    }

    const toUpload = list.slice(0, remaining);

    for (const file of toUpload) {
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        const message = `Each image must be ${MAX_SIZE_MB}MB or smaller.`;
        setError(message);
        toastWarning(message);
        return;
      }
      if (!ACCEPT.split(",").includes(file.type)) {
        const message = "Only JPEG, PNG, WebP, and GIF images are allowed.";
        setError(message);
        toastWarning(message);
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of toUpload) {
        const result = await uploadImage(file, folder);
        uploaded.push(result.url);
      }
      onChange([...value, ...uploaded]);
      if (uploaded.length === 1) {
        toastSuccess("Photo added");
      } else {
        toastSuccess(`${uploaded.length} photos added`);
      }
    } catch (reason) {
      const message =
        reason instanceof ApiClientError
          ? reason.message
          : "We couldn’t upload that photo. Please try again.";
      setError(message);
      toastError(reason, "We couldn’t upload that photo. Please try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function removeAt(index: number) {
    setError("");
    const url = value[index];
    if (!url) return;

    if (isManagedStorageUrl(url)) {
      setDeletingUrl(url);
      try {
        await deleteUploadedImage(url);
      } catch (reason) {
        const message =
          reason instanceof ApiClientError
            ? reason.message
            : "We couldn’t remove that photo.";
        setError(message);
        toastError(reason, "We couldn’t remove that photo.");
        setDeletingUrl(null);
        return;
      } finally {
        setDeletingUrl(null);
      }
    }

    onChange(value.filter((_, i) => i !== index));
    toastSuccess("Photo removed");
  }

  return (
    <div className={cn("space-y-3", className)}>
      <p className="text-sm font-medium">{label}</p>

      {value.length > 0 && (
        <div
          className={cn(
            "flex flex-wrap gap-3",
            previewLayout === "cover" && "flex-col",
          )}
        >
          {value.map((url, index) => (
            <div
              key={url}
              className={cn(
                "group relative overflow-hidden border border-border bg-secondary",
                previewLayout === "cover"
                  ? "aspect-[16/10] w-full max-w-lg"
                  : "h-24 w-24",
              )}
            >
              <img
                src={url}
                alt=""
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                aria-label="Remove image"
                disabled={deletingUrl === url}
                onClick={() => void removeAt(index)}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 disabled:opacity-50"
              >
                {deletingUrl === url ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <X className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {value.length < maxFiles && (
        <div
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            if (event.dataTransfer.files.length) {
              void handleFiles(event.dataTransfer.files);
            }
          }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed px-6 py-8 text-center transition-colors",
            dragOver
              ? "border-brand bg-brand/5"
              : "border-border hover:border-foreground/30 hover:bg-secondary/50",
          )}
        >
          {uploading ? (
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          ) : (
            <ImagePlus className="h-8 w-8 text-muted-foreground" />
          )}
          <div>
            <p className="text-sm font-medium">
              {uploading ? "Uploading..." : "Drop images or click to browse"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              JPEG, PNG, WebP, GIF · max {MAX_SIZE_MB}MB each · up to{" "}
              {maxFiles} images
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" disabled={uploading}>
            <Upload className="h-4 w-4" />
            Choose file
          </Button>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple={maxFiles > 1}
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.length) {
            void handleFiles(event.target.files);
          }
        }}
      />

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
