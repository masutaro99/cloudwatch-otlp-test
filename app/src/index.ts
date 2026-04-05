// 最初にトレーシングを初期化
import "./tracing";

import express, { Request, Response, NextFunction } from "express";
import morgan from "morgan";
import logger from "./logger";
import { trace, SpanStatusCode } from "@opentelemetry/api";

const app = express();
const PORT = process.env.PORT || 3000;

// Morganのストリーム設定(WinstonのロガーにHTTPアクセスログを連携）
const morganStream = {
  write: (message: string) => {
    logger.info(message.trim());
  },
};

app.use(
  morgan("combined", {
    stream: morganStream,
  })
);

app.use(express.json());

app.use((req: Request, res: Response, next: NextFunction) => {
  const span = trace.getActiveSpan();

  logger.info("Incoming request", {
    method: req.method,
    path: req.path,
    query: req.query,
    traceId: span?.spanContext().traceId,
    spanId: span?.spanContext().spanId,
  });

  next();
});

app.get("/", (req: Request, res: Response) => {
  const tracer = trace.getTracer("express-app");
  const span = tracer.startSpan("handle-root-request");

  try {
    logger.info("Processing root endpoint");

    span.setAttributes({
      "http.method": req.method,
      "http.url": req.url,
    });

    res.json({ message: "Hello World!" });

    span.setStatus({ code: SpanStatusCode.OK });
  } catch (error) {
    span.setStatus({
      code: SpanStatusCode.ERROR,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    span.recordException(error as Error);

    logger.error("Error processing request", { error });
    throw error;
  } finally {
    span.end();
  }
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  const span = trace.getActiveSpan();

  if (span) {
    span.recordException(err);
    span.setStatus({
      code: SpanStatusCode.ERROR,
      message: err.message,
    });
  }

  logger.error("Unhandled error", {
    error: err.message,
    stack: err.stack,
    traceId: span?.spanContext().traceId,
  });

  res.status(500).json({ error: "Internal Server Error" });
});

app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
});
