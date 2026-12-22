//! RustonOS system daemon (`rustonos-sysd`).
//!
//! Tiny dependency-free native service that exposes host metrics from /proc
//! and a strictly allowlisted power API on 127.0.0.1:8082 for the web shell.
//! GET  /api/health
//! GET  /api/system
//! POST /api/power   {"action":"reboot"|"poweroff"|"lock"}
//!
//! Security: loopback only, Host/Origin checks, CORS for the local shell,
//! POST body never contains a command — only one of three fixed actions.

use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::process::Command;
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

const HOST: &str = "127.0.0.1";
const DEFAULT_PORT: u16 = 8082;
const ALLOWED_ORIGINS: [&str; 6] = [
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
];

static PREV_CPU: Mutex<Option<(u64, u64)>> = Mutex::new(None);

struct Request {
    method: String,
    path: String,
    host: String,
    origin: Option<String>,
    body: String,
}

fn read_trim(path: &str) -> String {
    fs::read_to_string(path)
        .map(|s| s.trim().to_string())
        .unwrap_or_default()
}

fn json_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out
}

fn parse_meminfo() -> (u64, u64) {
    let text = fs::read_to_string("/proc/meminfo").unwrap_or_default();
    let mut total = 0u64;
    let mut available = 0u64;
    let mut free = 0u64;
    let mut buffers = 0u64;
    let mut cached = 0u64;
    let mut has_available = false;
    for line in text.lines() {
        let mut parts = line.split_whitespace();
        let Some(key) = parts.next() else { continue };
        let val: u64 = parts.next().and_then(|v| v.parse().ok()).unwrap_or(0);
        match key {
            "MemTotal:" => total = val,
            "MemAvailable:" => {
                available = val;
                has_available = true;
            }
            "MemFree:" => free = val,
            "Buffers:" => buffers = val,
            "Cached:" => cached = val,
            _ => {}
        }
    }
    if !has_available {
        available = free + buffers + cached;
    }
    (total, available)
}

fn cpu_percent() -> Option<f64> {
    let text = fs::read_to_string("/proc/stat").ok()?;
    let line = text.lines().find(|l| l.starts_with("cpu "))?;
    let values: Vec<u64> = line
        .split_whitespace()
        .skip(1)
        .take(8)
        .filter_map(|v| v.parse().ok())
        .collect();
    if values.len() < 4 {
        return None;
    }
    let idle = values[3] + values.get(4).copied().unwrap_or(0);
    let total: u64 = values.iter().sum();
    let mut prev = PREV_CPU.lock().ok()?;
    let pct = match *prev {
        Some((pt, pi)) if total > pt && idle >= pi => {
            let dt = (total - pt) as f64;
            let di = (idle - pi) as f64;
            Some(((dt - di) / dt * 100.0).clamp(0.0, 100.0))
        }
        _ => None,
    };
    *prev = Some((total, idle));
    pct
}

fn processes() -> u64 {
    let mut n = 0u64;
    if let Ok(rd) = fs::read_dir("/proc") {
        for entry in rd.flatten() {
            if entry.file_name().to_string_lossy().chars().all(|c| c.is_ascii_digit()) {
                n += 1;
            }
        }
    }
    n
}

fn system_json() -> String {
    let hostname = {
        let h = read_trim("/etc/hostname");
        if h.is_empty() { "rustonos".to_string() } else { h }
    };
    let kernel = read_trim("/proc/sys/kernel/osrelease");
    let uptime: f64 = read_trim("/proc/uptime")
        .split_whitespace()
        .next()
        .and_then(|v| v.parse().ok())
        .unwrap_or(0.0);
    let (mem_total_kb, mem_available_kb) = parse_meminfo();
    let load: Vec<f64> = read_trim("/proc/loadavg")
        .split_whitespace()
        .take(3)
        .filter_map(|v| v.parse().ok())
        .collect();
    let cpus = thread::available_parallelism().map(|n| n.get()).unwrap_or(1);
    let procs = processes();
    let cpu = cpu_percent();
    format!(
        "{{\"hostname\":\"{}\",\"kernel\":\"{}\",\"uptime\":{:.0},\"mem_total_kb\":{},\"mem_available_kb\":{},\"load\":[{}],\"cpus\":{},\"processes\":{},\"cpu_percent\":{}}}",
        json_escape(&hostname),
        json_escape(&kernel),
        uptime,
        mem_total_kb,
        mem_available_kb,
        load.iter().map(|v| format!("{:.2}", v)).collect::<Vec<_>>().join(","),
        cpus,
        procs,
        cpu.map(|c| format!("{:.1}", c)).unwrap_or_else(|| "null".to_string()),
    )
}

