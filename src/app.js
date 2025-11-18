import express from "express";
import fs from "fs";
import { createServer } from "http";
import { Server as IOServer } from "socket.io";
import { engine } from "express-handlebars";
import path from "path";
import { fileURLToPath } from "url";

// App de Express
const app = express();

// Middleware para que Express pueda leer JSON en las peticiones
app.use(express.json());

// ==== Handlebars y archivos estáticos ====
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.engine("handlebars", engine({ defaultLayout: "main" }));
app.set("view engine", "handlebars");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// Socket.IO container (se asignará luego)
let io;

// Rutas de productos (persistencia en JSON)
const productsPath = path.join(__dirname, "data", "products.json");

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

async function saveProducts(products) {
  await fs.promises.writeFile(productsPath, JSON.stringify(products, null, 2));
}

// API Productos
app.get("/api/products", async (req, res) => {
  const products = await getProducts();
  res.json(products);
});

app.get("/api/products/:pid", async (req, res) => {
  const products = await getProducts();
  const product = products.find((p) => p.id == req.params.pid);
  if (!product) return res.status(404).send("❌ Producto no encontrado");
  res.json(product);
});

app.post("/api/products", async (req, res) => {
  const products = await getProducts();
  const maxId = products.reduce(
    (max, p) => Math.max(max, Number(p.id) || 0),
    0
  );
  const nextId = maxId + 1;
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
  for (const key of allowed)
    if (req.body[key] !== undefined) payload[key] = req.body[key];

  const newProduct = { id: nextId, status: true, ...payload };
  products.push(newProduct);
  await saveProducts(products);

  // Emitir actualización
  try {
    if (io) io.emit("products", products);
  } catch (err) {
    console.error("Error emitiendo evento 'products':", err);
  }

  res.status(201).json(newProduct);
});

app.put("/api/products/:pid", async (req, res) => {
  const products = await getProducts();
  const index = products.findIndex((p) => p.id == req.params.pid);
  if (index === -1) return res.status(404).send("❌ Producto no encontrado");
  products[index] = { ...products[index], ...req.body, id: products[index].id };
  await saveProducts(products);
  res.json(products[index]);
});

app.delete("/api/products/:pid", async (req, res) => {
  const products = await getProducts();
  const filtered = products.filter((p) => p.id != req.params.pid);
  await saveProducts(filtered);

  try {
    if (io) io.emit("products", filtered);
  } catch (err) {
    console.error("Error emitiendo evento 'products' tras delete:", err);
  }

  res.send("✅ Producto eliminado correctamente");
});

// Rutas de carritos
const cartsPath = path.join(__dirname, "data", "carts.json");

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

async function saveCarts(carts) {
  await fs.promises.writeFile(cartsPath, JSON.stringify(carts, null, 2));
}

app.post("/api/carts", async (req, res) => {
  const carts = await getCarts();
  const newCart = {
    id: carts.length > 0 ? carts[carts.length - 1].id + 1 : 1,
    products: [],
  };
  carts.push(newCart);
  await saveCarts(carts);
  res.status(201).json(newCart);
});

app.get("/api/carts/:cid", async (req, res) => {
  const carts = await getCarts();
  const cart = carts.find((c) => c.id == req.params.cid);
  if (!cart) return res.status(404).send("❌ Carrito no encontrado");
  res.json(cart);
});

app.post("/api/carts/:cid/product/:pid", async (req, res) => {
  const carts = await getCarts();
  const cart = carts.find((c) => c.id == req.params.cid);
  if (!cart) return res.status(404).send("❌ Carrito no encontrado");
  const productIndex = cart.products.findIndex(
    (p) => p.product == req.params.pid
  );
  if (productIndex !== -1) cart.products[productIndex].quantity++;
  else cart.products.push({ product: req.params.pid, quantity: 1 });
  await saveCarts(carts);
  res.json(cart);
});

// Vistas (router)
import viewsRouter from "./routes/views.router.js";
app.use("/", viewsRouter);

// Crear servidor HTTP y Socket.IO
const PORT = 8080;
const httpServer = createServer(app);
io = new IOServer(httpServer);

io.on("connection", async (socket) => {
  console.log("Nuevo cliente conectado", socket.id);
  try {
    const products = await getProducts();
    socket.emit("products", products);
  } catch (err) {
    console.error("Error enviando products al cliente:", err);
  }
});

httpServer.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
