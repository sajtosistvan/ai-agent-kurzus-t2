// Az SQL már íródás közben látszik, ahogy a modell streameli.
export function Toltes({ cel, sql }: { cel?: string; sql?: string }) {
  return (
    <>
      {cel ?? "Lekérdezés írása…"}
      {sql && <pre>{sql}</pre>}
    </>
  );
}
