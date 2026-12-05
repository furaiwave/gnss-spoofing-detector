import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-semibold uppercase tracking-wider transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 overflow-hidden",
  {
    variants: {
      variant: {
        default: "btn-cyber-primary",
        cyber: "btn-cyber-primary",
        cyan: "btn-cyber-cyan",
        green: "btn-cyber-green",
        destructive: "btn-cyber-danger",
        danger: "btn-cyber-danger",
        outline:
          "btn-cyber border-border/50 text-foreground hover:border-primary/50 hover:bg-primary/5",
        secondary:
          "btn-cyber border-border/50 text-muted-foreground hover:border-primary/50 hover:bg-muted/50",
        ghost: "btn-cyber-ghost",
        link: "text-cyber-cyan underline-offset-4 hover:underline",
        safe: "btn-cyber-green",
        warning:
          "btn-cyber border-cyber-orange/50 text-cyber-orange bg-cyber-orange/10 hover:bg-cyber-orange/20",
        critical:
          "btn-cyber border-cyber-pink/50 text-cyber-pink bg-cyber-pink/10 hover:bg-cyber-pink/20 animate-text-flicker",
      },
      size: {
        default: "h-11 px-6 py-2.5",
        sm: "h-9 rounded-md px-4 text-xs",
        lg: "h-12 rounded-lg px-8 text-base",
        xl: "h-14 rounded-lg px-10 text-lg",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  glow?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, glow, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const glowClass = glow
      ? variant === "destructive" || variant === "danger"
        ? "glow-red"
        : "glow-green"
      : "";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }), glowClass)}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
