use gnss_processor::*;
use std::io::{self, BufRead, BufReader, Write};
use tracing::{info, error, warn, debug};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    // Initialize tracing
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .init();

    info!("Starting GNSS Spoofing Detection Processor v1.0.0");

    let stdin = io::stdin();
    let mut stdout = io::stdout();
    let reader = BufReader::new(stdin.lock());

    let mut processor = SpoofingProcessor::new();

    // Signal readiness
    info!("Processor ready");
    println!("READY");
    stdout.flush()?;

    for line in reader.lines() {
        let line = line?;
        if line.trim().is_empty() {
            continue;
        }

        debug!("Received: {}", line);

        match process_message(&mut processor, &line) {
            Ok(response) => {
                if let Some(resp) = response {
                    println!("{}", resp);
                    stdout.flush()?;
                }
            }
            Err(e) => {
                error!("Error processing message: {}", e);
                let error_response = serde_json::json!({
                    "type": "error",
                    "error": e.to_string()
                });
                println!("{}", serde_json::to_string(&error_response)?);
                stdout.flush()?;
            }
        }
    }

    info!("Processor shutting down");
    Ok(())
}

fn process_message(processor: &mut SpoofingProcessor, line: &str) -> anyhow::Result<Option<String>> {
    let request: ProcessorRequest = serde_json::from_str(line)?;
    
    match request.r#type.as_str() {
        "process" => {
            let result = processor.process(&request.measurement)?;
            let response = ProcessorResponse {
                id: request.id,
                result,
            };
            Ok(Some(serde_json::to_string(&response)?))
        }
        "ping" => {
            let response = ProcessorResponse {
                id: request.id,
                result: SpoofingDetectionResult {
                    vehicle_id: "".to_string(),
                    timestamp: 0,
                    is_spoofed: false,
                    confidence: 0.0,
                    anomalies: vec![],
                    risk_level: RiskLevel::Safe,
                    details: DetectionDetails::default(),
                },
            };
            Ok(Some(serde_json::to_string(&response)?))
        }
        _ => {
            warn!("Unknown message type: {}", request.r#type);
            Ok(None)
        }
    }
}