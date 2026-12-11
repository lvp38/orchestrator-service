const orchestratorService = require("../services/orchestrator.service");

// Comprobar que el orquestador está levantado
function health(req, res) {
  res.status(200).json({
    status: "ok",
    service: "orchestrator-service"
  });
}

// Ejecutar el flujo completo
async function createExecution(req, res) {
  try {
    // Pedir al servicio que coordine adquisición y predicción
    const result = await orchestratorService.runExecution();

    // Respuesta según el contrato
    res.status(200).json({
      dataId: result.dataId,
      predictionId: result.predictionId,
      prediction: result.prediction,
      timestamp: result.timestamp
    });

  } catch (error) {

    console.error(error);

    // Un servicio no respondió a tiempo
    if (error.code === "UPSTREAM_TIMEOUT") {
      return res.status(504).json({ message: error.message });
    }

    // Error recibido desde acquisition o prediction
    if (error.code === "UPSTREAM_ERROR") {
      return res.status(502).json({ message: error.message });
    }

    // Error inesperado en el propio orquestador
    res.status(500).json({ message: "Internal server error" });
  }
}

module.exports = {
  health,
  createExecution
};
