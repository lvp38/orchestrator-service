const express = require("express");
const orchestratorRoutes = require("./routes/orchestrator.routes");
const cors=require("cors")

const app = express();

// Middleware para interpretar peticiones JSON
app.use(express.json());

//CORS
app.use(cors());

// Registrar rutas
app.use("/", orchestratorRoutes);

module.exports = app;