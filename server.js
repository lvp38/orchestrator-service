// Cargar las variables de entorno del archivo .env
require("dotenv").config();

const app = require("./src/app");

// Puerto del orquestador (8080 según el contrato)
const PORT = process.env.PORT || 8080;

// Arrancar el servidor HTTP
app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});
