## 概要

Node.js アプリケーションのログ、トレース、メトリクスを OTLP Endpoints 経由で CloudWatch に送信するサンプルです。  
OpenTelemetry Collector としては OpenTelemetry Collector Contrib を使用します。

## セットアップ

### Transaction Search の有効化

Transaction Search を有効化します。  
[Enable transaction search](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/Enable-TransactionSearch.html)

### CloudWatch ロググループとログストリームの作成

ログを格納するための CloudWatch ロググループとログストリームを事前に作成します。

```
aws logs create-log-group --log-group-name otel-test
aws logs create-log-stream --log-group-name otel-test --log-stream-name default
```

作成後、`otel-collector/otel-collector-config.yaml` の `exporters.otlphttp/logs.headers.x-aws-log-group` と `exporters.otlphttp/logs.headers.x-aws-log-stream` を作成したロググループ名とログストリーム名に変更します。  
また、`otel-test` 以外のロググループ名を指定した場合、`AWS_LOG_GROUP` 環境変数をアプリケーション用コンテナの環境変数に設定します。

### OpenTelemetry Collector の起動

まずは OpenTelemetry Collector に設定する AWS 認証情報を取得します。  
よりセキュアに SSM ハイブリッドアクティベーション等で渡したい所ですが、一旦環境変数で渡します。
権限としては [CloudWatchAgentServerPolicy](https://docs.aws.amazon.com/ja_jp/aws-managed-policy/latest/reference/CloudWatchAgentServerPolicy.html) を付与します。  
取得した認証情報を `otel-collector/compose.yaml` の `environment` に設定します。
その後、OpenTelemetry Collector とアプリケーションを起動します。

```
cd otel-collector
docker compose up -d
```

### 動作確認

localhost:3000 にアクセスして、各種シグナルが CloudWatch に送信されていることを確認します。

```
curl -v http://localhost:3000
```
