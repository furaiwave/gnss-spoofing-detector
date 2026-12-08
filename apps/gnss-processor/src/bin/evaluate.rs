//! Evaluation harness: runs the detector on the simulated scenarios and prints metrics.
//!
//! cargo run --release --bin evaluate -- [--runs N] [--duration S] [--onset S] [--seed S]
//!                                       [--markdown] [--causes]

use gnss_processor::eval::*;
use gnss_processor::sim::{self, SimConfig};

struct Args {
    runs: usize,
    cfg: SimConfig,
    markdown: bool,
    causes: bool,
}

fn parse_args() -> Args {
    let mut args = Args { runs: 20, cfg: SimConfig::default(), markdown: false, causes: false };
    let mut it = std::env::args().skip(1);
    while let Some(a) = it.next() {
        let mut value = |name: &str| -> u64 {
            it.next()
                .and_then(|v| v.parse().ok())
                .unwrap_or_else(|| {
                    eprintln!("{} needs a numeric value", name);
                    std::process::exit(2)
                })
        };
        match a.as_str() {
            "--runs" => args.runs = value("--runs") as usize,
            "--duration" => args.cfg.duration_s = value("--duration"),
            "--onset" => args.cfg.attack_start_s = value("--onset"),
            "--seed" => args.cfg.seed = value("--seed"),
            "--markdown" => args.markdown = true,
            "--causes" => args.causes = true,
            other => {
                eprintln!("unknown argument: {}\nusage: evaluate [--runs N] [--duration S] [--onset S] [--seed S] [--markdown] [--causes]", other);
                std::process::exit(2);
            }
        }
    }
    args
}

fn pct(x: f64) -> String {
    format!("{:.1}%", x * 100.0)
}

fn main() {
    let args = parse_args();
    let scenarios = sim::scenarios();

    let mut results = Vec::new();
    let mut overall = ScenarioStats::default();
    for s in &scenarios {
        let stats = evaluate_scenario(s, &args.cfg, args.runs);
        overall.merge(&stats);
        results.push((s, stats));
    }

    let hours = |epochs: usize| epochs as f64 / 3600.0;

    if args.markdown {
        println!("| Scenario | Attack | Detected (≤{}s) | Median delay | Alarm epochs after onset | False alarms | Warnings on clean |", DETECTION_WINDOW_S);
        println!("|---|---|---|---|---|---|---|");
        for (s, st) in &results {
            if s.is_attack() {
                println!(
                    "| {} | yes | {}/{} ({}) | {} | {} | – | – |",
                    s.name, st.detected_runs, st.runs, pct(st.detection_rate()),
                    st.median_delay_s().map(|d| format!("{:.0} s", d)).unwrap_or_else(|| "–".into()),
                    pct(st.epoch_recall()),
                );
            } else {
                println!(
                    "| {} | no | – | – | – | {} of epochs ({} runs affected) | {} |",
                    s.name, pct(st.false_alarm_rate()), st.runs_with_false_alarm, pct(st.warning_rate()),
                );
            }
        }
    } else {
        println!(
            "GNSS spoofing detector evaluation: {} runs/scenario, {} s per run, attack onset at {} s, seeds {}..{}\n",
            args.runs, args.cfg.duration_s, args.cfg.attack_start_s, args.cfg.seed, args.cfg.seed + args.runs as u64 - 1
        );
        println!(
            "{:<22} {:>6} {:>14} {:>12} {:>14} {:>12} {:>10}",
            "scenario", "attack", "detected", "med.delay", "alarm/attack", "false alarm", "warn/clean"
        );
        for (s, st) in &results {
            if s.is_attack() {
                println!(
                    "{:<22} {:>6} {:>14} {:>12} {:>14} {:>12} {:>10}",
                    s.name, "yes",
                    format!("{}/{} {}", st.detected_runs, st.runs, pct(st.detection_rate())),
                    st.median_delay_s().map(|d| format!("{:.0} s", d)).unwrap_or_else(|| "-".into()),
                    pct(st.epoch_recall()), "-", "-",
                );
            } else {
                println!(
                    "{:<22} {:>6} {:>14} {:>12} {:>14} {:>12} {:>10}",
                    s.name, "no", "-", "-", "-", pct(st.false_alarm_rate()), pct(st.warning_rate()),
                );
            }
        }
    }

    // Pooled per-epoch confusion matrix over the whole suite.
    let (tp, fp, fn_, tn) = (overall.true_positives, overall.false_positives, overall.false_negatives, overall.true_negatives);
    let clean_hours = hours(overall.clean_epochs);
    println!("\nPooled over all scenarios (per epoch, alarm = risk Danger/Critical):");
    println!("  TP={} FP={} FN={} TN={}", tp, fp, fn_, tn);
    println!(
        "  precision={}  recall={}  F1={}  false-positive rate={}",
        pct(precision(tp, fp)), pct(recall(tp, fn_)), pct(f1(tp, fp, fn_)),
        pct(if fp + tn == 0 { 0.0 } else { fp as f64 / (fp + tn) as f64 })
    );
    println!(
        "  false alarms per hour of clean operation: {:.1}",
        if clean_hours > 0.0 { fp as f64 / clean_hours } else { 0.0 }
    );
    println!("  note: recall counts every attacked epoch, so event-type attacks that only show at onset score low here;");
    println!("        see 'detected' and 'med.delay' for event-level detection.");

    if args.causes {
        let mut causes: Vec<_> = overall.false_alarm_causes.iter().collect();
        causes.sort_by(|a, b| b.1.cmp(a.1));
        println!("\nMost frequent causes of false alarms (High/Critical anomalies on clean epochs):");
        if causes.is_empty() {
            println!("  none");
        }
        for (c, n) in causes.into_iter().take(10) {
            println!("  {:>6}  {}", n, c);
        }

        let mut warns: Vec<_> = overall.warning_causes.iter().collect();
        warns.sort_by(|a, b| b.1.cmp(a.1));
        println!("
Most frequent causes of warnings (Medium anomalies on clean epochs without an alarm):");
        if warns.is_empty() {
            println!("  none");
        }
        for (c, n) in warns.into_iter().take(10) {
            println!("  {:>6}  {}", n, c);
        }
    }
}
