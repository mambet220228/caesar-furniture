"use client";

import { Trash2 } from "lucide-react";
import { deleteProduct } from "@/app/admin/products/actions";

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteProduct}
      onSubmit={(event) => {
        if (!window.confirm(`Удалить товар «${name}»? Это действие нельзя отменить.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="grid h-10 w-10 place-items-center rounded-full text-mute transition hover:bg-red-400/10 hover:text-red-300" aria-label={`Удалить ${name}`}>
        <Trash2 className="h-4 w-4" />
      </button>
    </form>
  );
}
