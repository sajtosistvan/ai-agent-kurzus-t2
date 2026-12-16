export function Toltes({ kuldes }: { kuldes: boolean }) {
  return <div className="kartya toltes">{kuldes ? "Riport küldése…" : "Levél összeállítása…"}</div>;
}