/// Extract "action" value from a tiny JSON object without a JSON crate.
fn parse_action(body: &str) -> Option<String> {
    let key = body.find("\"action\"")?;
    let rest = &body[key + 8..];
    let colon = rest.find(':')?;
    let rest = rest[colon + 1..].trim_start();
    let mut chars = rest.chars();
    if chars.next()? != '"' {
        return None;
    }
    let mut out = String::new();
    let mut escaped = false;
    for c in chars {
        if escaped {
            out.push(c);
            escaped = false;
            continue;
        }
        match c {
            '\\' => escaped = true,
            '"' => return Some(out),
            c => out.push(c),
        }
    }
    None
}

fn parse_request(raw: &[u8]) -> Option<Request> {
    let text = String::from_utf8_lossy(raw);
    let (head, body) = text.split_once("\r\n\r\n")?;
    let mut lines = head.lines();
    let req_line = lines.next()?;
    let mut parts = req_line.split_whitespace();
    let method = parts.next()?.to_string();
    let path = parts.next()?.split('?').next()?.to_string();
    let mut host = String::new();
    let mut origin = None;
    for line in lines {
        let Some((name, value)) = line.split_once(':') else { continue };
        let name = name.trim().to_ascii_lowercase();
        let value = value.trim();
        if name == "host" {
            host = value.to_string();
        } else if name == "origin" {
            origin = Some(value.to_string());
        }
    }
    Some(Request {
        method,
        path,
        host,
        origin,
        body: body.to_string(),
    })
}

fn write_response(
    stream: &mut TcpStream,
    status: &str,
    content_type: &str,
    origin: Option<&str>,
    body: &str,
) {
    let mut head = format!(
        "HTTP/1.1 {}\r\nContent-Type: {}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n",
        status,
        content_type,
        body.len()
    );
    if let Some(o) = origin {
        head.push_str(&format!("Access-Control-Allow-Origin: {}\r\nVary: Origin\r\n", o));
    }
    head.push_str("\r\n");
    let _ = stream.write_all(head.as_bytes());
    let _ = stream.write_all(body.as_bytes());
    let _ = stream.flush();
}

fn allowed_origin(origin: &Option<String>) -> Option<Option<&str>> {
    match origin {
        None => Some(None),
        Some(o) if ALLOWED_ORIGINS.contains(&o.as_str()) => Some(Some(o.as_str())),
        _ => None,
    }
}

fn host_ok(host: &str) -> bool {
    let name = host.split(':').next().unwrap_or("");
    name == "127.0.0.1" || name == "localhost"
}

fn run_power(action: &str) -> Result<&'static str, String> {
    match action {
        "lock" => Ok("locked"),
        "reboot" => {
            let status = Command::new("systemctl")
                .arg("reboot")
                .status()
                .map_err(|e| e.to_string())?;
            if status.success() { Ok("rebooting") } else { Err("systemctl reboot failed".into()) }
        }
        "poweroff" => {
            let status = Command::new("systemctl")
                .arg("poweroff")
                .status()
                .map_err(|e| e.to_string())?;
            if status.success() { Ok("powering-off") } else { Err("systemctl poweroff failed".into()) }
        }
        _ => Err("unsupported action".into()),
    }
}

