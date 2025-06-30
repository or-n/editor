mod tree;

use std::io::{Read, stdin};
use tui::*;

fn main() {
    let _raw_mode = RawMode::new();
    let start = set_cursor(0, 0);
    let fg_color = fg(127, 127, 255);
    let fg_white = fg(255, 255, 255);
    print!("{start}{CLEAR}{fg_color}Hello{fg_white}{LN}");
    let t = tree::sample2();
    t.print(0);
    print!("{RESET}{LN}");
    let handle = stdin().lock();
    for byte in handle.bytes() {
        match byte {
            Ok(b) => {
                if b == b'q' {
                    break;
                }
                print!("Key pressed: {:?}{LN}", b as char);
            }
            Err(err) => {
                eprintln!("Error reading stdin: {}", err);
                break;
            }
        }
    }
    print!("{fg_color}Exit{LN}{RESET}")
}
