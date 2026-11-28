import { useState, type FormEvent } from "react";
import { Send, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";

const FORMSPREE_ENDPOINT = import.meta.env.VITE_FORMSPREE_ENDPOINT as string | undefined;

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

/**
 * Contact-developer form. Works for visitors and signed-in users alike.
 * Submissions are delivered via Formspree (endpoint configured through
 * VITE_FORMSPREE_ENDPOINT — never hardcoded).
 */
export function ContactForm({ onSent }: { onSent?: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");

  function validate(): boolean {
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Please enter a valid email address";
    if (message.trim().length < 10) next.message = "Message should be at least 10 characters";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validate()) return;

    if (!FORMSPREE_ENDPOINT) {
      toast.error("Contact form is not configured yet", {
        description: "Set VITE_FORMSPREE_ENDPOINT to enable submissions.",
      });
      return;
    }

    setStatus("submitting");
    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      });
      if (!response.ok) throw new Error("submission failed");
      setStatus("success");
      toast.success("Message sent!", { description: "Thanks for reaching out — you'll hear back soon." });
      setName("");
      setEmail("");
      setMessage("");
      setErrors({});
      onSent?.();
      setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("idle");
      toast.error("Could not send your message", {
        description: "Please try again in a moment or email the developer directly.",
      });
    }
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-foreground">
          <MailCheck className="h-8 w-8" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">Message sent!</h3>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Thank you for reaching out. The developer will get back to you soon.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="contact-name">Full Name</Label>
        <Input
          id="contact-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          aria-invalid={Boolean(errors.name)}
        />
        {errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-email">Email Address</Label>
        <Input
          id="contact-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email ? <p className="text-xs text-destructive">{errors.email}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="contact-message">Message</Label>
        <Textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell me what's on your mind…"
          rows={6}
          aria-invalid={Boolean(errors.message)}
        />
        {errors.message ? <p className="text-xs text-destructive">{errors.message}</p> : null}
      </div>

      <Button type="submit" className="w-full sm:w-auto" disabled={status === "submitting"}>
        {status === "submitting" ? (
          <>
            <Spinner />
            Sending…
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Send Message
          </>
        )}
      </Button>
    </form>
  );
}
