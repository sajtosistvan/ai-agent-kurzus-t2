import nodemailer from "nodemailer";
import { db } from "../db/kapcsolat.ts";

export type Level = { hivasId: string; szamitasId: number; cimzett: string; targy: string; szoveg: string };

// Egy jóváhagyott hívás egy levelet küldhet. A sort előbb foglaljuk le, és csak utána küldünk.
export async function riportKuldes({ hivasId, szamitasId, cimzett, targy, szoveg }: Level) {
  const foglalas = await db()
    .insertInto("kikuldott_riportok")
    .values({ hivas_id: hivasId, szamitas_id: szamitasId, cimzett, targy, szoveg, allapot: "folyamatban" })
    .onConflict((oc) => oc.column("hivas_id").doNothing())
    .returning("id")
    .executeTakeFirst();
  if (!foglalas) throw new Error("GUARDRAIL: ez a riport már kiment, egy jóváhagyás egy küldésre érvényes.");

  const lezaras = (allapot: "elkuldve" | "csak mentve" | "hiba") =>
    db().updateTable("kikuldott_riportok").set({ allapot }).where("id", "=", foglalas.id).execute();

  if (!process.env.SMTP_URL) {
    await lezaras("csak mentve");
    return { id: foglalas.id, cimzett, allapot: "csak mentve" as const };
  }
  try {
    await nodemailer.createTransport(process.env.SMTP_URL).sendMail({
      from: process.env.FELADO ?? "ROI-kalkulátor <roi@koris.example>",
      to: cimzett,
      subject: targy,
      text: szoveg,
    });
  } catch (hiba) {
    await lezaras("hiba");
    throw new Error("A levél küldése nem sikerült.", { cause: hiba });
  }
  await lezaras("elkuldve");
  return { id: foglalas.id, cimzett, allapot: "elkuldve" as const };
}
