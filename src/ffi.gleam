@external(javascript, "./keyboard.js", "subscribeKeydown")
pub fn subscribe_keydown(cb: fn(String) -> Nil) -> Nil

@external(javascript, "./keyboard.js", "subscribeKeyup")
pub fn subscribe_keyup(cb: fn(String) -> Nil) -> Nil
