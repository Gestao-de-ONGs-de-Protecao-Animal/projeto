import { Check, MessageCircle, Share2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { shareUrl, usePublicSettings, useTrackEvent } from "@/api/queries/public";
import type { EventPage } from "@/api/types";
import { buttonVariants, type ButtonProps } from "@/components/common/Button";
import { useToast } from "@/hooks/UseToast";
import { cn } from "@/utils/cn";
import { whatsappLink } from "@/utils/whatsapp";

/**
 * Abre a conversa no WhatsApp da ONG com a mensagem pronta (RF08).
 * Sem número configurado, o botão some — evita um link quebrado.
 */
export function WhatsAppButton({
  message,
  page,
  animalId,
  children,
  className,
  size = "lg",
  variant = "whatsapp",
}: {
  message: string;
  page: EventPage;
  animalId?: string;
  children: ReactNode;
  className?: string;
  size?: ButtonProps["size"];
  variant?: "whatsapp" | "ink";
}) {
  const { settings } = usePublicSettings();
  const track = useTrackEvent();
  if (!settings.whatsappNumber) return null;
  return (
    <a
      href={whatsappLink(settings.whatsappNumber, message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track("WHATSAPP_CLICK", page, animalId)}
      className={cn(buttonVariants({ variant, size }), className)}
    >
      <MessageCircle aria-hidden />
      {children}
    </a>
  );
}

/** RF10: compartilha o link próprio do animal (com foto e nome na prévia). */
export function ShareButton({
  animalId,
  animalName,
  page,
  className,
}: {
  animalId: string;
  animalName: string;
  page: EventPage;
  className?: string;
}) {
  const track = useTrackEvent();
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = shareUrl(animalId);
    track("SHARE", page, animalId);
    if (navigator.share) {
      try {
        await navigator.share({ title: `Conheça ${animalName}`, url });
        return;
      } catch (error) {
        if ((error as DOMException).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copiado! Cole no WhatsApp ou nas redes sociais.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(url);
    }
  }

  return (
    <button type="button" onClick={share} className={cn(buttonVariants({ variant: "soft", size: "lg" }), className)}>
      {copied ? <Check aria-hidden /> : <Share2 aria-hidden />}
      Compartilhar
    </button>
  );
}
