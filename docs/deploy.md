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

~~~
Kösd a web szolgáltatást a GitHub-repó main ágához, és kövesd a kiadást a naplóból, amíg el nem készül.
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

Várt válasz: `{"ok":true,"verzio":"<commit>","folyamatok":6}`. Ezután nyisd meg a címet a böngészőben, és a jelszóval lépj be.

## Folyamatos kiadás

A `main` ágra kerülő minden commit új kiadást indít. A `web` szolgáltatás beállításainál kapcsold be a **Wait for CI** lehetőséget, így csak zöld CI után indul.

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
