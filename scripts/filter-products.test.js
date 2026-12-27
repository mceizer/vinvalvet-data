import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

function checkIndex(file) {
	const raw = fs.readFileSync(file, "utf8");
	assert.doesNotMatch(raw, /product-cdn\.systembolaget\.se|\/productimages\//i);
	const { wines, wineCount } = JSON.parse(raw);
	assert.ok(wines.length > 0);
	assert.equal(wines.length, wineCount);
	for (const wine of wines) {
		assert.equal(wine.imageUrl, null);
		assert.equal(wine.labelImageUrl, null);
	}
	return wines;
}

for (const file of ["data/wine-index.sample.json", "output/wine-index.json"]) {
	test(file, () => {
		checkIndex(file);
	});
}

test("filter keeps product links and discards images", (t) => {
	const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "wine-index-"));
	t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
	fs.mkdirSync(path.join(cwd, "data"));
	const product = {
		productId: "123",
		productNumberShort: "456",
		productNameBold: "Testvin",
		categoryLevel1: "Vin",
		categoryLevel2: "Rött vin",
		images: [{ imageUrl: "https://example.org/bottle.jpg" }],
		labelImageUrl: "https://example.org/label.jpg",
	};
	fs.writeFileSync(path.join(cwd, "data/products.json"), JSON.stringify([product]));
	execFileSync(process.execPath, [path.resolve("scripts/filter-products.js")], { cwd });
	const [wine] = checkIndex(path.join(cwd, "output/wine-index.json"));
	assert.equal(wine.sourceUrl, "https://www.systembolaget.se/produkt/vin/456");
});
