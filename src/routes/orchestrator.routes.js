const express = require("express");
const controller = require("../controllers/orchestrator.controller");

const router = express.Router();

// Comprobar el estado del orquestador
router.get("/health", controller.health);

// Ejecutar el flujo completo: adquisición + predicción
router.post("/executions", controller.createExecution);

module.exports = router;
