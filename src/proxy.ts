import { NextResponse, type NextRequest } from "next/server";

// Közös jelszó az egész alkalmazásra, mert minden kérdés API-költséggel jár. A felhasználónév bármi lehet.
export function proxy(keres: NextRequest) {
  const jelszo = process.env.APP_JELSZO;
  if (!jelszo) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return new NextResponse("Nincs beállítva az APP_JELSZO.", { status: 503 });
  }

  if (kapottJelszo(keres.headers.get("authorization")) === jelszo) return NextResponse.next();
  return new NextResponse("Jelszó szükséges.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="ROI-kalkulator", charset="UTF-8"' },
  });
}

// A fejléc alakja: "Basic " + base64("felhasználó:jelszó")
function kapottJelszo(fejlec: string | null): string | null {
  const [tipus, kod] = (fejlec ?? "").split(" ");
  if (tipus !== "Basic" || !kod) return null;
  try {
    const adat = new TextDecoder().decode(Uint8Array.from(atob(kod), (c) => c.charCodeAt(0)));
    return adat.includes(":") ? adat.slice(adat.indexOf(":") + 1) : null;
  } catch {
    return null; // hibás base64
  }
}

export const config = { matcher: ["/((?!api/health|_next/static|favicon.ico).*)"] };
