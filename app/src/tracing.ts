import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import {
  LoggerProvider,
  SimpleLogRecordProcessor,
} from "@opentelemetry/sdk-logs";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { resourceFromAttributes } from "@opentelemetry/resources";

// OTelコレクターのエンドポイント
const OTEL_COLLECTOR_URL =
  process.env.OTEL_COLLECTOR_URL || "http://localhost:4318";

// リソース情報の設定
const resource = resourceFromAttributes({
  "service.name": process.env.SERVICE_NAME || "express-app",
  "service.version": process.env.SERVICE_VERSION || "1.0.0",
  "deployment.environment": process.env.ENVIRONMENT || "development",
  "aws.log.group.names": process.env.AWS_LOG_GROUP || "otel-test",
});

// トレースエクスポーターの設定
const traceExporter = new OTLPTraceExporter({
  url: `${OTEL_COLLECTOR_URL}/v1/traces`,
  headers: {},
});

// ログエクスポーターの設定
const logExporter = new OTLPLogExporter({
  url: `${OTEL_COLLECTOR_URL}/v1/logs`,
  headers: {},
});

// メトリクスエクスポーターの設定
const metricExporter = new OTLPMetricExporter({
  url: `${OTEL_COLLECTOR_URL}/v1/metrics`,
  headers: {},
});

const metricReader = new PeriodicExportingMetricReader({
  exporter: metricExporter,
  exportIntervalMillis: 60000, // 60秒ごとにエクスポート
});

// ログプロバイダーの設定
const loggerProvider = new LoggerProvider({
  resource,
  processors: [new SimpleLogRecordProcessor(logExporter)],
});

// OpenTelemetry SDKの初期化
const sdk = new NodeSDK({
  resource,
  traceExporter,
  metricReader,
  instrumentations: [
    getNodeAutoInstrumentations({
      "@opentelemetry/instrumentation-fs": {
        enabled: false, // ファイルシステムの計装はノイズが多いため無効化
      },
    }),
  ],
});

// SDKの起動
sdk.start();

// Graceful shutdown
process.on("SIGTERM", () => {
  sdk
    .shutdown()
    .then(() => console.log("OpenTelemetry SDK shut down successfully"))
    .catch((error) => console.error("Error shutting down SDK", error))
    .finally(() => process.exit(0));
});

export { loggerProvider };
