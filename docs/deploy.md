# Kiadás Railwayre

A környezet nulláról felépíthető a Railway MCP-vel, a Claude Code-ból. Egy projekt két szolgáltatásból áll: `Postgres` és `web`.

## Előkészítés

~~~
claude mcp add --transport http railway https://mcp.railway.com
~~~

A Claude Code-ban az `/mcp` parancs mutatja, hogy a kapcsolat él-e, és itt lehet belépni.

A titkokat (`ANTHROPIC_API_KEY`, `APP_JELSZO`) ne írd a beszélgetésbe. Ezeket a Railway felületén add meg: `web` szolgáltatás, Variables.

## Lépések

Minden lépés után nézd meg az eredményt, és csak utána add ki a következőt.

### 1. Projekt és adatbázis

~~~
Hozz létre egy roi-kalkulator nevű projektet a Railwayen, és tegyél bele egy Postgres adatbázist.
~~~

Eszközök: `create-project`, `deploy-template`

### 2. Üres szolgáltatás és változók

~~~
Hozz létre egy üres web szolgáltatást. Állítsd be a változóit:
DATABASE_URL a Postgres szolgáltatás DATABASE_URL változójára hivatkozzon,
OLVASO_JELSZO és a JOVAHAGYAS_TITOK legyen két külön véletlen érték, a MODELL pedig claude-haiku-5-5.
A titkok értékét ne írd ki.
~~~

Eszközök: `create-service`, `set-variables`

Most add meg a felületen az `ANTHROPIC_API_KEY` és az `APP_JELSZO` értékét.

### 3. Forrás és első kiadás

Ha a `production` ág még nem létezik, egyszer hozd létre az elfogadott commitból:

~~~
git push origin <elfogadott commit>:refs/heads/production
~~~

~~~
Kösd a web szolgáltatást a GitHub-repó production ágához, és kövesd a kiadást a naplóból, amíg el nem készül.
Ha hibára fut, mondd meg az okát, és még ne javíts semmit.
~~~

Eszközök: `connect-service-source`, `list-deployments`, `get-logs`

A kiadás menete: `pnpm build`, majd `pnpm start`. A `start` előbb a `pnpm db:setup` parancsot futtatja (migráció, olvasó felhasználó, mintaadat), és csak utána indítja a szervert. Ha a migráció hibázik, az alkalmazás nem indul el.

A `web` szolgáltatás beállításainál add meg a Healthcheck Path értékét: `/api/health`. Így hibás kiadásnál a korábbi változat fut tovább.

### 4. Cím és ellenőrzés

~~~
Adj nyilvános címet a web szolgáltatásnak, majd hívd meg rajta az /api/health végpontot.
~~~

Eszközök: `generate-domain`

Várt válasz: `{"ok":true,"kornyezet":"production","verzio":"<commit>","folyamatok":6}`. Ezután nyisd meg a címet a böngészőben, és a jelszóval lépj be.

## Környezetek

Egy Railway-projektben két környezet van, külön adatbázissal, titkokkal és címmel.

| | `uat` | `production` |
|---|---|---|
| Mire való | a változás kipróbálása és elfogadása | éles használat |
| Ág | `main` | `production` |
| Mikor frissül | minden merge után | az elfogadott commit kitolásakor |
| Adat | mintaadat, szabadon átírható | éles adat |
| Levélküldés | nincs `SMTP_URL`, a riport csak az adatbázisba kerül | `SMTP_URL` szerint |

### Az UAT felépítése

Előfeltétel: a Railway GitHub-alkalmazása hozzáfér a repóhoz (GitHub: Settings, Applications, Railway, Configure). Nélküle nyilvános repóból az első kiadás még elindul, de a push nem indít újat.

~~~
Hozz létre egy uat környezetet a production másolataként, de még ne adj ki semmit.
Az OLVASO_JELSZO, a JOVAHAGYAS_TITOK és a Postgres jelszava legyen új véletlen érték,
az ANTHROPIC_API_KEY és az APP_JELSZO maradjon üres. SMTP_URL ne legyen.
Az uat web szolgáltatása a main ágat kövesse. A titkok értékét ne írd ki.
~~~

A másolás az éles titkokat is átviszi, ezért az első kiadás előtt kell lecserélni őket. A forrást csak az `uat` környezetben, függő (staged) módosításként kösd be, mert az azonnali bekötés az éles környezetre is érvényes.

Ezután add meg a felületen, az `uat` környezetben az `ANTHROPIC_API_KEY` (külön kulcs, alacsony költési limittel) és az `APP_JELSZO` értékét. Jelszó nélkül az alkalmazás 503-as választ ad.

## Folyamatos kiadás

1. A `main` ágra kerülő commit az UAT-ra megy ki.
2. Nyisd meg az UAT `/api/health` címét. A `kornyezet` értéke `uat`, a `verzio` az elfogadásra váró commit.
3. Próbáld ki a változást az UAT-on.
4. Elfogadás után ugyanazt a commitot told a `production` ágra:

~~~
git push origin <elfogadott commit>:refs/heads/production
~~~

5. Ellenőrizd az éles `/api/health` címet: ugyanazt a `verzio` értéket kell adnia.

A `production` ágra közvetlenül nem commitolunk. Mindkét környezetben kapcsold be a **Wait for CI** lehetőséget a `web` szolgáltatásnál, így csak zöld CI után indul kiadás.

## Visszaállás

~~~
Melyik volt a legutóbbi sikeres kiadás? Állítsd vissza azt.
~~~

## Változók

| Név | Honnan |
|---|---|
| `DATABASE_URL` | hivatkozás: `${{Postgres.DATABASE_URL}}` |
| `OLVASO_JELSZO` | véletlen érték, betűk és számok |
| `ANTHROPIC_API_KEY` | külön kulcs, havi költési limittel |
| `APP_JELSZO` | az alkalmazás közös jelszava, éles környezetben kötelező; legalább 20 véletlen karakter |
| `JOVAHAGYAS_TITOK` | véletlen érték (`openssl rand -hex 32`), nélküle éles környezetben nem küldhető riport |
| `SMTP_URL` | opcionális, nélküle a riport csak az adatbázisba kerül |
| `MODELL` | opcionális |
