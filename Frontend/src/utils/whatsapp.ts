/**
 * Link de conversa direta (wa.me) com mensagem pronta citando o animal (RF08).
 * Não usa API paga nem guarda dados de quem entra em contato.
 */
export function whatsappLink(number: string, message: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const sponsorMessage = (animalName: string, orgName: string) =>
  `Olá, ${orgName}! Vi a página de apadrinhamento e quero ajudar no tratamento de ${animalName}. Como posso contribuir?`;

export const adoptMessage = (animalName: string, orgName: string) =>
  `Olá, ${orgName}! Vi ${animalName} no catálogo e tenho interesse em adotar. Podemos conversar?`;

export const generalMessage = (orgName: string) =>
  `Olá, ${orgName}! Vi o site e gostaria de saber como posso ajudar.`;
