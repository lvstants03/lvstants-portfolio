import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold tracking-tight transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-accent text-canvas hover:bg-accent-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]",
        secondary:
          "bg-surface-2 text-ink-primary border border-white/[0.1] hover:border-white/[0.2] hover:bg-surface-3",
        outline:
          "bg-transparent text-ink-primary border border-white/[0.12] hover:border-white/[0.24] hover:bg-white/[0.04]",
        ghost:
          "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-white/[0.05]",
        link: "text-accent underline-offset-4 hover:underline px-0",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-9 px-3.5 text-xs",
        lg: "h-12 px-6 text-sm",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
