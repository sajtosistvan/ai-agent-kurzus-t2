import type { InferToolInput, InferToolOutput, Tool } from "ai";
import type { ReactNode } from "react";

// Egy eszközhívás, ahogy a felület látja. A típusok az eszköz definíciójából jönnek.
export type EszkozPart<T extends Tool<any, any>> = {
  state: string;
  input?: Partial<InferToolInput<T>>;
  output?: InferToolOutput<T>;
  errorText?: string;
};

// Minden eszköz ugyanazt a három állapotot kezeli: töltés, hiba, eredmény.
export function Allapotok<T extends Tool<any, any>>(props: {
  part: EszkozPart<T>;
  toltes: ReactNode;
  eredmeny: (adat: InferToolOutput<T>) => ReactNode;
}) {
  const { part, toltes, eredmeny } = props;
  if (part.state === "output-error") return <div className="hiba">{part.errorText}</div>;
  if (part.state === "output-available" && part.output !== undefined) return <div className="kartya">{eredmeny(part.output)}</div>;
  return <div className="kartya toltes">{toltes}</div>;
}

export const ft = (n: number) => `${Math.round(n).toLocaleString("hu-HU")} Ft`;
export const szazalek = (arany: number) => `${Math.round(arany * 100)}%`;
