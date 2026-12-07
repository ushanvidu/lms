"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFormContext, useWatch } from "react-hook-form";
import type { z } from "zod";
import { savePost } from "@/lib/actions/posts";
import { postSchema, POST_KINDS } from "@/lib/validation/dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { EditorForm, useEditorForm } from "@/components/dashboard/form/editor-form";
import { SelectField, TextField } from "@/components/dashboard/form/fields";
import { ImageField } from "@/components/dashboard/form/image-field";
import { LocalizedField, useSiteLocales } from "@/components/dashboard/form/localized-field";
import { RichTextField } from "@/components/dashboard/form/rich-text-field";
import { cn } from "@/lib/utils";

export type PostValues = z.input<ReturnType<typeof postSchema>>;

const KIND_LABEL: Record<(typeof POST_KINDS)[number], string> = { NEWS: "News", ARTICLE: "Article", ANNOUNCEMENT: "Announcement" };

/**
 * One post: title, cover, text per language, and when it appears. Posts go live without
 * Publish: "Publish now" shows it at once, "Schedule" at the chosen Sri Lanka time.
 */
export function PostEditor({ siteId, id, values, coverUrl, sitePostsPath }: { siteId: string; id: string | null; values: PostValues; coverUrl: string | null; sitePostsPath: string }) {
  const router = useRouter();
  const { defaultLocale } = useSiteLocales();
  const schema = useMemo(() => postSchema(defaultLocale), [defaultLocale]);
  const api = useEditorForm(schema, values, (v) => savePost(siteId, id, v), {
    onSaved: (result) => {
      if (!id && result.id) router.replace(`/sites/${siteId}/posts/${result.id}`);
    },
  });
  const saveLabel = (status: PostValues["status"]) => (status === "DRAFT" ? "Save draft" : status === "SCHEDULED" ? "Schedule post" : "Publish post");
  const status = useWatch({ control: api.form.control, name: "status" });
  const slug = useWatch({ control: api.form.control, name: "slug" });

  return (
    <EditorForm
      api={api}
      submitLabel={saveLabel(status)}
      footer={
        id && slug ? (
          <a href={`/sites/${siteId}/preview?path=${encodeURIComponent(`${sitePostsPath}/${slug}`)}`} target="_blank" rel="noopener" className="text-sm underline underline-offset-4">
            Preview post
          </a>
        ) : null
      }
    >
      <Card>
        <CardContent className="space-y-5">
          <LocalizedField name="title" label="Title" required maxLength={140} />
          <RichTextField name="body" label="Text" />
          <LocalizedField name="excerpt" label="Short summary (optional)" multiline rows={2} maxLength={300} hint="Shown on your home page and on Google. Leave empty to use the start of the text." />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-5">
          <PublishChoice />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField name="kind" label="Kind" options={POST_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
            <TextField name="slug" label="Web address (optional)" placeholder="2027-al-batch-starts" hint="Leave empty to make one from the title." />
          </div>
          <ImageField siteId={siteId} name="coverAssetId" use="cover" label="Cover photo (optional)" initialUrl={coverUrl} hint="Cropped to 16:9. Also used when the post is shared on WhatsApp." />
        </CardContent>
      </Card>
    </EditorForm>
  );
}

function PublishChoice() {
  const { setValue, register } = useFormContext<PostValues>();
  const status = useWatch<PostValues, "status">({ name: "status" });
  const choices = [
    { value: "DRAFT", label: "Draft", hint: "Only you can see it" },
    { value: "PUBLISHED", label: "Publish now", hint: "Shows on your site at once" },
    { value: "SCHEDULED", label: "Schedule", hint: "Shows at a time you pick" },
  ] as const;
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">When should it appear?</legend>
      <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
        {choices.map((c) => (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={status === c.value}
            onClick={() => setValue("status", c.value, { shouldDirty: true, shouldValidate: true })}
            className={cn("rounded-lg border p-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50", status === c.value && "ring-2 ring-primary")}
          >
            <span className="block text-sm font-medium">{c.label}</span>
            <span className="block text-xs text-muted-foreground">{c.hint}</span>
          </button>
        ))}
      </div>
      {status === "SCHEDULED" ? <TextField name="publishAt" label="Date and time (Sri Lanka)" type="datetime-local" className="sm:w-64" /> : <input type="hidden" {...register("publishAt")} />}
    </fieldset>
  );
}
