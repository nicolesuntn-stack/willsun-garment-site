"use client";

import { useState } from "react";

import { addToCart } from "@/lib/cart";

type AddToCartButtonProps = {
  prominent?: boolean;
  compact?: boolean;
  item: {
    sku?: string;
    slug: string;
    name: string;
    category: string;
  };
  addLabel: string;
  addedLabel: string;
  existsLabel: string;
};

export function AddToCartButton({
  prominent,
  compact,
  item,
  addLabel,
  addedLabel,
  existsLabel,
}: AddToCartButtonProps) {
  const [status, setStatus] = useState<"idle" | "added" | "exists">("idle");

  const [hovered, setHovered] = useState(false);

  function onAdd() {
    const result = addToCart(item);
    if (prominent) setHovered(false);
    setStatus(result.added ? "added" : "exists");
  }

  const hint =
    status === "added" ? addedLabel : status === "exists" ? existsLabel : "";

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={onAdd}
        onPointerEnter={prominent ? (event) => setHovered(event.pointerType === "mouse") : undefined}
        onPointerLeave={prominent ? () => setHovered(false) : undefined}
        aria-label={addLabel}
        title={addLabel}
        className={prominent ? `min-h-14 rounded-lg border px-2 py-2 text-sm font-semibold sm:text-base ${hovered ? "border-[#c94d08] bg-[#c94d08] text-white" : "border-primary bg-white text-primary"}` : "min-h-11 min-w-11 rounded-full border border-ink px-2 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-white"}
      >
        {compact && (
          <svg
            className="mx-auto sm:hidden"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M1 3h3l3 13h12l3-10H5M13 8v6m-3-3h6" />
            <circle cx="9" cy="20" r="1" />
            <circle cx="18" cy="20" r="1" />
          </svg>
        )}
        <span className={compact ? "hidden sm:inline" : ""}>{addLabel}</span>
      </button>
      {hint ? (
        <span role="status" className="text-xs text-primary">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
