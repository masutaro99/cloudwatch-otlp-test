import winston from "winston";
import Transport from "winston-transport";
import { loggerProvider } from "./tracing";
import { SeverityNumber } from "@opentelemetry/api-logs";

const otelLogger = loggerProvider.getLogger("default");

// カスタムトランスポート設定（OTel Logs送信用）
class OpenTelemetryTransport extends Transport {
  log(info: any, callback: () => void) {
    setImmediate(() => {
      if (this.emit) {
        this.emit("logged", info);
      }
    });

    const severityMap: { [key: string]: SeverityNumber } = {
      error: SeverityNumber.ERROR,
      warn: SeverityNumber.WARN,
      info: SeverityNumber.INFO,
      debug: SeverityNumber.DEBUG,
    };

    otelLogger.emit({
      severityNumber: severityMap[info.level] || SeverityNumber.INFO,
      severityText: info.level.toUpperCase(),
      body: info.message,
      attributes: {
        ...info.metadata,
        "log.level": info.level,
      },
    });

    callback();
  }
}

// Winstonロガーの作成
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: process.env.SERVICE_NAME || "express-app" },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    new OpenTelemetryTransport(),
  ],
});

export default logger;
