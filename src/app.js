// IMPORTAMOS EXPRESS Y FS

import express from "express";
import fs from "fs";

// App de Express
const app = express();

// Middleware para que Express pueda leer JSON en las peticiones
app.use(express.json());

// RUTAS DE PRODUCTOS

// Ruta productos
const productsPath = "./src/data/products.json";

// Función para obtener todos los productos (lee el archivo JSON)
async function getProducts() {
  if (!fs.existsSync(productsPath)) return [];
  const data = await fs.promises.readFile(productsPath, "utf-8");
  try {
    return JSON.parse(data);
  } catch (err) {
    console.error("Error parseando products.json:", err);
    return [];
  }
}

// Función para guardar productos en el archivo
async function saveProducts(products) {
  await fs.promises.writeFile(productsPath, JSON.stringify(products, null, 2));
}

//  GET /api/products - Lista todos los productos
app.get("/api/products", async (req, res) => {
  const products = await getProducts();
  res.json(products);
});

//  GET /api/products/:pid - Traer producto por ID
app.get("/api/products/:pid", async (req, res) => {
  const products = await getProducts();
  const product = products.find((p) => p.id == req.params.pid);
  if (!product) return res.status(404).send("❌ Producto no encontrado");
  res.json(product);
});

//  POST /api/products - Agregar un nuevo producto
app.post("/api/products", async (req, res) => {
  const products = await getProducts();

  // Calculamos un id seguro (tomando el máximo id actual)
  const maxId = products.reduce(
    (max, p) => Math.max(max, Number(p.id) || 0),
    0
  );
  const nextId = maxId + 1;

  // Permitimos solo campos esperados (evita que el cliente sobrescriba id/status)
  const allowed = [
    "title",
    "description",
    "code",
    "price",
    "stock",
    "category",
    "thumbnails",
  ];
  const payload = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) payload[key] = req.body[key];
  }

  const newProduct = {
    id: nextId,
    status: true,
    ...payload,
  };
  products.push(newProduct);
  await saveProducts(products);
  res.status(201).json(newProduct);
});

// PUT /api/products/:pid - Actualizar un producto
app.put("/api/products/:pid", async (req, res) => {
  const products = await getProducts();
  const index = products.findIndex((p) => p.id == req.params.pid);
  if (index === -1) return res.status(404).send("❌ Producto no encontrado");

  // No se modifica el id, solo el resto
  products[index] = { ...products[index], ...req.body, id: products[index].id };
  await saveProducts(products);
  res.json(products[index]);
});

// DELETE /api/products/:pid - Eliminar un producto
app.delete("/api/products/:pid", async (req, res) => {
  const products = await getProducts();
  const filtered = products.filter((p) => p.id != req.params.pid);
  await saveProducts(filtered);
  res.send("Producto eliminado correctamente");
});

// RUTAS DE CARRITOS

// Ruta carritos
const cartsPath = "./src/data/carts.json";

// Función para obtener todos los carritos
async function getCarts() {
  if (!fs.existsSync(cartsPath)) return [];
  const data = await fs.promises.readFile(cartsPath, "utf-8");
  try {
    return JSON.parse(data);
  } catch (err) {
    console.error("Error parseando carts.json:", err);
    return [];
  }
}

// Función para guardar los carritos
async function saveCarts(carts) {
  await fs.promises.writeFile(cartsPath, JSON.stringify(carts, null, 2));
}

// ✅ POST /api/carts - Crear un carrito nuevo
app.post("/api/carts", async (req, res) => {
  const carts = await getCarts();
  const newCart = {
    id: carts.length > 0 ? carts[carts.length - 1].id + 1 : 1,
    products: [], // empieza vacío
  };
  carts.push(newCart);
  await saveCarts(carts);
  res.status(201).json(newCart);
});

// GET /api/carts/:cid - Obtener los productos de un carrito por id
app.get("/api/carts/:cid", async (req, res) => {
  const carts = await getCarts();
  const cart = carts.find((c) => c.id == req.params.cid);
  if (!cart) return res.status(404).send("❌ Carrito no encontrado");
  res.json(cart);
});

// POST /api/carts/:cid/product/:pid - Agregar un producto a un carrito
app.post("/api/carts/:cid/product/:pid", async (req, res) => {
  const carts = await getCarts();
  const cart = carts.find((c) => c.id == req.params.cid);
  if (!cart) return res.status(404).send("❌ Carrito no encontrado");

  // Buscamos si el producto ya está en el carrito
  const productIndex = cart.products.findIndex(
    (p) => p.product == req.params.pid
  );

  if (productIndex !== -1) {
    // Si ya existe, aumentamos la cantidad
    cart.products[productIndex].quantity++;
  } else {
    // Si no existe, lo agregamos
    cart.products.push({ product: req.params.pid, quantity: 1 });
  }

  await saveCarts(carts);
  res.json(cart);
});

// SERVIDOR

const PORT = 8080;
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
