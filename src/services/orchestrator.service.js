// Servicio que coordina el flujo entre acquisition-service y prediction-service.
// No conoce Express (no usa req ni res): solo hace las llamadas y devuelve el resultado.

const { randomUUID } = require("crypto");

// Tiempo máximo de espera de cada servicio (ms)
const TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS) || 30000;

// Hace un POST con cuerpo JSON a otro microservicio y devuelve su respuesta JSON
async function postJson(url, body, serviceName) {

  let response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
  } catch (err) {
    // El servicio no responde a tiempo -> 504
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      const error = new Error(`${serviceName} did not respond in time`);
      error.code = "UPSTREAM_TIMEOUT";
      throw error;
    }
    // No se puede conectar con el servicio -> 502
    const error = new Error(`Error connecting to ${serviceName}: ${err.message}`);
    error.code = "UPSTREAM_ERROR";
    throw error;
  }

  const data = await response.json().catch(() => ({}));

  // El servicio responde con un código de error -> 502
  if (!response.ok) {
    const error = new Error(
      `${serviceName} responded ${response.status}: ${data.message || data.error || "error"}`
    );
    error.code = "UPSTREAM_ERROR";
    throw error;
  }

  return data;
}

// Ejecuta el flujo completo: adquisición -> predicción
async function runExecution() {

  // Identificador para seguir esta ejecución en los logs de los tres servicios
  const correlationId = randomUUID();

  // 1. Pedir una muestra nueva a acquisition-service -> { dataId, features, featureCount }
  const sample = await postJson(
    process.env.ACQUISITION_URL,
    {},
    "acquisition-service"
  );
  console.log(`[${correlationId}] Muestra ${sample.dataId}:`, sample.features);

  // 2. Pedir la predicción a prediction-service con esas features
  const result = await postJson(
    process.env.PREDICTION_URL,
    {
      features: sample.features,
      meta: {
        featureCount: sample.featureCount,
        dataId: sample.dataId,
        source: "orchestrator",
        correlationId
      }
    },
    "prediction-service"
  );
  console.log(`[${correlationId}] Predicción ${result.predictionId}:`, result.prediction);

  // 3. Devolver lo que necesita el frontend
  return {
    dataId: sample.dataId,
    predictionId: result.predictionId,
    prediction: result.prediction,
    timestamp: result.timestamp
  };
}

module.exports = {
  runExecution
};
