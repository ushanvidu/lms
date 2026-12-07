"use client";

import { useState, useTransition, type ReactNode } from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { deleteItem, reorderItems } from "@/lib/actions/collections";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SortableList } from "@/components/dashboard/sortable-list";

/**
 * A list editor for one kind of item (classes, results, FAQ, ...): drag to reorder, add, edit and
 * delete. The form for one item is rendered by the caller inside a dialog; after a save the
 * Server Action refreshes the page and the new list arrives as props.
 */

export type CollectionItem = {
  id: string;
  title: string;
  subtitle?: string;
  /** Short status labels, e.g. "Full", "Hidden: no consent". */
  badges?: ReactNode;
  thumbUrl?: string | null;
};

export function CollectionEditor({
  siteId,
  kind,
  noun,
  items,
  renderForm,
  sortable = true,
  emptyText,
  addLabel,
  dialogDescription,
}: {
  siteId: string;
  kind: "class" | "venue" | "result" | "testimonial" | "resource" | "video" | "gallery" | "faq" | "post";
  /** Singular, lower case: "class", "question". */
  noun: string;
  items: readonly CollectionItem[];
  /** The edit form. `id` is null for a new item; call `close` after a successful save. */
  renderForm: (id: string | null, close: () => void) => ReactNode;
  sortable?: boolean;
  emptyText: ReactNode;
  addLabel?: string;
  dialogDescription?: ReactNode;
}) {
  const [editing, setEditing] = useState<string | null | undefined>(undefined); // undefined = closed, null = new
  const [confirming, setConfirming] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Optimistic order: reset whenever the server sends a different list.
  const serverKey = items.map((i) => i.id).join(",");
  const [order, setOrder] = useState<{ key: string; ids: string[] }>({ key: serverKey, ids: items.map((i) => i.id) });
  const ids = order.key === serverKey ? order.ids : items.map((i) => i.id);
  if (order.key !== serverKey) setOrder({ key: serverKey, ids });
  const ordered = ids.map((id) => items.find((i) => i.id === id)).filter((i): i is CollectionItem => Boolean(i));

  const reorder = (next: string[]) => {
    setOrder({ key: serverKey, ids: next });
    setProblem(null);
    startTransition(async () => {
      const result = await reorderItems(siteId, kind, next);
      if (!result.ok) setProblem(result.error);
    });
  };

  const remove = (id: string) =>
    startTransition(async () => {
      const result = await deleteItem(siteId, kind, id);
      setConfirming(null);
      if (!result.ok) setProblem(result.error);
    });

  const row = (item: CollectionItem, handle: ReactNode) => (
    <div className="flex items-center gap-3 px-2 py-2.5 sm:px-3">
      {sortable ? handle : null}
      {item.thumbUrl !== undefined ? (
        <div className="size-12 shrink-0 overflow-hidden rounded-md bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.thumbUrl ? <img src={item.thumbUrl} alt="" className="size-full object-cover" /> : null}
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.title || <span className="text-muted-foreground">Untitled</span>}</p>
        {item.subtitle ? <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p> : null}
        {item.badges ? <div className="mt-1 flex flex-wrap gap-1">{item.badges}</div> : null}
      </div>
      {confirming === item.id ? (
        <div className="flex items-center gap-1">
          <span className="hidden text-xs text-muted-foreground sm:inline">Delete?</span>
          <Button type="button" size="sm" variant="destructive" disabled={pending} onClick={() => remove(item.id)}>
            Delete
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setConfirming(null)}>
            Keep
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <Button type="button" size="icon" variant="ghost" aria-label={`Edit ${item.title}`} onClick={() => setEditing(item.id)}>
            <PencilIcon aria-hidden />
          </Button>
          <Button type="button" size="icon" variant="ghost" aria-label={`Delete ${item.title}`} onClick={() => setConfirming(item.id)}>
            <Trash2Icon aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {items.length === 0 ? null : sortable && items.length > 1 ? "Drag ⋮⋮ to change the order on your site." : null}
        </p>
        <Button type="button" onClick={() => setEditing(null)}>
          <PlusIcon aria-hidden /> {addLabel ?? `Add ${noun}`}
        </Button>
      </div>
      {problem ? (
        <p className="text-sm text-destructive" role="alert">
          {problem}
        </p>
      ) : null}
      {ordered.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{emptyText}</div>
      ) : sortable ? (
        <SortableList items={ordered} onReorder={reorder} renderItem={row} label={`${noun} list`} disabled={pending} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {ordered.map((item) => (
            <li key={item.id}>{row(item, null)}</li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== undefined} onOpenChange={(open) => (!open ? setEditing(undefined) : undefined)}>
        <DialogContent wide onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${noun}` : `New ${noun}`}</DialogTitle>
            <DialogDescription>{dialogDescription ?? "Changes appear in the preview straight away and on your site when you publish."}</DialogDescription>
          </DialogHeader>
          {editing !== undefined ? renderForm(editing, () => setEditing(undefined)) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