fn handle(mut stream: TcpStream) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(2)));
    let mut raw = Vec::new();
    let mut buf = [0u8; 4096];
    loop {
        match stream.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => {
                raw.extend_from_slice(&buf[..n]);
                if raw.len() > 65536 {
                    break;
                }
                if let Some(pos) = raw.windows(4).position(|w| w == b"\r\n\r\n") {
                    let head = String::from_utf8_lossy(&raw[..pos]);
                    let cl = head
                        .lines()
                        .find_map(|l| {
                            let (k, v) = l.split_once(':')?;
                            if k.trim().eq_ignore_ascii_case("content-length") {
                                v.trim().parse::<usize>().ok()
                            } else {
                                None
                            }
                        })
                        .unwrap_or(0);
                    if raw.len() >= pos + 4 + cl {
                        break;
                    }
                }
            }
            Err(_) => break,
        }
    }
    let Some(req) = parse_request(&raw) else {
        return;
    };
    let origin_header = allowed_origin(&req.origin);
    if !host_ok(&req.host) || origin_header.is_none() {
        write_response(&mut stream, "403 Forbidden", "application/json", None, "{\"error\":\"forbidden\"}");
        return;
    }
    let cors = origin_header.flatten();
    println!("[rustonos-sysd] {} {}", req.method, req.path);

    if req.method == "OPTIONS" {
        let mut head = String::from(
            "HTTP/1.1 204 No Content\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nAccess-Control-Max-Age: 600\r\nContent-Length: 0\r\nConnection: close\r\n",
        );
        if let Some(o) = cors {
            head.push_str(&format!("Access-Control-Allow-Origin: {}\r\nVary: Origin\r\n", o));
        }
        head.push_str("\r\n");
        let _ = stream.write_all(head.as_bytes());
        return;
    }

    match (req.method.as_str(), req.path.as_str()) {
        ("GET", "/api/health") => {
            write_response(&mut stream, "200 OK", "application/json; charset=utf-8", cors, "{\"ok\":true,\"service\":\"rustonos-sysd\"}");
        }
        ("GET", "/api/system") => {
            let body = system_json();
            write_response(&mut stream, "200 OK", "application/json; charset=utf-8", cors, &body);
        }
        ("POST", "/api/power") => {
            let action = parse_action(&req.body).unwrap_or_default();
            match run_power(&action) {
                Ok(state) => {
                    let body = format!("{{\"ok\":true,\"action\":\"{}\",\"state\":\"{}\"}}", json_escape(&action), state);
                    write_response(&mut stream, "200 OK", "application/json; charset=utf-8", cors, &body);
                }
                Err(err) => {
                    let body = format!("{{\"ok\":false,\"error\":\"{}\"}}", json_escape(&err));
                    write_response(&mut stream, "400 Bad Request", "application/json; charset=utf-8", cors, &body);
                }
            }
        }
        _ => {
            write_response(&mut stream, "404 Not Found", "application/json; charset=utf-8", cors, "{\"error\":\"not found\"}");
        }
    }
}

fn main() {
    let port: u16 = std::env::var("RUSTONOS_SYS_PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(DEFAULT_PORT);
    let addr = format!("{}:{}", HOST, port);
    let listener = match TcpListener::bind(&addr) {
        Ok(l) => l,
        Err(err) => {
            eprintln!("rustonos-sysd: cannot bind {}: {}", addr, err);
            std::process::exit(1);
        }
    };
    println!("rustonos-sysd: listening on http://{}", addr);
    for stream in listener.incoming().flatten() {
        thread::spawn(move || handle(stream));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn escapes_json() {
        assert_eq!(json_escape("a\"b\\c\n"), "a\\\"b\\\\c\\n");
    }

    #[test]
    fn parses_action() {
        assert_eq!(parse_action("{\"action\":\"reboot\"}").as_deref(), Some("reboot"));
        assert_eq!(parse_action("{\"action\":\"poweroff\"}").as_deref(), Some("poweroff"));
        assert_eq!(parse_action("{ \"action\" : \"lock\" }").as_deref(), Some("lock"));
        assert_eq!(parse_action("{\"action\":123}"), None);
        assert_eq!(parse_action("{}"), None);
    }

    #[test]
    fn rejects_unknown_power_action() {
        assert!(run_power("rm -rf /").is_err());
        assert_eq!(run_power("lock").unwrap(), "locked");
    }

    #[test]
    fn parses_request_headers() {
        let raw = b"POST /api/power HTTP/1.1\r\nHost: 127.0.0.1:8082\r\nOrigin: http://127.0.0.1:8080\r\nContent-Length: 21\r\n\r\n{\"action\":\"reboot\"}";
        let req = parse_request(raw).unwrap();
        assert_eq!(req.method, "POST");
        assert_eq!(req.path, "/api/power");
        assert!(host_ok(&req.host));
        assert!(allowed_origin(&req.origin).is_some());
        assert_eq!(parse_action(&req.body).as_deref(), Some("reboot"));
        assert!(allowed_origin(&Some("https://evil.example".into())).is_none());
        assert!(!host_ok("evil.example"));
    }
}
