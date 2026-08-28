import { products as catalog } from '../../frontend/src/data/products.ts';
import { db } from '../src/db/index.js';
import { products } from '../src/db/schema/index.js';

const rows = catalog.map(({ id: _id, ...product }) => product);

await db.insert(products).values(rows).onConflictDoNothing({ target: products.slug });
console.log(`Seeded ${rows.length} catalog products.`);
process.exit(0);