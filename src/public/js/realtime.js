// Cliente para actualizaciones en tiempo real de productos
(function () {
  if (typeof io === "undefined") return; // si no hay socket.io cargado, salimos
  const socket = io();
  const container = document.getElementById("products-container");

  function render(products) {
    if (!container) return;
    if (!products || products.length === 0) {
      container.innerHTML = '<p id="no-products">No hay productos aún.</p>';
      return;
    }

    const ul = document.createElement("ul");
    ul.id = "products-list";
    for (const p of products) {
      const li = document.createElement("li");
      li.setAttribute("data-id", p.id);
      li.innerHTML = `<strong>${p.title}</strong> — ${p.description} — $${p.price} — Stock: ${p.stock}`;
      ul.appendChild(li);
    }
    container.innerHTML = "";
    container.appendChild(ul);
  }

  socket.on("products", (products) => {
    render(products);
  });
})();
