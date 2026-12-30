import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { catalogReference, partSide } from "./reference.ts";
import { appendProductSearch } from "./search.ts";

test("la referencia del catálogo dice el lado y la familia", () => {
  const fit = catalogReference({
    code: "135-1104LLD",
    name: "Faro Chevrolet Sail 135-1104LLD",
    category: "Faros",
    brand: "Chevrolet",
    model: "Sail",
  });
  assert.equal(fit.dotted, "FARO.CHEVRO.SAIL.11.IZQ");
  assert.equal(fit.plain, "Faro izquierdo · Chevrolet Sail · familia 11");
  assert.equal(
    catalogReference({
      code: "135-1104RLD",
      name: "Faro Chevrolet Sail 135-1104RLD",
      category: "Faros",
      brand: "Chevrolet",
      model: "Sail",
    }).dotted,
    "FARO.CHEVRO.SAIL.11.DER",
  );
  assert.equal(partSide("444-1116LDEL"), "IZQ");
  assert.equal(partSide("444-1116LDER"), "DER");
  assert.equal(partSide("235-1903 UE"), "");
});

test("la búsqueda entiende marca, pieza, año y lado", async () => {
  const db = new PGlite();
  await db.exec(`
    create table products (
      code text, alt_code text, name text, brand text, model text,
      years text, category text, description text, active boolean
    );
    insert into products values
      ('135-1104LLD','C1351104LLD','Faro Chevrolet Sail 135-1104LLD','Chevrolet','Sail',null,'Faros','',true),
      ('135-1104RLD','C1351104RLD','Faro Chevrolet Sail 135-1104RLD','Chevrolet','Sail',null,'Faros','',true),
      ('223-1140-LDEM2','','Faro Kia Sportage Revolution ''11','Kia','Sportage Revolution','''11','Faros','',true),
      ('323-1946 UQ','','Stop Kia Cerato Pro Ex ''15','Kia','Cerato Pro Ex','''15','Stops','',true),
      ('222-1112LDE','','Faro Renault Logan','Renault','Logan',null,'Faros','',true),
      ('CCPTL21KIT','','Kit Toyota Sahara 2008 a 2020','Toyota','Sahara','2008-2020','Kits de transformación','',true);
  `);

  async function codes(query: string) {
    const where = ["active = true"];
    const params: unknown[] = [];
    appendProductSearch(where, params, query);
    const result = await db.query<{ code: string }>(
      `select code from products where ${where.join(" and ")} order by code`,
      params,
    );
    return result.rows.map((row) => row.code);
  }

  assert.deepEqual(await codes("faro chevrolet sail"), ["135-1104LLD", "135-1104RLD"]);
  assert.deepEqual(await codes("faro izquierdo sail"), ["135-1104LLD"]);
  assert.deepEqual(await codes("kia 2015"), ["323-1946 UQ"]);
  assert.deepEqual(await codes("kia 2011"), ["223-1140-LDEM2"]);
  assert.deepEqual(await codes("toyota 2015"), ["CCPTL21KIT"]);
  assert.deepEqual(await codes("faro renault"), ["222-1112LDE"]);
  await db.close();
});

