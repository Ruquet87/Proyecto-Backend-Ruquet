import { Router } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const productsPath = path.join(__dirname, "..", "data", "products.json");

async function readProducts() {
  if (!fs.existsSync(productsPath)) return [];
  const data = await fs.promises.readFile(productsPath, "utf-8");
  try {
    return JSON.parse(data);
  } catch (err) {
    console.error("Error parseando products.json en views.router:", err);
    return [];
  }
}

// Home (lista renderizada por servidor)
router.get("/", async (req, res) => {
  const products = await readProducts();
  res.render("home", { title: "Home", products });
});

// Real time products
router.get("/realtimeproducts", async (req, res) => {
  const products = await readProducts();
  res.render("realTimeProducts", { title: "Real Time Products", products });
});

export default router;
